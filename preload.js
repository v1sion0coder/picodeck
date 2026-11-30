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
  recordCode: () => ipcRenderer.invoke('code:record'),
  cancelRecord: () => ipcRenderer.invoke('code:cancel'),
  info: () => ipcRenderer.invoke('deck:info'),
  onLive: (cb) => ipcRenderer.on('code:live', (_e, t) => cb(t)),
  onDown: (cb) => ipcRenderer.on('deck:down', (_e, d) => cb(d)),
  onStatus: (cb) => ipcRenderer.on('deck:status', (_e, s) => cb(s)),
  onEvent: (cb) => ipcRenderer.on('deck:event', (_e, ev) => cb(ev)),
  onActive: (cb) => ipcRenderer.on('deck:active', (_e, a) => cb(a)),
  onWinState: (cb) => ipcRenderer.on('win:state', (_e, s) => cb(s)),
  btScan: () => ipcRenderer.invoke('bt:scan'),
  btPair: (d) => ipcRenderer.invoke('bt:pair', d),
  btForget: () => ipcRenderer.invoke('bt:forget'),
  onBtDevice: (cb) => ipcRenderer.on('bt:device', (_e, d) => cb(d)),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdate: (cb) => ipcRenderer.on('update:available', (_e, u) => cb(u)),
  onUpdateProgress: (cb) => ipcRenderer.on('update:progress', (_e, p) => cb(p)),
  win: {
    min: () => ipcRenderer.send('win:min'),
    max: () => ipcRenderer.send('win:max'),
    close: () => ipcRenderer.send('win:close'),
  },
});
