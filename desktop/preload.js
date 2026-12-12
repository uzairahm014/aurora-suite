const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('auroraAgent', {
  version: '2.1.0',
  platform: process.platform,
  selfHash: () => ipcRenderer.invoke('agent:selfHash'),
  checkBuild: () => ipcRenderer.invoke('agent:checkBuild'),
  listDevices: () => ipcRenderer.invoke('agent:listDevices'),
  flashTools: () => ipcRenderer.invoke('agent:flashTools'),
  flashIpsw: (opts) => ipcRenderer.invoke('agent:flashIpsw', opts),
  onFlash: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('agent:flashProgress', handler);
    return () => ipcRenderer.removeListener('agent:flashProgress', handler);
  },
  signIpa: (opts) => ipcRenderer.invoke('agent:signIpa', opts),
  installIpa: (opts) => ipcRenderer.invoke('agent:installIpa', opts),
  shareMedia: (opts) => ipcRenderer.invoke('agent:shareMedia', opts),
  shareStop: () => ipcRenderer.invoke('agent:shareStop'),
  mediaUsb: (opts) => ipcRenderer.invoke('agent:mediaUsb', opts),
  pickIpa: () => ipcRenderer.invoke('agent:pickIpa'),
  pickFolder: () => ipcRenderer.invoke('agent:pickFolder'),
  openPath: (p) => ipcRenderer.invoke('agent:openPath', p),
  certWatchDir: () => ipcRenderer.invoke('agent:certWatchDir'),
  openExternal: (url) => ipcRenderer.invoke('agent:openExternal', url),
  onCert: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('agent:cert', handler);
    return () => ipcRenderer.removeListener('agent:cert', handler);
  }
});
