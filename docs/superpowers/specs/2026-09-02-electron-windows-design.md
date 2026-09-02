# Personal OS Windows Desktop Design

## Goal

Turn the existing React/Vite Personal OS web application into a Windows desktop
application without changing its product workflows. The first desktop release
will be version `1.0.0` and will provide a Windows installer (`.exe`) through
GitHub Releases.

## Scope

- Preserve the existing React UI, routing, and Dexie-backed records.
- Add an Electron main process, a narrow preload bridge, and secure defaults.
- Produce Windows x64 NSIS installer and portable executable artifacts.
- Keep browser development (`npm run dev`) available and add desktop development
  and packaging commands.
- Replace the template README with a user-facing project introduction and
  browser/desktop usage guide.

Out of scope: macOS/Linux packages, cloud sync, multi-device accounts, native
database migration, auto-update service, and changing the app's features.

## Architecture

```
React renderer (existing Vite application)
              |
       preload bridge
              |
 Electron main process
    |                  |
window lifecycle   external-link handler
```

The renderer remains an isolated browser context. It cannot access Node.js or
Electron APIs directly. A context-isolated preload script exposes only the
small APIs the renderer needs, beginning with a version getter and a vetted
external-link opener. The main process denies arbitrary navigation and opens
external URLs only in the system browser.

In development, Electron loads Vite's development server. In production it
loads Vite's generated `dist/index.html`. This preserves HMR locally while
making the packaged app self-contained.

## Data and Compatibility

The application keeps using Dexie/IndexedDB in Electron's Chromium profile.
No records are uploaded or transformed as part of the Electron conversion.
The existing in-app JSON export remains the recovery path and is documented in
the README. Browser and desktop records are separate local stores; users move
data between them with export/import rather than automatic synchronization.

## Build and Release

`electron-vite` will integrate the existing Vite renderer build with Electron
main and preload builds. `electron-builder` will create Windows x64 NSIS and
portable artifacts, with application metadata and icons held under the project
tree. Package scripts cover development, type checking/building, and Windows
packaging. GitHub Actions is not added in this first slice; releases are made
from verified local artifacts and an annotated `v1.0.0` tag.

## Error Handling

- A failed renderer load displays a standard Electron error instead of exposing
  Node capabilities.
- Failed external links remain in the app and are logged to the main-process
  console.
- Packaging errors fail the release command without producing a release tag.
- The README tells users to export data before upgrades or machine changes.

## Verification

1. `npm run lint` passes.
2. `npm run build` passes.
3. Desktop renderer/main/preload builds pass.
4. Windows pack command emits both installer and portable artifacts.
5. A smoke run opens the desktop window and loads the dashboard.
6. Git status confirms only task-related files are committed; the pre-existing
   `workbench-spa` deletion stays uncommitted.
