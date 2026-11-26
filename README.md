# cheremisenov.ru

A local copy of the website: the home page, the meme page, and the Flute Spacemania and Rainy Stadium projects. As on the live site, `/projects/volzhskie-treli/` redirects to a separate domain.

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
- `projects/flute-spacemania/index.html`, `main.js`, `motion.js`, `style.css` — Flute Spacemania source files.
- `public/projects/flute-spacemania/` — Flute Spacemania models, font, and images.
- `public/projects/rainystadium/` — the Rainy Stadium page and its assets.
- `public/meme/index.html`, `public/rickroll.mp4`, `public/rickroll-poster.jpg` — the meme page and video.
- The remaining files in `public/` are preserved from the published site so that old direct links to assets continue to work.
- `vite.config.js` — page builds and local routes.

Credits for Flute Spacemania assets are in `ASSET-CREDITS.md` and `public/projects/flute-spacemania/BRAVURA-LICENSE.txt`.

## Deploying over SSH

Local deployment requires Node.js, npm, `ssh`, `scp`, and `tar`. The `verse` SSH alias must be configured on your computer, and the server must have `tar` installed and allow writing to the site directory. Run from PowerShell:

```powershell
./scripts/deploy.ps1 -RemotePath /var/www/example
```

Replace `/var/www/example` with the actual site directory on the server. To use a different SSH alias or address, specify `-SshHost user@host`. The script builds the project, uploads an archive, and extracts it into the specified directory. Existing files are overwritten, but files removed from the build remain on the server. The Vite routing rules must be configured separately on the server.

## Copyright

All rights to the site's original code and content are reserved. No permission to use, modify, or distribute them is granted except as permitted by law or by a separate agreement with the rights holder. Third-party assets and dependencies remain subject to their own licenses; asset credits are listed in `ASSET-CREDITS.md`.
