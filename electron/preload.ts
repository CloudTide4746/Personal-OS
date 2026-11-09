import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("personalOS", {
  app: {
    getVersion: () => ipcRenderer.invoke("app:get-version"),
    openExternal: (url: string) => ipcRenderer.invoke("app:open-external", url),
    onNavigate: (callback: (route: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, route: string) => callback(route);
      ipcRenderer.on("app:navigate", listener);
      return () => { ipcRenderer.removeListener("app:navigate", listener); };
    },
  },
  widget: {
    getEnabled: () => ipcRenderer.invoke("widget:get-enabled"),
    setEnabled: (enabled: boolean) => ipcRenderer.invoke("widget:set-enabled", enabled),
    openMain: () => ipcRenderer.invoke("widget:open-main"),
    showMenu: (running: boolean) => ipcRenderer.invoke("widget:menu", running),
    dragStart: () => ipcRenderer.send("widget:drag-start"),
    dragMove: () => ipcRenderer.send("widget:drag-move"),
    dragEnd: () => ipcRenderer.send("widget:drag-end"),
    onVisibility: (callback: (enabled: boolean) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, enabled: boolean) => callback(enabled);
      ipcRenderer.on("widget:visibility", listener);
      return () => { ipcRenderer.removeListener("widget:visibility", listener); };
    },
    onAction: (callback: (action: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, action: string) => callback(action);
      ipcRenderer.on("widget:action", listener);
      return () => { ipcRenderer.removeListener("widget:action", listener); };
    },
  },
  window: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    toggleMaximize: () => ipcRenderer.invoke("window:toggle-maximize"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    close: () => ipcRenderer.invoke("window:close"),
  },
});
