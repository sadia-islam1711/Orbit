/**
 * Orbit Habit Tracker - Preload Script
 * Exposes a strictly typed, secure API bridge between the isolated renderer
 * and the privileged Electron main process.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  loadData: () => ipcRenderer.invoke('load-data'),

  saveData: (data) => ipcRenderer.invoke('save-data', data),

  resetData: () => ipcRenderer.invoke('reset-data'),

  getStorageStats: () => ipcRenderer.invoke('get-storage-stats'),

  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  setWindowTheme: (themeName) => ipcRenderer.send('set-window-theme', themeName),

  windowControls: {
    minimize: () => ipcRenderer.send('window-controls', 'minimize'),
    maximize: () => ipcRenderer.send('window-controls', 'maximize'),
    close: () => ipcRenderer.send('window-controls', 'close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized'),

    onStateChange: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const subscription = (_event, state) => callback(state);
      ipcRenderer.on('window:state-changed', subscription);
      return () => {
        ipcRenderer.removeListener('window:state-changed', subscription);
      };
    }
  }
});
