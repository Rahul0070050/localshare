# LocalShare

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/Rahul0070050/localshare?color=green)](https://github.com/Rahul0070050/localshare/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-lightgrey.svg)](docs/installation.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Electron-33.2-47848F)](https://www.electronjs.org/)

Cross-platform desktop application for local Wi-Fi file sharing and in-browser media streaming, with zero client app installation required.

---

## Overview

**LocalShare** runs an HTTP file server inside an Electron desktop app so any phone, tablet, TV, or computer on the same local network can browse selected directories, download files, and stream media from a standard web browser. Transfers stay on the local network without cloud uploads or external server dependencies.

---

## Screenshots

| Desktop Host Dashboard | Web Client Explorer |
| :---: | :---: |
| ![Desktop Dashboard](public/software-ui.png) | ![Web Client View](public/client-view.png) |

---

## Key Features

- **Zero-Install Web Client**: Browsers receive a self-contained Preact SPA (`client/bundle.js`) inlined directly by the host server.
- **QR Code Pairing**: Generates local network URLs and QR codes (`qrcode`) for quick mobile access.
- **HTTP Range Streaming**: Supports `206 Partial Content` byte-range seeking for browser-compatible audio and video playback.
- **Selective Folder Control**: Share, disable, or rename folder display labels without modifying folders on disk.
- **Path & Access Security**: Enforces symlink-aware root sandboxing (`resolveSafePath`), read-only `GET`/`HEAD` file routes, and optional password authentication.
- **Live Device Tracking**: Monitors active client IPs, request counts, and coarse `User-Agent` device types (`mobile`, `tablet`, `desktop`).
- **Cross-Platform Packaging**: Builds for Windows (NSIS installer, portable `.exe`) and Linux (`.AppImage`, `.deb`, `.tar.gz`).

---

## Tech Stack

| Layer | Technologies | Source |
| :--- | :--- | :--- |
| **Desktop Host** | Electron 33, TypeScript, IPC (`contextBridge`) | [`server/electron/`](server/electron/) |
| **Desktop UI** | Next.js 14 (static export), React 18, Tailwind CSS | [`server/desktop/`](server/desktop/) & [`src/app/`](src/app/) |
| **HTTP Core** | Node.js `http`/`fs` streams, `mime-types` | [`server/core/`](server/core/) |
| **Web Client** | Preact 11, TypeScript, `esbuild` (`client/bundle.js`) | [`client/`](client/) |
| **Shared Types** | Shared TypeScript contracts | [`shared/types.ts`](shared/types.ts) |

---

## Quick Start

### Prerequisites

- **Node.js** 18+ or 20 LTS and **npm** (for building from source)
- Pre-built binaries are available on [GitHub Releases](https://github.com/Rahul0070050/localshare/releases)

### Install, Build, and Run

```bash
git clone https://github.com/Rahul0070050/localshare.git
cd localshare
npm install
npm run build
npm start
```

### Run Tests

`npm test` executes compiled JavaScript under `dist-electron/`, so run `npm run build` before testing:

```bash
npm test
npm run test:integration
```

---

## Usage

1. Launch **LocalShare** (`npm start` or an installed binary).
2. Click **Add Folder** to register one or more local directories.
3. Click **Start Sharing** to bind the HTTP server (default port `3000`).
4. Open the displayed local URL or scan the QR code from another device on the same Wi-Fi network.

---

## Project Structure

```text
localshare/
├── client/           # Preact web client + esbuild compiler wrapper
├── server/
│   ├── core/         # Node.js HTTP server, security guards, visitor tracker
│   ├── desktop/      # Next.js 14 desktop dashboard UI
│   └── electron/     # Electron main process, app:// protocol, preload, IPC, config store, tray
├── src/app/          # Next.js App Router entry re-exporting server/desktop/app
├── shared/           # Cross-tier TypeScript interfaces (window.localShare, models)
├── scripts/          # Build utilities (process cleanup before packaging)
├── test/             # Server unit and integration test suites
└── docs/             # Architecture, installation, and configuration docs
```

---

## Documentation Index

Read the specific guide that matches your task:

- **Architecture, IPC contracts, HTTP endpoints, and agent conventions**: [`docs/architecture.md`](docs/architecture.md)
- **Installation, dev-mode workflow, packaging, and troubleshooting**: [`docs/installation.md`](docs/installation.md)
- **Configuration schema, storage paths, and security boundaries**: [`docs/configuration.md`](docs/configuration.md)
- **Web client structure and JSX/esbuild constraints**: [`client/README.md`](client/README.md)
- **Server tiers, TypeScript configs, and preload bridge**: [`server/README.md`](server/README.md)
- **Contributor workflow, coding conventions, and PR checklist**: [`CONTRIBUTING.md`](CONTRIBUTING.md)

---

## Contributing & Community

Contributions are welcome. Review [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) before opening a pull request. For security issues, see [`SECURITY.md`](SECURITY.md).

---

## License

Licensed under the [MIT License](LICENSE).

---

## Author & Support

- **Author**: Rahul O R
- **GitHub**: [@Rahul0070050](https://github.com/Rahul0070050)
- **LinkedIn**: [Rahul O R](https://www.linkedin.com/in/rahul-or/)
- **Email**: [contact@localshare.app](mailto:contact@localshare.app)
- **Issues**: [GitHub Issues](https://github.com/Rahul0070050/localshare/issues)
