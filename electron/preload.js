const { contextBridge, ipcRenderer } = require("electron");

// Exponer de forma segura variables e interfaces al frontend
contextBridge.exposeInMainWorld("electronAPI", {
  isElectron: true,
  platform: process.platform,
  printTicket: (options) => ipcRenderer.invoke("print-ticket", options),
});

