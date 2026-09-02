# Electron Windows Desktop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Package Personal OS as a secure Windows desktop application while retaining the existing Vite web workflow and local records.

**Architecture:** Electron's main process owns the application window and outbound-link policy. A context-isolated preload bridge exposes only `app.getVersion()` and `app.openExternal(url)` to the React renderer; Vite continues to build the renderer and Electron Builder turns the production assets into NSIS and portable Windows x64 executables.

**Tech Stack:** Electron, electron-vite, electron-builder, React 19, TypeScript, Vite, Dexie.

**Spec:** `docs/superpowers/specs/2026-09-02-electron-windows-design.md`

## Global Constraints

- Target Windows x64 only in this release; create NSIS and portable artifacts.
- Keep React workflows and Dexie/IndexedDB data intact; no cloud sync or native database migration.
- Keep `npm run dev` for browser development.
- Renderer code must not receive Node.js or unrestricted Electron access.
- Do not stage or alter the pre-existing `workbench-spa` deletion.
- Version is `1.0.0`; release tag is annotated `v1.0.0` after verification.

---

## File Structure

- `electron/main.ts`: Window lifecycle, development/production loading, and navigation policy.
- `electron/preload.ts`: Narrow, context-isolated renderer bridge.
- `electron.vite.config.ts`: Renderer, main-process, and preload build configuration.
- `src/types/electron.d.ts`: Type declarations for `window.personalOS`.
- `src/App.tsx`: Desktop-only external-link interceptor.
- `package.json`: Version, desktop scripts, Electron Builder metadata, and dependencies.
- `README.md`: Project overview, desktop installation/use, development/build, data safety, and release information.

### Task 1: Add Electron build foundation

**Files:**
- Create: `electron/main.ts`
- Create: `electron/preload.ts`
- Create: `electron.vite.config.ts`
- Modify: `package.json`

**Interfaces:**
- Produces `npm run dev:desktop`, `npm run build:desktop`, and `npm run dist:win`.
- Produces a packaged main process that loads Vite during development and `dist/index.html` in production.

- [ ] **Step 1: Add desktop packages**

Run:

```powershell
npm install -D electron electron-vite electron-builder
```

- [ ] **Step 2: Add Electron configuration and scripts**

Set package metadata and scripts to:

```json
{
  "main": "out/main/index.js",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "dev:desktop": "electron-vite dev",
    "build": "tsc -b && vite build",
    "build:desktop": "electron-vite build",
    "dist:win": "npm run build:desktop && electron-builder --win nsis portable --x64"
  },
  "build": {
    "appId": "com.cloudtide.personal-os",
    "productName": "Personal OS",
    "files": ["out/**"],
    "win": { "target": ["nsis", "portable"], "arch": ["x64"] }
  }
}
```

Configure `electron.vite.config.ts` with `main`, `preload`, and the existing Vite React/Tailwind renderer plugins.

- [ ] **Step 3: Implement secure desktop entry points**

Implement `createWindow()` with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and `webSecurity: true`. Load `process.env.ELECTRON_RENDERER_URL` in development and `../renderer/index.html` otherwise. Deny `will-navigate` navigation outside the app and call `shell.openExternal` only for `https:` URLs from a validated IPC handler.

In preload, expose this exact bridge:

```ts
contextBridge.exposeInMainWorld("personalOS", {
  app: {
    getVersion: () => ipcRenderer.invoke("app:get-version"),
    openExternal: (url: string) => ipcRenderer.invoke("app:open-external", url),
  },
});
```

- [ ] **Step 4: Verify desktop builds**

Run:

```powershell
npm run build:desktop
```

Expected: `out/main/index.js`, `out/preload/index.js`, and renderer assets are generated without TypeScript errors.

- [ ] **Step 5: Commit the foundation**

```powershell
git add -- package.json package-lock.json electron electron.vite.config.ts
git commit -m "feat: add Electron Windows packaging"
```

### Task 2: Integrate the renderer safely

**Files:**
- Create: `src/types/electron.d.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes `window.personalOS.app.openExternal(url)` from Task 1.
- Produces typed desktop-only external-link behavior while leaving web behavior unchanged.

- [ ] **Step 1: Add the renderer bridge type**

Create the global declaration:

```ts
interface Window {
  personalOS?: {
    app: {
      getVersion(): Promise<string>;
      openExternal(url: string): Promise<boolean>;
    };
  };
}
```

- [ ] **Step 2: Add a failing browser-equivalence check**

Start the browser build before changing `App.tsx`:

```powershell
npm run build
```

Expected: PASS. This establishes that the web-only renderer remains valid before the optional bridge is used.

- [ ] **Step 3: Intercept desktop external links only**

In `App.tsx`, add an `onClickCapture` handler to the application root. If `window.personalOS` exists and the closest anchor has an `https:` URL, prevent the default navigation and await `window.personalOS.app.openExternal(url)`. Do nothing for internal paths, non-HTTP(S) links, or browser execution.

- [ ] **Step 4: Verify browser and desktop build compatibility**

Run:

```powershell
npm run build
npm run build:desktop
```

Expected: both commands pass; no import of Electron or Node exists under `src/`.

- [ ] **Step 5: Commit renderer integration**

```powershell
git add -- src/App.tsx src/types/electron.d.ts
git commit -m "feat: add secure desktop renderer bridge"
```

### Task 3: Write project documentation and package the Windows release

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes package scripts from Task 1 and backup behavior from `src/lib/export-data.ts`.
- Produces user instructions for installing, using, developing, packaging, and backing up Personal OS.

- [ ] **Step 1: Replace the template README**

Document the project in Chinese with a centered title, badges, collapsible sections, feature map, an embedded existing `src/assets/hero.png` preview, Mermaid flowchart, desktop installation steps, browser/desktop development commands, Windows packaging command, local-data/backup explanation, directory map, and FAQ. State explicitly that the first desktop release targets Windows x64 and local data does not automatically synchronize with browser data.

- [ ] **Step 2: Run quality checks**

Run:

```powershell
npm run lint
npm run build
npm run build:desktop
npm run dist:win
```

Expected: lint/builds pass and `release/` contains an NSIS installer and a portable `.exe`.

- [ ] **Step 3: Smoke test the packaged application**

Run the generated portable executable. Confirm that the window opens to the dashboard, a navigation change works, and exported data still downloads as a JSON file. Close the app normally.

- [ ] **Step 4: Commit documentation and release metadata**

```powershell
git add -- README.md package.json package-lock.json
git commit -m "docs: add desktop application guide"
git status --short
```

Expected: only the pre-existing `D workbench-spa` remains unstaged.

### Task 4: Publish v1.0.0

**Files:**
- No source files.

**Interfaces:**
- Consumes verified Windows artifacts from Task 3.
- Produces annotated Git tag `v1.0.0` and a GitHub Latest Release with both `.exe` assets.

- [ ] **Step 1: Inspect staged release state**

Run:

```powershell
git status --short
git log --oneline -4
```

Expected: no task-related working-tree changes; `workbench-spa` remains untouched.

- [ ] **Step 2: Create and push the annotated tag**

Run:

```powershell
git tag -a v1.0.0 -m "Personal OS v1.0.0"
git push origin main v1.0.0
```

- [ ] **Step 3: Create the GitHub Latest Release**

Run:

```powershell
gh release create v1.0.0 release/*.exe --title "Personal OS v1.0.0" --notes "首个 Windows 桌面版：本地优先的个人生活与执行系统。"
```

Expected: GitHub reports the release URL and both Windows `.exe` artifacts appear in the release assets.
