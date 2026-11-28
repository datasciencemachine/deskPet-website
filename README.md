# DeskPet Early Access website

A responsive static landing page built from the supplied DeskPet HTML content. It has no build step or framework dependency.

## Preview locally

From this folder, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Opening `index.html` directly with `file://` can cause browser restrictions for some assets. Use a local server for testing.

## Add or update DeskPet animations

The page looks presentable even before animation files are added; illustrated fallbacks are shown automatically. The website serves Animated WebP files from `assets/webp/`:

```text
assets/
├── gifs/                       # Optional source GIFs (hero.gif, actions/*, reactions/*)
└── webp/
    ├── hero.webp
    ├── reactions/
    │   ├── blinking.webp
    │   ├── coding.webp
    │   ├── mailCheck.webp
    │   └── ...
    └── actions/
        ├── avoid.webp
        ├── pet.webp
        ├── drag.webp
        └── fetch.webp
```

To generate or refresh all Animated WebP files from `../gif_input` and `assets/gifs/` (with automatic background keying):

```bash
../.venv/bin/python scripts/convert_to_webp.py
```

The animations are optional for the page to render. When present, they replace the illustrated fallbacks.

## Publish installers

The actual `.dmg` and `.exe` installers were not included with the supplied HTML, so downloads start disabled. This prevents visitors from clicking broken download links.

1. Put the signed/release-ready installers in `downloads/`:
   - `downloads/DeskPet-mac.dmg`
   - `downloads/DeskPet-windows.exe`
2. Open `site-config.js`.
3. Change `available: false` to `available: true` for each platform whose installer is ready.
4. Update `version` and the platform labels to match the actual release.

The website will then enable the matching download buttons automatically. Do not enable a platform until the file exists at the configured URL and has been tested.

## Content to verify before public launch

- Confirm the macOS minimum version and Windows compatibility against the actual release.
- Confirm the fetch shortcut and Windows fetch support; the current page says the shortcut differs by platform and Windows support is not yet listed.
- Confirm the privacy statement matches the app's actual processing, telemetry and integration behaviour. The supplied source HTML described text detection as on-device; review that claim against the production build.
- Add the final Chrome and VS Code setup steps when those integrations are available.
- Set `feedbackUrl` in `site-config.js` to a real feedback destination (for example, a public issue form) when ready. Leave it empty until then.
- Add the app's final privacy policy, support contact and release notes before broad public distribution.

## Deploy

This is a static site. Upload the contents of this folder to Cloudflare Pages, GitHub Pages, Netlify or any static host. Keep the `assets/` and `downloads/` paths intact. No server-side runtime is required.
# deskPet-website
