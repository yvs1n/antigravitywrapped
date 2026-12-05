const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('antigravityWrapped', Object.freeze({
  getStats: (options) => ipcRenderer.invoke('wrapped:getStats', options),
  selectDataDir: () => ipcRenderer.invoke('wrapped:selectDataDir'),
  savePng: (payload) => ipcRenderer.invoke('wrapped:savePng', payload),
  saveVideo: (payload) => ipcRenderer.invoke('wrapped:saveVideo', payload),
  startPhoneShare: (payload) => ipcRenderer.invoke('wrapped:startPhoneShare', payload),
  stopPhoneShare: () => ipcRenderer.invoke('wrapped:stopPhoneShare'),
  checkForUpdates: () => ipcRenderer.invoke('wrapped:checkForUpdates'),
  onMenuAction: (handler) => {
    if (typeof handler !== 'function') return;
    ipcRenderer.on('wrapped:menu-action', (_event, action) => handler(action));
  },
  onPhoneShareEvent: (handler) => {
    if (typeof handler !== 'function') return;
    ipcRenderer.on('wrapped:phoneShareEvent', (_event, info) => handler(info));
  },
}));
