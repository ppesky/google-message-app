const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  createTab: (partition) => ipcRenderer.invoke('create-tab', partition),
  closeTab: (partition) => ipcRenderer.invoke('close-tab', partition),
  showTab: (partition) => ipcRenderer.invoke('show-tab', partition)
})
