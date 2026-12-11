const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("lilyco", {
  run: (action) => ipcRenderer.invoke("lilyco:desktop", action),
});
