# LocalShare Web Client (`client/`)

Zero-install single-page web application served by `LocalSharingServer` to client browsers over the local network.

---

## Stack & Build Constraints

- **Framework**: Preact 11 + `preact/hooks`
- **Bundler**: `esbuild` (`format: iife`, minified, zero external CDN dependencies)
- **JSX Compilation**: `npm run build:client` passes `--jsx-factory=h --jsx-fragment=Fragment` to `esbuild`, while [`tsconfig.electron.json`](../tsconfig.electron.json) uses `"jsxImportSource": "preact"`.
  - **Rule**: Every `.tsx` file under `client/src/` using JSX must `import { h } from 'preact'` (and `Fragment` if using `<>...</>`). [`client/src/index.tsx`](src/index.tsx) also assigns `window.h` and `window.Fragment` as runtime failsafes.

---

## Structure

```text
client/
├── bundle.js                # Pre-built IIFE bundle (copied to dist-electron/client/bundle.js)
├── builder.ts               # Resolves bundle.js (or runs dynamic esbuild fallback) and returns HTML
└── src/
    ├── index.tsx            # Mounts <App /> into #root
    ├── App.tsx              # Root shell, PasswordGate vs explorer layout, PreviewModal
    ├── types.ts             # Client UI types (ViewMode, SortMode, CategoryFilter, etc.)
    ├── hooks/
    │   ├── useExplorer.ts   # /api/browse navigation, search, category/sort state, auth token (sessionStorage)
    │   └── useTheme.ts      # Client light/dark theme toggle
    ├── styles/
    │   └── theme.ts         # Inlined CSS (THEME_CSS) embedded in HTML <style>
    ├── utils/
    │   └── formatters.ts    # Size/date formatting and /api/preview / /api/download URL helpers
    └── components/          # Breadcrumbs, SearchFilter, FileCard, FileRow, PreviewModal, VideoPlayer, PasswordGate, Icons
```

---

## Key Runtime Behaviors

- **Authentication**: When `/api/browse` returns `401`, `useExplorer` renders `PasswordGate`, posts `{ password }` to `POST /api/auth`, stores the returned token in `sessionStorage` (`localshare_auth`), and sends `Authorization: Bearer <token>` (alongside the server-set `HttpOnly` cookie).
- **Preferences**: View mode (`localshare_view`) and video player volume (`localshare_video_vol`) persist in browser `localStorage`.
- **Previews**: `PreviewModal` renders images, audio, and video (`VideoPlayer` with seek, speed `0.5x`–`2x`, PiP, and local subtitle track loading), and fetches plain text content for `code` category and `.txt` files.

---

## Build Command

```bash
npm run build:client
```

Outputs `client/bundle.js` and mirrors it to `dist-electron/client/bundle.js`.
