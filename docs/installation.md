# Installation, Development, and Packaging Guide

Instructions for installing pre-built binaries, running LocalShare in development mode, building release packages, and resolving common issues.

---

## 1. Pre-Built Releases

Installers and archives are published on [GitHub Releases](https://github.com/Rahul0070050/localshare/releases).

### Windows (`x64`)
- **Installer (`LocalShare-Setup-<version>.exe`)**: NSIS installer allowing custom install directory, Desktop shortcut, and Start Menu shortcut.
- **Portable (`LocalShare-<version>.exe`)**: Standalone executable; run directly without installation.

### Linux (`x64`)
- **AppImage (`LocalShare-<version>.AppImage`)**:
  ```bash
  chmod +x LocalShare-1.0.0.AppImage
  ./LocalShare-1.0.0.AppImage
  ```
- **Debian / Ubuntu (`localshare_<version>_amd64.deb`)**:
  ```bash
  sudo dpkg -i localshare_1.0.0_amd64.deb
  sudo apt-get install -f
  ```
- **Portable Archive (`localshare-<version>.tar.gz`)**:
  ```bash
  tar -xzf localshare-1.0.0.tar.gz
  cd localshare-1.0.0
  ./localshare
  ```

---

## 2. Building and Running from Source

### Prerequisites
- **Node.js**: 18.x or 20.x LTS (`node -v`)
- **npm**: Included with Node.js
- **Git**

### Production-Style Local Run
```bash
git clone https://github.com/Rahul0070050/localshare.git
cd localshare
npm install
npm run build
npm start
```

`npm run build` executes three sequential steps:
1. `npm run build:client`: Bundles `client/src/index.tsx` via `esbuild` into `client/bundle.js` and copies it to `dist-electron/client/bundle.js`.
2. `npm run build:renderer`: Builds the Next.js static export into `out/`.
3. `npm run build:electron`: Compiles `server/core/`, `server/electron/`, `client/`, `shared/`, and `test/` via `tsconfig.electron.json` into `dist-electron/`.

---

## 3. Development Mode (Hot Reload)

By default, `npm start` (`electron .`) loads the static export via `app://localhost/`. To connect Electron to the Next.js dev server on `http://localhost:3456`, pass `--dev` or set `NODE_ENV=development`:

```bash
# Terminal 1: Start Next.js dev server on port 3456
npm run dev:renderer

# Terminal 2: Watch and recompile TypeScript backend/client/test files
npm run dev:electron

# Terminal 3: Launch Electron in dev mode (wait until port 3456 and dist-electron/ are ready)
npx electron . --dev
```

> **Note**: If modifying files under `client/src/`, either run `npm run build:client` to update `bundle.js` or delete `client/bundle.js` and `dist-electron/client/bundle.js` so `client/builder.ts` dynamically compiles via `esbuild` on demand.

---

## 4. Packaging Binaries

Packaging configuration lives in [`electron-builder.json`](../electron-builder.json). Pre-build and pre-dist hooks automatically run `scripts/clean-processes.js` to terminate running `LocalShare` instances.

```bash
# Windows NSIS installer -> release/LocalShare Setup <version>.exe
npm run dist:win

# Windows unpacked directory -> release/win-unpacked/
npm run dist:dir

# Windows portable executable -> release/LocalShare <version>.exe
npm run dist:portable

# Linux tar.gz archive (works on Windows/macOS/Linux) -> release/localshare-<version>.tar.gz
npm run dist:linux:tar

# Linux AppImage + .deb (requires Linux or WSL)
npm run dist:linux
```

Automated multi-OS releases are configured in [`.github/workflows/release.yml`](../.github/workflows/release.yml) and trigger on tags matching `v*` (creating a draft GitHub release).

---

## 5. Troubleshooting

### Windows `AppImage` build fails with symlink or `mksquashfs` error
- **Cause**: `electron-builder` cannot create AppImage symlinks without elevated privileges/Developer Mode on Windows, and `mksquashfs` inside the Linux AppImage toolchain is a Linux binary that cannot execute natively on Windows.
- **Fix**: Run `npm run dist:linux:tar` on Windows for a portable Linux archive, or build `.AppImage`/`.deb` on Linux, WSL (`ubuntu`), or via GitHub Actions.

### `EADDRINUSE` (Port already in use)
- **Cause**: Another process or an orphaned `LocalShare` instance is bound to port `3000`.
- **Fix**: Run `npm run clean:processes` or change the server port in the desktop **Preferences** modal.

### Client device cannot reach the sharing URL
1. Confirm host and client are on the same local subnet/Wi-Fi network (and router **AP/Client Isolation** is disabled).
2. Allow Node/Electron incoming TCP traffic on the configured port in your OS firewall (`Windows Defender Firewall` or `ufw`).
3. If multiple network interfaces exist (e.g., WSL/Docker/VPN), check the active local IP dropdown/interfaces detected by [`server/electron/network.ts`](../server/electron/network.ts).
