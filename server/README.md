# LocalShare Server & Desktop App (`server/`)

Contains the local HTTP sharing engine, Electron main/IPC shell, and Next.js desktop dashboard UI.

---

## Subdirectories

### 1. `server/core/` — HTTP Sharing Engine
Framework-free Node.js HTTP server (`LocalSharingServer`) bound to `0.0.0.0`:
- [`core/server.ts`](core/server.ts): Serves the inlined client UI (`/`), JSON status/browsing (`/api/status`, `/api/auth`, `/api/browse`), and `GET`/`HEAD` file transfers (`/api/download`, `/api/preview`) with RFC 7233 `206 Partial Content` byte-range streaming.
- [`core/security.ts`](core/security.ts): `resolveSafePath()` (null-byte rejection, URI decoding, lexical + `realpath` root containment), `getFileCategory()`, and `getSafeContentDisposition()`.
- [`core/tracker.ts`](core/tracker.ts): `VisitorTracker` records unique client IPs, request counts, coarse `User-Agent` device types (`mobile`, `tablet`, `desktop`, `unknown`), and 2-minute active status.
- [`core/client-provider.ts`](core/client-provider.ts): Wraps `buildClientAppHtml()` from `client/builder.ts`.

### 2. `server/electron/` — Native Desktop Shell & IPC
- [`electron/main.ts`](electron/main.ts): Single-instance lock, `app://` custom protocol serving Next.js static export (`out/`), window creation (`sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`), auto-start sharing, and login item registration.
- [`electron/preload.ts`](electron/preload.ts): Exposes [`LocalShareAPI`](../shared/types.ts) on `window.localShare` via `contextBridge`.
- [`electron/ipc.ts`](electron/ipc.ts): Registers IPC handlers (`server:*`, `folders:*`, `settings:*`, `network:*`, `shell:*`, `util:generate-qr`, `app:get-version`, `window:*`) and polls status/device updates every 3 seconds while running.
- [`electron/store.ts`](electron/store.ts): `ConfigStore` persists `localshare-config.json` in `app.getPath('userData')` under Electron, or `process.cwd()` in standalone Node runs.
- [`electron/network.ts`](electron/network.ts): Discovers non-internal IPv4 interfaces (excluding `169.254.x.x`) and ranks Wi-Fi/physical Ethernet above virtual adapters.
- [`electron/tray.ts`](electron/tray.ts): Generates an RGBA system tray icon and quick controls menu.

### 3. `server/desktop/` — Host Management UI
Next.js 14 App Router UI exported statically to `out/` via [`src/app/page.tsx`](../src/app/page.tsx):
- [`desktop/app/page.tsx`](desktop/app/page.tsx): Main dashboard communicating strictly through `window.localShare`.
- [`desktop/components/`](desktop/components/): `Header`, `ServerCard`, `StatsOverview`, `FolderManager`, `DevicesList`, `SettingsModal`, and `QRCodeModal`.

---

## Build Commands

```bash
# Build Next.js static desktop UI -> out/ (uses tsconfig.json)
npm run build:renderer

# Build core, Electron, client helpers, and tests -> dist-electron/ (uses tsconfig.electron.json)
npm run build:electron
```
