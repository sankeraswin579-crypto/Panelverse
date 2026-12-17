'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('panelverseDesktop', Object.freeze({
  platform: process.platform,
  checkForUpdates: () => ipcRenderer.invoke('panelverse:check-for-updates'),
  installUpdate: () => ipcRenderer.invoke('panelverse:install-update'),
  onUpdateStatus: callback => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('panelverse:update-status', listener);
    return () => ipcRenderer.removeListener('panelverse:update-status', listener);
  }
}));
