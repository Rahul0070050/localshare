# System Architecture & Engineering Reference

Reference for the three-tier architecture, IPC contracts, HTTP API, build pipelines, and repository constraints in **LocalShare**.

---

## System Topology

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         HOST DESKTOP (Electron)                      │
│                                                                      │
│  ┌────────────────────────────┐     ┌─────────────────────────────┐  │
│  │  Desktop UI (Renderer)     │     │ Electron Main & IPC Host    │  │
│  │  • Next.js 14 -> out/      │◄───►│ • app:// custom protocol    │  │
│  │  • React 18 + Tailwind CSS │ IPC │ • Preload: window.localShare│  │
│  │  • Entry: src/app/page.tsx │     │ • ConfigStore + TrayManager │  │
│  └────────────────────────────┘     └──────────────┬──────────────┘  │
│                                                    │ Direct Calls    │
│                                                    ▼                 │
│                                     ┌─────────────────────────────┐  │
│                                     │ LocalSharingServer (Core)   │  │
│                                     │ • Node http.Server (0.0.0.0)│  │
│                                     │ • resolveSafePath() sandbox │  │
│                                     │ • HTTP 206 Range streaming  │  │
│                                     │ • VisitorTracker analytics  │  │
│                                     │ • Inlines client/bundle.js  │  │
│                                     └──────────────┬──────────────┘  │
└────────────────────────────────────────────────────┼─────────────────┘
                                                     │ LAN / Wi-Fi
                                                     ▼
                                     ┌───────────────────────────────┐
                                     │ Browser Web Client (Preact)   │
                                     │ • Single inlined HTML page    │
                                     │ • Zero external network calls │
                                     │ • Compiled with esbuild (IIFE)│
                                     └───────────────────────────────┘
```

---

## Tier Responsibilities & Key Files

### 1. Shared Contracts (`shared/`)
- [`shared/types.ts`](../shared/types.ts): Single source of truth for `SharedFolder`, `ServerSettings`, `ServerStatus`, `ConnectedDevice`, `FileCategory`, `FileItem`, `BrowseResult`, `LocalShareAPI`, and `Window['localShare']`.
- **Rule**: Update IPC or HTTP payload types in `shared/types.ts` first so Electron, Next.js, and Preact stay type-aligned.

### 2. Core HTTP Engine (`server/core/`)
- [`server/core/server.ts`](../server/core/server.ts) (`LocalSharingServer`): Binds Node `http.Server` to `0.0.0.0:<port>`. Serves the inlined web client and JSON/stream routes.
- [`server/core/security.ts`](../server/core/security.ts):
  - `resolveSafePath(folderRoot, relativePath)`: Rejects null bytes (`\0`), normalizes slashes after `decodeURIComponent`, verifies lexical containment inside `folderRoot` (case-insensitive on Windows), and verifies `fs.promises.realpath` containment so symlinks cannot escape the shared root.
  - `getFileCategory(filename)`: Maps file extensions to `FileCategory` (`image`, `video`, `audio`, `document`, `code`, `archive`, `other`).
  - `getSafeContentDisposition(filename, inline)`: Formats `inline` or `attachment` `Content-Disposition` headers with sanitized ASCII fallback and RFC 5987 UTF-8 filename encoding.
- [`server/core/tracker.ts`](../server/core/tracker.ts) (`VisitorTracker`): Tracks unique client IPs (`::ffff:` stripped), `User-Agent`, coarse `deviceType` (`tablet`, `mobile`, `desktop`, `unknown`), `requestCount`, and active status (`lastSeen` within 2 minutes).
- [`server/core/client-provider.ts`](../server/core/client-provider.ts): Calls `buildClientAppHtml()` from `client/builder.ts`.

### 3. Electron Native Shell (`server/electron/`)
- [`server/electron/main.ts`](../server/electron/main.ts):
  - Enforces single-instance lock (`app.requestSingleInstanceLock()`).
  - Registers privileged custom protocol `app://` (`app://localhost/`) to serve the Next.js static export (`out/`).
  - Resolves `out/` across packaged (`app.asar.unpacked/out`, `app.asar/out`) and local dev paths (`../../../out`, `cwd/out`).
  - Loads `http://localhost:3456` **only** when `NODE_ENV === 'development'` or `--dev` is passed in CLI args; otherwise loads `app://localhost/`.
  - Configures `BrowserWindow` with `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`.
