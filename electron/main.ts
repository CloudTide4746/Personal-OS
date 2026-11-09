import { app, BrowserWindow, ipcMain, Menu, screen, shell } from "electron";
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";

let mainWindow: BrowserWindow | null = null;
let widgetWindow: BrowserWindow | null = null;
let widgetEnabled = false;
let widgetPosition: { x: number; y: number } | undefined;
let dragOrigin: { x: number; y: number; cursorX: number; cursorY: number } | null = null;

const saveWidgetPreferences = () => {
  try {
    writeFileSync(join(app.getPath("userData"), "desktop-widget.json"), JSON.stringify({ enabled: widgetEnabled, position: widgetPosition }));
  } catch { /* The widget remains usable if preferences cannot be saved. */ }
};

const openMainWindow = (route?: string) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (route) mainWindow.webContents.send("app:navigate", route);
};

const createWidgetWindow = () => {
  const area = screen.getPrimaryDisplay().workArea;
  const position = widgetPosition ?? { x: area.x + area.width - 88, y: area.y + area.height - 140 };
  const display = screen.getDisplayNearestPoint(position).workArea;
  const window = new BrowserWindow({
    width: 64, height: 64,
    x: Math.max(display.x, Math.min(position.x, display.x + display.width - 64)),
    y: Math.max(display.y, Math.min(position.y, display.y + display.height - 64)),
    frame: false, transparent: true, backgroundColor: "#00000000",
    resizable: false, maximizable: false, minimizable: false,
    alwaysOnTop: true, skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true, backgroundThrottling: false,
    },
  });
  widgetWindow = window;
  window.setAlwaysOnTop(true, "floating");
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.once("ready-to-show", () => { if (widgetEnabled) window.showInactive(); });
  window.on("closed", () => { widgetWindow = null; });
  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  if (rendererUrl) {
    const url = new URL(rendererUrl);
    url.searchParams.set("desktop-widget", "true");
    void window.loadURL(url.toString());
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"), { query: { "desktop-widget": "true" } });
  }
};

const setWidgetEnabled = (enabled: boolean) => {
  widgetEnabled = enabled;
  if (enabled) {
    if (!widgetWindow) createWidgetWindow();
    else widgetWindow.showInactive();
  } else widgetWindow?.hide();
  saveWidgetPreferences();
  mainWindow?.webContents.send("widget:visibility", enabled);
  return enabled;
};

ipcMain.handle("widget:get-enabled", () => widgetEnabled);
ipcMain.handle("widget:set-enabled", (_event, enabled: unknown) => setWidgetEnabled(enabled === true));
ipcMain.handle("widget:open-main", () => openMainWindow("/effort"));
ipcMain.on("widget:drag-start", (event) => {
  if (!widgetWindow || event.sender !== widgetWindow.webContents) return;
  const [x, y] = widgetWindow.getPosition();
  const cursor = screen.getCursorScreenPoint();
  dragOrigin = { x, y, cursorX: cursor.x, cursorY: cursor.y };
});
ipcMain.on("widget:drag-move", (event) => {
  if (!dragOrigin || !widgetWindow || event.sender !== widgetWindow.webContents) return;
  const cursor = screen.getCursorScreenPoint();
  const area = screen.getDisplayNearestPoint(cursor).workArea;
  widgetWindow.setPosition(
    Math.round(Math.max(area.x, Math.min(area.x + area.width - 64, dragOrigin.x + cursor.x - dragOrigin.cursorX))),
    Math.round(Math.max(area.y, Math.min(area.y + area.height - 64, dragOrigin.y + cursor.y - dragOrigin.cursorY))),
  );
});
ipcMain.on("widget:drag-end", (event) => {
  if (!widgetWindow || event.sender !== widgetWindow.webContents) return;
  dragOrigin = null;
  const [x, y] = widgetWindow.getPosition();
  widgetPosition = { x, y };
  saveWidgetPreferences();
});
ipcMain.handle("widget:menu", (event, running: unknown) => {
  if (event.sender !== widgetWindow?.webContents || !widgetWindow) return;
  const command = (action: string) => () => widgetWindow?.webContents.send("widget:action", action);
  // Add future desktop shortcuts here without changing the floating window.
  Menu.buildFromTemplate([
    { label: "打开计时器", click: () => openMainWindow("/effort") },
    { type: "separator" },
    { label: running === true ? "暂停计时" : "开始 / 继续计时", click: command("toggle") },
    { label: "重置计时", click: command("reset") },
    { label: "计时模式", submenu: [
      { label: "正计时", click: command("stopwatch") },
      ...[5, 15, 25, 45, 60].map((minutes) => ({ label: `倒计时 ${minutes} 分钟`, click: command(`countdown:${minutes}`) })),
    ] },
    { type: "separator" },
    { label: "打开主窗口", click: () => openMainWindow() },
    { label: "隐藏悬浮球", click: () => { setWidgetEnabled(false); } },
  ]).popup({ window: widgetWindow });
});

const isValidExternalUrl = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    frame: false,
    autoHideMenuBar: true,
    minWidth: 1024,
    minHeight: 720,
    webPreferences: {
      preload: join(__dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  mainWindow = window;
  window.on("closed", () => {
    mainWindow = null;
    widgetWindow?.destroy();
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isValidExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    event.preventDefault();
    if (isValidExternalUrl(url)) {
      void shell.openExternal(url);
    }
  });

  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  if (rendererUrl) {
    void window.loadURL(rendererUrl);
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"));
  }
};

ipcMain.handle("app:get-version", () => app.getVersion());
ipcMain.handle("window:minimize", (event) => BrowserWindow.fromWebContents(event.sender)?.minimize());
ipcMain.handle("window:toggle-maximize", (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) return false;
  if (window.isMaximized()) window.unmaximize(); else window.maximize();
  return window.isMaximized();
});
ipcMain.handle("window:is-maximized", (event) => BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false);
ipcMain.handle("window:close", (event) => BrowserWindow.fromWebContents(event.sender)?.close());
ipcMain.handle("app:open-external", (_event, url: unknown) => {
  if (typeof url !== "string" || !isValidExternalUrl(url)) {
    return false;
  }
  void shell.openExternal(url);
  return true;
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  try {
    const preferences = JSON.parse(readFileSync(join(app.getPath("userData"), "desktop-widget.json"), "utf8"));
    widgetEnabled = preferences.enabled === true;
    if (Number.isFinite(preferences.position?.x) && Number.isFinite(preferences.position?.y)) widgetPosition = preferences.position;
  } catch { /* First launch uses the in-app switch. */ }
  createWindow();
  if (widgetEnabled) createWidgetWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
