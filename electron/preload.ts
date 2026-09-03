import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("personalOS", {
  app: {
    getVersion: () => ipcRenderer.invoke("app:get-version"),
    openExternal: (url: string) => ipcRenderer.invoke("app:open-external", url),
  },
  window: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    toggleMaximize: () => ipcRenderer.invoke("window:toggle-maximize"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    close: () => ipcRenderer.invoke("window:close"),
  },
});
