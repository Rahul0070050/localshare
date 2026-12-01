# Configuration & Security Reference

Reference for `localshare-config.json`, application settings, storage paths, and security invariants.

---

## Storage Location

Configuration is managed by `ConfigStore` in [`server/electron/store.ts`](../server/electron/store.ts):

- **Inside Electron** (`process.versions.electron` present, both `npm start` and packaged builds): stored at `<userData>/localshare-config.json` via `app.getPath('userData')`:
  - **Windows**: `%APPDATA%\localshare\localshare-config.json`
  - **Linux**: `~/.config/localshare/localshare-config.json`
- **Outside Electron** (standalone Node execution such as `npm test` / `npm run test:integration`): stored at `<cwd>/localshare-config.json`.

> **Note for developers/agents**: `npm run test:integration` instantiates `ConfigStore` directly outside Electron, reading and modifying `localshare-config.json` in the repository root before cleaning up test folders.

---

## Configuration Schema (`localshare-config.json`)

```json
{
  "folders": [
    {
      "id": "f_1732684920100_abc12",
      "originalPath": "C:\\Users\\Username\\Videos\\Movies",
      "displayName": "Family Movies",
      "enabled": true,
      "createdAt": 1732684920100
    }
  ],
  "settings": {
    "port": 3000,
    "theme": "dark",
    "passwordProtection": false,
    "password": "",
    "autoStartSharing": false,
    "minimizeToTray": false,
    "launchAtStartup": false
  }
}
```

### `folders` (`SharedFolder[]`)

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Generated identifier (`f_<timestamp>_<random>`). |
| `originalPath` | `string` | Absolute directory path on the host filesystem. |
| `displayName` | `string` | Label displayed to connected web clients. |
| `enabled` | `boolean` | When `false`, excluded from `/api/browse` and rejected with `404` on direct access. |
| `createdAt` | `number` | Unix epoch timestamp (ms) when registered. |

### `settings` (`ServerSettings`)

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `port` | `number` | `3000` | TCP port for the HTTP server (`1024`–`65535` in desktop Preferences UI). Updating while running restarts the server on the new port. |
| `theme` | `'dark' \| 'light' \| 'system'` | `'dark'` | Configured theme value stored in settings. |
| `passwordProtection` | `boolean` | `false` | Requires authentication (`POST /api/auth`) before `/api/browse`, `/api/download`, or `/api/preview`. |
| `password` | `string \| undefined` | `undefined` | Plaintext password stored in `localshare-config.json` when password protection is enabled (cleared when disabled in `SettingsModal`). |
| `autoStartSharing` | `boolean` | `false` | Automatically starts the HTTP server on app launch. |
| `minimizeToTray` | `boolean` | `false` | Hides window to system tray instead of closing/quitting. |
| `launchAtStartup` | `boolean` | `false` | Calls `app.setLoginItemSettings({ openAtLogin })` when `app.isPackaged` is `true`. |

---

## Security & Access Control Invariants

1. **Symlink-Aware Path Sandboxing** ([`server/core/security.ts`](../server/core/security.ts)):
   - `resolveSafePath(folderRoot, relativePath)` blocks null bytes (`\0`), normalizes path separators, resolves absolute paths, checks lexical prefix containment (case-insensitive on Windows), and verifies `fs.promises.realpath` containment so symlinks pointing outside `folderRoot` are rejected (`403 Forbidden`).
2. **Hidden File Filtering** ([`server/core/server.ts`](../server/core/server.ts)):
   - Entries whose filenames start with `.` are skipped in `/api/browse`.
3. **Read-Only Surface**:
   - File access endpoints accept only `GET` and `HEAD`; `POST` is restricted to `/api/auth`. No file upload, write, or delete routes exist.
4. **Authentication & Sessions**:
   - When both `settings.passwordProtection` is `true` and `settings.password` is non-empty, requests (except `/`, `/index.html`, `/api/status`, `/api/auth`) require a valid session token via `localshare_session` (`HttpOnly; SameSite=Lax` cookie) or `Authorization: Bearer <token>`.
   - Tokens are 32-byte cryptographically random hex values stored in memory for 24 hours; restarting the server invalidates active sessions.
5. **HTTP Response Headers**:
   - Every response includes `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: no-referrer`.
   - `Content-Disposition` values are sanitized via `getSafeContentDisposition` (`inline` for `/api/preview`, `attachment` for `/api/download`).
6. **Electron Renderer Isolation** ([`server/electron/main.ts`](../server/electron/main.ts)):
   - Renderer `webPreferences` enforce `sandbox: true`, `contextIsolation: true`, and `nodeIntegration: false`, exposing only [`shared/types.ts`](../shared/types.ts) `LocalShareAPI` via `window.localShare`.
