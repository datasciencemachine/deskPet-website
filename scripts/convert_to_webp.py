#!/usr/bin/env python3
"""Convert DeskPet GIF assets to Animated WebP with 8-bit alpha transparency.

Reads updated reaction GIFs from `../gif_input` (keying flat `#fefefe` backgrounds
via `gif_to_hevc.py` when present) and converts `assets/gifs/` hero and action
animations into `assets/webp/`.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from PIL import Image, features

SITE_ROOT = Path(__file__).resolve().parent.parent
WORKSPACE_PARENT = SITE_ROOT.parent
DEFAULT_GIF_INPUT = WORKSPACE_PARENT / "gif_input"
GIFS_DIR = SITE_ROOT / "assets" / "gifs"
WEBP_DIR = SITE_ROOT / "assets" / "webp"

REACTION_SOURCE_MAP: dict[str, str] = {
    "blinking.gif": "Passive/blinking.gif",
    "coding.gif": "coding.gif",
    "mailCheck.gif": "mailCheck.gif",
    "stretchForward.gif": "Warmup/stretchForward.gif",
    "playinYarn.gif": "Chill/playinYarn.gif",
    "goingToSleep.gif": "Sleep/goingToSleep.gif",
    "sleeping.gif": "Sleep/sleeping.gif",
    "wakingUp.gif": "Sleep/wakingUp.gif",
    "drinkingMilk.gif": "Chill/drinkingMilk.gif",
    "playingController.gif": "Chill/playingController.gif",
    "sippingTea.gif": "Chill/sippingTea.gif",
    "focused20m.gif": "focused20m.gif",
    "jobHunting.gif": "jobHunting.gif",
    "lateNightWork.gif": "lateNightWork.gif",
    "shortBreakReturn.gif": "shortBreakReturn.gif",
    "headTilt.gif": "Warmup/headTilt.gif",
    "loafTuck.gif": "Warmup/loafTuck.gif",
    "watchingButterfly.gif": "Chill/watchingButterfly.gif",
}


def _load_keying_helpers():
    """Import `gif_to_hevc` helpers when available, or provide standalone Pillow fallbacks."""
    if str(WORKSPACE_PARENT) not in sys.path:
        sys.path.insert(0, str(WORKSPACE_PARENT))
    try:
        from gif_to_hevc import gif_has_alpha, gif_info, iter_gif_frames  # type: ignore

        return gif_has_alpha, gif_info, iter_gif_frames
    except ImportError:
        import numpy as np

        def fallback_has_alpha(path: Path) -> bool:
            with Image.open(path) as im:
                for idx in range(getattr(im, "n_frames", 1)):
                    im.seek(idx)
                    if (np.asarray(im.convert("RGBA"))[..., 3] < 255).any():
                        return True
            return False

        def fallback_info(path: Path, remove_bg: str = "auto") -> dict:
            with Image.open(path) as im:
                return {
                    "size": im.size,
                    "frames": getattr(im, "n_frames", 1),
                    "loop": im.info.get("loop"),
                    "key_bg": None,
                }

        def fallback_iter_frames(path: Path, key_bg=None):
            with Image.open(path) as im:
                for idx in range(getattr(im, "n_frames", 1)):
                    im.seek(idx)
                    raw_delay = int(im.info.get("duration", 0))
                    delay = 100 if raw_delay <= 10 else max(20, raw_delay)
                    yield np.asarray(im.convert("RGBA")), delay

        return fallback_has_alpha, fallback_info, fallback_iter_frames


GIF_HAS_ALPHA, GIF_INFO, ITER_GIF_FRAMES = _load_keying_helpers()


def collect_jobs(gif_input_dir: Path) -> list[tuple[Path, Path]]:
    """Return `(source_gif, target_webp)` pairs for hero, actions, and reactions."""
    jobs: list[tuple[Path, Path]] = []

    hero_gif = GIFS_DIR / "hero.gif"
    if hero_gif.is_file():
        jobs.append((hero_gif, WEBP_DIR / "hero.webp"))

    actions_dir = GIFS_DIR / "actions"
    if actions_dir.is_dir():
        for gif in sorted(actions_dir.glob("*.gif")):
            jobs.append((gif, WEBP_DIR / "actions" / f"{gif.stem}.webp"))

    seen_reactions: set[str] = {"Eyesblinking.gif"}
    for name, rel_path in REACTION_SOURCE_MAP.items():
        candidate = gif_input_dir / rel_path
        fallback = GIFS_DIR / "reactions" / name
        if not fallback.is_file() and name == "blinking.gif":
            fallback = GIFS_DIR / "reactions" / "Eyesblinking.gif"
        src = candidate if candidate.is_file() else fallback
        if src.is_file():
            jobs.append((src, WEBP_DIR / "reactions" / f"{Path(name).stem}.webp"))
            seen_reactions.add(name)

    reactions_dir = GIFS_DIR / "reactions"
    if reactions_dir.is_dir():
        for gif in sorted(reactions_dir.glob("*.gif")):
            if gif.name not in seen_reactions:
                jobs.append((gif, WEBP_DIR / "reactions" / f"{gif.stem}.webp"))

    return jobs


def convert_one(src: Path, dst: Path, quality: int, method: int) -> tuple[int, int, tuple[int, int], int]:
    """Decode `src` with smart background keying and save as Animated WebP at `dst`."""
    has_alpha = GIF_HAS_ALPHA(src)
    info = GIF_INFO(src, remove_bg="auto")
    key_bg = None if has_alpha else info.get("key_bg")

    frames: list[Image.Image] = []
    delays: list[int] = []
    for rgba, delay_ms in ITER_GIF_FRAMES(src, key_bg=key_bg):
        frames.append(Image.fromarray(rgba, "RGBA"))
        delays.append(delay_ms)

    if not frames:
        raise ValueError(f"No frames decoded from {src}")

    dst.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        dst,
        format="WEBP",
        save_all=True,
        append_images=frames[1:],
        duration=delays,
        loop=0,
        lossless=False,
        quality=quality,
        alpha_quality=95,
        method=method,
    )
    return src.stat().st_size, dst.stat().st_size, frames[0].size, len(frames)


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert DeskPet GIFs to Animated WebP.")
    parser.add_argument(
        "--gif-input",
        type=Path,
        default=DEFAULT_GIF_INPUT,
        help="Path to raw gif_input directory (default: ../gif_input)",
    )
    parser.add_argument("--quality", type=int, default=88, help="WebP quality 1-100 (default: 88)")
    parser.add_argument("--method", type=int, default=4, help="WebP compression method 0-6 (default: 4)")
    parser.add_argument("--force", action="store_true", help="Re-encode even when output is up to date")
    args = parser.parse_args()

    if not features.check("webp"):
        raise RuntimeError("Pillow in this Python environment does not support WebP.")

    jobs = collect_jobs(args.gif_input.resolve())
    if not jobs:
        print("No source GIFs found to convert.")
        return 0

    total_src = 0
    total_dst = 0
    converted = 0
    skipped = 0

    for src, dst in jobs:
        if not args.force and dst.is_file() and dst.stat().st_mtime >= src.stat().st_mtime:
            skipped += 1
            total_src += src.stat().st_size
            total_dst += dst.stat().st_size
            continue

        src_bytes, dst_bytes, size, frame_count = convert_one(src, dst, args.quality, args.method)
        converted += 1
        total_src += src_bytes
        total_dst += dst_bytes
        rel_dst = dst.relative_to(SITE_ROOT)
        pct = (1.0 - (dst_bytes / src_bytes)) * 100.0 if src_bytes else 0.0
        print(
            f"OK  {rel_dst.as_posix():38s} {size[0]}x{size[1]} {frame_count:2d}f  "
            f"{src_bytes / 1024:6.1f}KB -> {dst_bytes / 1024:6.1f}KB ({pct:+.1f}%)"
        )

    total_saved_pct = (1.0 - (total_dst / total_src)) * 100.0 if total_src else 0.0
    print(
        f"\nDone: {converted} converted, {skipped} skipped | "
        f"Total {total_src / 1024:.1f}KB -> {total_dst / 1024:.1f}KB ({total_saved_pct:.1f}% saved)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
