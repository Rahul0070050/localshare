# Contributing to LocalShare

Thank you for contributing to **LocalShare**. This guide covers environment setup, project conventions, testing, and the pull request workflow for both human contributors and AI coding agents.

---

## Code of Conduct

All contributors must follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report violations to [contact@localshare.app](mailto:contact@localshare.app).

---

## Ways to Contribute

- **Bug Fixes**: Check open issues or submit a [bug report](.github/ISSUE_TEMPLATE/bug_report.md).
- **Features**: Propose enhancements via a [feature request](.github/ISSUE_TEMPLATE/feature_request.md) before opening large PRs.
- **Documentation**: Keep `README.md`, `docs/`, and module guides aligned with the codebase.
- **Tests**: Expand unit or integration coverage in [`test/`](test/).

---

## Development Setup

### Prerequisites
- **Node.js**: 18.x or 20.x LTS
- **npm**: Bundled with Node.js
- **Git**

### 1. Fork, Clone, and Install
```bash
git clone https://github.com/<your-username>/localshare.git
cd localshare
git remote add upstream https://github.com/Rahul0070050/localshare.git
npm install
```

### 2. Build and Run
```bash
# Build client bundle, Next.js static export, and Electron TypeScript outputs
npm run build

# Run the compiled desktop app
npm start
```

### 3. Live Development Loop
`npm start` loads `app://localhost/` from `out/`. To attach Electron to the Next.js hot-reload server (`http://localhost:3456`), pass `--dev` (or set `NODE_ENV=development`):

```bash
# Terminal 1: Next.js renderer dev server
npm run dev:renderer

# Terminal 2: TypeScript watcher for server/, client/, shared/, test/
npm run dev:electron

# Terminal 3: Launch Electron against http://localhost:3456
npx electron . --dev
```

See [`docs/installation.md`](docs/installation.md) for packaging commands and OS-specific troubleshooting.

---

## Architecture & Agent Constraints

Before editing code across tiers, read [`docs/architecture.md`](docs/architecture.md) and observe these project boundaries:

1. **Single Source of Truth for Types**: Keep shared data models and `LocalShareAPI` in [`shared/types.ts`](shared/types.ts).
2. **Renderer Isolation**: Never enable `nodeIntegration` or expose raw Electron/Node APIs to `server/desktop/`. All desktop-to-backend communication goes through `window.localShare` defined in [`server/electron/preload.ts`](server/electron/preload.ts).
3. **Preact JSX Constraint**: `client/` is bundled via `esbuild` with `--jsx-factory=h --jsx-fragment=Fragment`. Always import `h` (and `Fragment` when using `<>...</>`) from `'preact'` in `client/src/` TSX files, and keep zero external runtime CDN dependencies.
4. **Two TypeScript Configs**:
   - [`tsconfig.json`](tsconfig.json) covers Next.js (`src/app/`, `server/desktop/`, `shared/`).
   - [`tsconfig.electron.json`](tsconfig.electron.json) covers Node/Electron/Preact/tests (`server/core/`, `server/electron/`, `client/`, `shared/`, `test/`).
5. **Path Sandboxing**: Route all client-requested filesystem paths through `resolveSafePath()` in [`server/core/security.ts`](server/core/security.ts).
6. **Do Not Modify App Source During Doc-Only Changes**: Keep source and documentation commits cleanly separated when possible.

---

## Git & Commit Conventions

### Branch Naming
```bash
git checkout -b <type>/<short-description>
```
Use prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `test/`, `chore/`.

### Conventional Commits
```text
<type>(<scope>): <short imperative description>
```
Examples:
- `feat(client): add playback speed selector to video player`
- `fix(core): reject null-byte filenames in resolveSafePath`
- `docs(architecture): update IPC preload API name`

---

## Code Style & Testing

### Code Style
- Write strict TypeScript; avoid `any` outside unavoidable interop boundaries.
- Use 2-space indentation and single quotes (matching existing `server/` and `client/` files).
- Keep shared helpers focused and avoid duplicating logic across tiers.

### Verification Commands
Tests run against compiled JS in `dist-electron/test/`, and integration tests verify `out/index.html` and `dist-electron/` artifacts. Always build before testing:

```bash
npm run build
npm test
npm run test:integration
```

Note that `test/test-integration.ts` exercises `ConfigStore` outside Electron, which temporarily writes test entries to `localshare-config.json` in the working directory before cleaning them up.

---

## Pull Request Process

1. Sync with upstream and rebase your branch:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```
2. Run `npm run build`, `npm test`, and `npm run test:integration`.
3. Push to your fork and open a PR using [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).

---

## Questions & Support

- **Bugs & Features**: [GitHub Issues](https://github.com/Rahul0070050/localshare/issues)
- **Security Reports**: See [`SECURITY.md`](SECURITY.md)
- **Discussions**: [GitHub Discussions](https://github.com/Rahul0070050/localshare/discussions)
