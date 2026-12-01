## Summary of Changes

Describe what this pull request changes and why.

Fixes #(issue_number)

## Type of Change
- [ ] Bug fix (non-breaking fix)
- [ ] New feature (non-breaking enhancement)
- [ ] Breaking change
- [ ] Documentation update
- [ ] Refactoring / build / CI update

## Affected Areas
- [ ] Web client (`client/`)
- [ ] HTTP core server (`server/core/`)
- [ ] Electron shell / IPC (`server/electron/`)
- [ ] Desktop UI (`server/desktop/` or `src/app/`)
- [ ] Shared types (`shared/types.ts`)
- [ ] Tests (`test/`) or Docs (`README.md`, `docs/`)

## Verification
- [ ] Ran `npm run build` without errors
- [ ] Ran `npm test` and `npm run test:integration`
- [ ] Verified behavior in Electron and a client browser (if UI/server changed)
- [ ] Tested on target OS: [Windows / Linux]

## Checklist
- [ ] Shared interfaces updated in `shared/types.ts` (if IPC/API payloads changed)
- [ ] Preact TSX files in `client/src/` import `h` (and `Fragment` if used) from `'preact'`
- [ ] Filesystem paths validated via `resolveSafePath()` (if touching file access)
- [ ] Relevant documentation in `README.md` or `docs/` updated
