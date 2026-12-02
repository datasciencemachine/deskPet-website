# DeskPet Early Access Website

A responsive static landing page for DeskPet with no build step or framework dependency.

## Deployment & Download Architecture

DeskPet separates **static website hosting** from **binary installer distribution** so installers larger than Cloudflare Pages' 25 MiB per-file limit (~35 MB) download cleanly without workarounds:

- **Cloudflare Pages** hosts only the static website assets (`index.html`, `styles.css`, `script.js`, `site-config.js`, and `assets/`).
- **GitHub Repository** (`datasciencemachine/deskPet-website`) stores the website source code and triggers automatic Cloudflare Pages deployments on pushes to `main`.
- **GitHub Releases** hosts and serves the compiled Windows and macOS installers (up to 2 GiB per asset).

Compiled installers (`.dmg`, `.exe`, `.msi`, `.pkg`) are gitignored and must **never** be committed to the repository or placed in the Cloudflare Pages deployment output.

### Latest-Release Download URLs

All download buttons on the website point to GitHub's version-independent `/releases/latest/download/` endpoints (configured in `site-config.js` and `index.html`):

- **macOS:** `https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet.dmg`
- **Windows:** `https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet-Setup.exe`

Because these URLs automatically redirect to the newest published release, publishing a new DeskPet version requires **no website code changes** as long as the two asset filenames remain `DeskPet.dmg` and `DeskPet-Setup.exe`.

---

## Preview Locally

From this folder, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

> Opening `index.html` directly via `file://` can restrict browser asset preloading. Always use a local HTTP server for testing.

---

## Publishing a New DeskPet Release (GitHub Releases)

Follow this workflow whenever you release a new version of DeskPet:

1. **Build the Windows app** using the existing Visual Studio / .NET build process.
2. **Package the Windows installer** and name the file exactly:
   - `DeskPet-Setup.exe`
3. **Build and package the macOS app** using the existing Swift / macOS build process.
4. **Package the macOS installer** and name the file exactly:
   - `DeskPet.dmg`
5. **Create a new GitHub Release:**
   - Go to `https://github.com/datasciencemachine/deskPet-website/releases/new`.
   - Click **Choose a tag** and enter a semantic version tag (e.g. `v1.0.0`, `v1.1.0`, `v1.2.0`).
   - Set **Target** to `main`.
   - Enter a release title (e.g. `DeskPet v1.0.0`) and release notes.
6. **Upload both installers** under **Attach binaries by dropping them here or selecting them**:
   - `DeskPet-Setup.exe`
   - `DeskPet.dmg`
7. **Publish the release:**
   - Ensure **Set as the latest release** is checked (and leave **Set as a pre-release** unchecked, since `/releases/latest/download/` only resolves to the newest non-prerelease).
   - Click **Publish release**.
8. **Verify both download URLs** resolve to direct binary downloads (`HTTP 302` → binary download):
   ```bash
   curl -sI "https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet.dmg" | head -n 5
   curl -sI "https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet-Setup.exe" | head -n 5
   ```
9. *(Optional)* If you want the version badge in the Download section to display the new version number, update `version` in `site-config.js` and push to `main`.

> **Tip:** To temporarily disable downloads for a specific platform before its installer is published, set `available: false` for that platform in `site-config.js`.

---

## Connecting GitHub to Cloudflare Pages

This site is plain HTML/CSS/JavaScript and requires **no build command**.

1. Sign in to the **Cloudflare Dashboard** and go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Connect your **GitHub** account and authorize access to `datasciencemachine/deskPet-website`.
3. Select the repository **`datasciencemachine/deskPet-website`** and click **Begin setup**.
4. Configure the project settings:
   - **Project name:** `deskpet-website` *(or your preferred name)*
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` *(or `.` — repository root)*
5. Click **Save and Deploy**.
6. Once deployed, every push to `main` on GitHub will automatically trigger a new Cloudflare Pages deployment (and pull requests will get preview URLs).

---

## Add or Update DeskPet Animations

The website serves Animated WebP files from `assets/webp/` (with illustrated fallbacks if any asset is missing):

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

To regenerate all Animated WebP files from `../gif_input` and `assets/gifs/`:

```bash
../.venv/bin/python scripts/convert_to_webp.py
```

---

## Content to Verify Before Public Launch

- Confirm the macOS minimum version and Windows compatibility against the actual release.
- Confirm the fetch shortcut and Windows fetch support.
- Confirm the privacy statement matches the production build's actual processing, telemetry, and integration behaviour.
- Add final Chrome and VS Code setup steps when those integrations are available.
- Set `feedbackUrl` in `site-config.js` to a real feedback destination when ready.
- Add final privacy policy, support contact, and release notes before broad public distribution.