- [`server/electron/preload.ts`](../server/electron/preload.ts): Exposes `LocalShareAPI` on `window.localShare` via `contextBridge.exposeInMainWorld('localShare', api)`.
- [`server/electron/ipc.ts`](../server/electron/ipc.ts): Registers all `ipcMain.handle` / `ipcMain.on` channels and pushes `server:status-changed` and `server:devices-updated` every 3 seconds while the server is running.
- [`server/electron/store.ts`](../server/electron/store.ts) (`ConfigStore`): Reads/writes `localshare-config.json`. Uses `app.getPath('userData')` when running inside Electron (`process.versions.electron`) and `process.cwd()` otherwise (tests/CLI).
- [`server/electron/network.ts`](../server/electron/network.ts): Enumerates non-internal IPv4 addresses (excluding `169.254.x.x`), prioritizing Wi-Fi and physical Ethernet adapters over virtual adapters (WSL, Docker, Hyper-V).
- [`server/electron/tray.ts`](../server/electron/tray.ts) (`TrayManager`): Builds a programmatic 16x16 RGBA tray icon and menu for start/stop sharing, dashboard toggle, and quit.

### 4. Desktop Dashboard UI (`server/desktop/` & `src/app/`)
- [`src/app/page.tsx`](../src/app/page.tsx) re-exports [`server/desktop/app/page.tsx`](../server/desktop/app/page.tsx) so Next.js 14 App Router exports `server/desktop/` cleanly to `out/` (`output: 'export'`, `trailingSlash: true`, `images.unoptimized: true` in `next.config.mjs`).
- UI components live in [`server/desktop/components/`](../server/desktop/components/) and communicate with the backend exclusively through `window.localShare`.

### 5. Zero-Install Web Client (`client/`)
- [`client/builder.ts`](../client/builder.ts): Reads pre-built `client/bundle.js` (or `dist-electron/client/bundle.js`) and inlines it into HTML along with `THEME_CSS` (`client/src/styles/theme.ts`). Falls back to runtime `esbuild.buildSync` if `bundle.js` is absent.
- [`client/src/index.tsx`](../client/src/index.tsx): Mounts `<App />` and attaches `window.h` and `window.Fragment` as failsafes.

---

## HTTP Server API (`server/core/server.ts`)

All file routes restrict HTTP methods to `GET` and `HEAD` (returning `405` otherwise). Only `POST /api/auth` accepts `POST`. Hidden entries whose names start with `.` are omitted from directory listings.

| Endpoint | Method | Auth Required | Behavior |
| :--- | :--- | :--- | :--- |
| `/` or `/index.html` | `GET` | No | Returns standalone client HTML with `Cache-Control: no-cache, no-store, must-revalidate, max-age=0`. |
| `/api/status` | `GET` | No | Returns `{ running, port, hasPassword }`. |
| `/api/auth` | `POST` | No | Validates JSON `{ password }` against `settings.password`; issues 32-byte random hex token valid for 24h in memory via `HttpOnly` cookie `localshare_session` and JSON `{ success, token }`. |
| `/api/browse` | `GET` | When enabled | Without `folder` query param: lists enabled root shares. With `?folder=<id>&path=<rel>`: lists directory entries sorted folders-first, then case-insensitive natural alphabetical order. |
| `/api/download` | `GET`/`HEAD` | When enabled | Streams file with `Content-Disposition: attachment` and HTTP `Range` (`206`) support. |
| `/api/preview` | `GET`/`HEAD` | When enabled | Streams file with `Content-Disposition: inline` and HTTP `Range` (`206`) support for browser playback/viewing. |

Invalid or out-of-range `Range` headers return `416` with `Content-Range: bytes */<totalSize>`.

---

## TypeScript & Build Pipeline Constraints

Two separate TypeScript configurations isolate DOM/React Next.js code from CommonJS Electron/Node and Preact code:

| Config File | Scope | JSX / Module Settings | Output |
| :--- | :--- | :--- | :--- |
| [`tsconfig.json`](../tsconfig.json) | `src/app/**/*`, `server/desktop/**/*`, `shared/**/*` | `jsx: "preserve"`, `module: "esnext"`, `noEmit: true` (Next.js handles build) | `out/` via `npm run build:renderer` |
| [`tsconfig.electron.json`](../tsconfig.electron.json) | `server/core/**/*`, `server/electron/**/*`, `client/**/*`, `shared/**/*`, `test/**/*` | `module: "commonjs"`, `jsx: "react-jsx"`, `jsxImportSource: "preact"` | `dist-electron/` via `npm run build:electron` |

### Critical Build Gotchas
1. **Preact JSX Factory**: `npm run build:client` runs `esbuild` with `--jsx-factory=h --jsx-fragment=Fragment` (`format=iife`) and copies `client/bundle.js` into `dist-electron/client/bundle.js`. Every TSX file in `client/src/` using JSX or fragments (`<>...</>`) **must** explicitly import `h` (and `Fragment` when fragments are used) from `'preact'`.
2. **Prebuild Process Cleanup**: `package.json` defines `prebuild` and `predist` hooks running [`scripts/clean-processes.js`](../scripts/clean-processes.js) to terminate running `LocalShare` binaries and avoid Windows file lock errors during packaging.
3. **Static Export Requirement**: `electron-builder.json` packages `dist-electron/**/*`, `out/**/*`, and `client/bundle.js` (with `out/**/*` unpacked via `asarUnpack`). Always run `npm run build` before `npm start` (non-dev mode), tests, or packaging.
