# DeskPet Early Access website

A responsive static landing page built from the supplied DeskPet HTML content. It has no build step or framework dependency.

## Preview locally

From this folder, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Opening `index.html` directly with `file://` can cause browser restrictions for some assets. Use a local server for testing.

## Add the real DeskPet GIFs

The page looks presentable even before the original GIFs are added; illustrated fallbacks are shown automatically. Copy your current animation files into these paths (or update the paths in `index.html`):

```text
assets/
└── gifs/
    ├── hero.gif
    ├── reactions/
    │   ├── coding.gif
    │   ├── mailCheck.gif
    │   ├── shortBreakReturn.gif
    │   └── lateNightWork.gif
    └── actions/
        ├── pet.gif
        ├── drag.gif
        └── fetch.gif
```

The GIFs are optional for the page to render. When present, they replace the illustrated fallbacks.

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
