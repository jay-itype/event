const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  connectMongo: (uri) => ipcRenderer.invoke('mongo:connect', uri),
  getMongoStatus: () => ipcRenderer.invoke('mongo:status'),
  loadMongoData: (collection) => ipcRenderer.invoke('mongo:load', collection),
  saveMongoData: (collection, data) => ipcRenderer.invoke('mongo:save', collection, data),
  syncMongoData: (allData) => ipcRenderer.invoke('mongo:sync', allData),
})
