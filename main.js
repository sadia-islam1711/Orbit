/**
 * Orbit Habit Tracker - Main Process
 * Architected with Electron security best practices, custom titlebar support,
 * custom app icon integration, and robust local JSON file storage.
 */

const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const StorageEngine = require('./storage');

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow = null;
let storageEngine = null;

const THEME_BG_COLORS = {
  dark: '#070b12',
  light: '#f1f5f9',
  aurora: '#050d0c',
  ember: '#110912',
  cyber: '#090617'
};

function createWindow() {
  const isMac = process.platform === 'darwin';
  const iconPath = path.join(__dirname, 'assets/icons/icon.png');

  mainWindow = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 940,
    minHeight: 640,
    frame: false,
    titleBarStyle: 'hidden',
    icon: iconPath,
    ...(isMac ? { trafficLightPosition: { x: 18, y: 16 } } : {}),
    backgroundColor: '#070b12',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:state-changed', { isMaximized: true });
    }
  });

  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:state-changed', { isMaximized: false });
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) {
      event.preventDefault();
      if (url.startsWith('https:') || url.startsWith('http:')) {
        shell.openExternal(url);
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('load-data', async () => {
    try {
      return await storageEngine.load();
    } catch (err) {
      console.error('[Main] Failed to handle load-data:', err);
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('save-data', async (_event, data) => {
    try {
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid payload passed to save-data');
      }
      return await storageEngine.save(data);
    } catch (err) {
      console.error('[Main] Failed to handle save-data:', err);
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('reset-data', async () => {
    try {
      return await storageEngine.reset();
    } catch (err) {
      console.error('[Main] Failed to handle reset-data:', err);
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('get-storage-stats', async () => {
    return storageEngine.getStats();
  });

  ipcMain.on('window-controls', (_event, action) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    switch (action) {
      case 'minimize':
        mainWindow.minimize();
        break;
      case 'maximize':
        if (mainWindow.isMaximized()) {
          mainWindow.unmaximize();
        } else {
          mainWindow.maximize();
        }
        break;
      case 'close':
        mainWindow.close();
        break;
      default:
        console.warn(`[Main] Unknown window-controls action: ${action}`);
    }
  });

  ipcMain.on('set-window-theme', (_event, themeName) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const bg = THEME_BG_COLORS[themeName] || THEME_BG_COLORS.dark;
    mainWindow.setBackgroundColor(bg);
  });

  ipcMain.handle('window:is-maximized', () => {
    return mainWindow && !mainWindow.isDestroyed() ? mainWindow.isMaximized() : false;
  });

  ipcMain.handle('get-app-info', () => {
    return {
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome,
      nodeVersion: process.versions.node,
      userDataPath: app.getPath('userData')
    };
  });
}

app.whenReady().then(() => {
  const userDataPath = app.getPath('userData');
  storageEngine = new StorageEngine(userDataPath);

  if (process.platform === 'darwin' && app.dock) {
    try {
      app.dock.setIcon(path.join(__dirname, 'assets/icons/icon.png'));
    } catch (err) {
      // Non-fatal in packaged builds where Info.plist icon applies
    }
  }

  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
