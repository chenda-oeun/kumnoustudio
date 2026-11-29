# BONG BOTH Football Poster Studio

BONG BOTH is a Vue 3 poster editor that keeps projects and uploaded images on the device. Choose from 80 editable football templates, build a squad of 1–30 players, and export the result as PNG, JPEG, or WebP.

## Run locally

Use Node.js 26.x, which matches the Vercel build runtime.

```sh
npm ci
npm run dev
```

For the offline-capable production build, use:

```sh
npm run build
npm run preview
```

Open the production preview once while it is online so the service worker can cache the app and fonts. Projects and image blobs are stored in IndexedDB for the current browser and origin. Clearing browser data may delete them. Use **Projects → Download editable backup** to save a portable copy with original images. A backup can include up to 250 MiB of source images.

## Deploy to Vercel

The repository includes a Vercel configuration for a static Vite build. It runs `npm ci` and `npm run build`, then publishes `dist`. The app requires no environment variables.

1. Commit the deployment configuration and push it to `main`.
2. In Vercel, open **Add New → Project** and import the GitHub repository `chenda-oeun/komnou-studio`. Leave **Root Directory** at the repository root and deploy. For an existing Vercel project connected to this repository, use that project.
3. In **Project Settings → Environments → Production → Branch Tracking**, confirm the production branch is `main`. Future pushes to that branch update the production site.

To move a project from localhost to the deployed site, use **Projects → Download editable backup** on localhost and **Projects → Import backup** on the Vercel site. Each site address has its own browser storage.

## Editing a template

Double-click poster text or select it and press **F2** to type on the canvas. Click outside the text or press **Ctrl/⌘ Enter** to finish. Press **Escape** to cancel the edit.

Select a text layer and open **Inspector → Font family → Khmer (ខ្មែរ)** to choose a Khmer font. The **Text** panel also offers Khmer headline and body text shortcuts. Khmer fonts are bundled for offline editing and image export. See the [font notices](public/fonts/khmer-licenses.txt).

Each template keeps its own draft within the project. On the first visit to another template, the editor copies the current roster. Each draft then has independent text, photos, styling, and layout. Project backups include all drafts.

## Validate

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `STUDIO_BROWSER` to a local Chromium-compatible executable to use it instead of the Playwright-managed browser.

## Architecture

- `src/studio/model.ts`, `templates.ts`, and `layout.ts` define the project format, template artwork, and adaptive geometry.
- `src/studio/store.ts` manages selections, layer operations, history, and autosave using Pinia.
- `src/components/PosterArt.vue` renders editable SVG. The workspace adds editing controls separately and uses Fabric.js point geometry for transforms.
- `src/studio/storage.ts` stores projects and SHA-256-deduplicated image blobs through Dexie. A worker generates smaller previews where OffscreenCanvas is supported.
- `src/studio/export.ts` rasterizes the poster through Canvas using the original image assets. Export is limited to 46 megapixels and 16,384 px per side, subject to available browser memory.
# komnou-studio
