// Safe bridge between the PicoDeck window and the main process.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deck', {
  init: () => ipcRenderer.invoke('deck:init'),
  save: (cfg) => ipcRenderer.invoke('deck:save', cfg),
  test: (action) => ipcRenderer.invoke('deck:test', action),
  pickFile: () => ipcRenderer.invoke('dialog:pickFile'),
  exportProfile: (p) => ipcRenderer.invoke('profile:export', p),
  importProfile: () => ipcRenderer.invoke('profile:import'),
  listApps: () => ipcRenderer.invoke('apps:list'),
  onStatus: (cb) => ipcRenderer.on('deck:status', (_e, s) => cb(s)),
  onEvent: (cb) => ipcRenderer.on('deck:event', (_e, ev) => cb(ev)),
  onActive: (cb) => ipcRenderer.on('deck:active', (_e, a) => cb(a)),
  onWinState: (cb) => ipcRenderer.on('win:state', (_e, s) => cb(s)),
  win: {
    min: () => ipcRenderer.send('win:min'),
    max: () => ipcRenderer.send('win:max'),
    close: () => ipcRenderer.send('win:close'),
  },
});
