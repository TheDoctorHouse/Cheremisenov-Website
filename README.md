# cheremisenov.ru

A portfolio website featuring Flute Spacemania, an interactive audiovisual-inspired space, alongside the Rainy Stadium project and a meme page. The route `/projects/volzhskie-treli/` redirects to a separate domain.

## Flute Spacemania

Flute Spacemania is a full-screen, monochrome interactive scene built with Three.js. A GLTF flute model, portraits, musical symbols and text drift through space; objects can be grabbed, dragged and released with momentum. Clicking a portrait transitions between two universes, while a command line adds text to the scene and triggers effects such as a vortex.

The animation loop and motion calculations handle drift, rotation, screen wrapping and the vortex. The scene supports pointer, touch and keyboard input, adapts to viewport changes and respects reduced-motion preferences. Three.js loads the 3D model, and opentype.js turns font outlines into scene geometry. The interaction contract is documented in `docs/INTERACTIONS.md`.

## Getting started

Node.js compatible with Vite 8 is required (20.19+ or 22.12+).

```sh
npm install
npm run dev
```

Open the address printed in the terminal (usually http://127.0.0.1:5173/). To check the production build:

```sh
npm run build
npm run preview
```

The build output is in `dist/`. During development and preview, the Vite server handles letter case in page URLs and redirects unknown URLs to the home page. These rules must be configured separately when hosting `dist/` on another server.

## Structure

- `index.html` — temporary home page.
- `projects/flute-spacemania/index.html` and the root-level `main.js`, `motion.js`, `style.css` — Flute Spacemania source files.
- `public/projects/flute-spacemania/` — Flute Spacemania models, font, and images.
- `public/projects/rainystadium/` — the Rainy Stadium page and its assets.
- `public/meme/index.html`, `public/rickroll.mp4`, `public/rickroll-poster.jpg` — the meme page and video.
- The remaining files in `public/` are preserved from the published site so that old direct links to assets continue to work.
- `vite.config.js` — page builds and local routes.

Credits for Flute Spacemania assets are in `docs/ASSET-CREDITS.md` and `public/projects/flute-spacemania/BRAVURA-LICENSE.txt`.

## Deploying over SSH

Copy `scripts/deploy.config.example.json` to `scripts/deploy.config.json` and replace the example values with your server settings. The local config is ignored by Git. `sshHost` is an SSH alias or `user@host`. The paths must be absolute, normalized, non-overlapping, and contain no symlinks; use only letters, digits, `_`, `-`, and `.` in path components. `projectsPath` contains the `flute-spacemania` and `rainystadium` directories. `composePath` contains `nginx.conf` and the Compose configuration, which must use the configured image name.

Run from PowerShell:

```powershell
./scripts/deploy.ps1
```

The script builds the site, uploads it, prepares a Docker image, and updates the home page, projects and meme page on the configured server. It requires Node.js, npm, `ssh`, `scp`, and `tar` locally; the server needs Docker Compose, `realpath`, and permission to update the site. To use a different configuration file, specify `-ConfigPath path/to/config.json`.

Previous site directories are kept in `<deploymentRoot>/backups/<release-id>/`. On installation failure the script attempts to restore them and the previous container image. Backups and old Docker images are not removed automatically. Existing Nginx routing is preserved; this script does not update the separate volzhskiyetreli.ru site.

## Copyright

All rights to the site's original code and content are reserved. No permission to use, modify, or distribute them is granted except as permitted by law or by a separate agreement with the rights holder. Third-party assets and dependencies remain subject to their own licenses; asset credits are listed in `docs/ASSET-CREDITS.md`.
