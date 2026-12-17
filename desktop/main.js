'use strict';

const { app, BrowserWindow, dialog, ipcMain, shell, Notification } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');

const APP_URL = process.env.PANELVERSE_DESKTOP_URL || 'https://panelverse-dhu0.onrender.com';
const APP_ORIGIN = new URL(APP_URL).origin;
let mainWindow;
let downloadedUpdate = false;

function sendUpdateStatus(status, details = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('panelverse:update-status', { status, ...details });
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 900,
    minHeight: 620,
    title: 'PanelVerse',
    backgroundColor: '#0c1018',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== APP_ORIGIN) {
      event.preventDefault();
      if (url.startsWith('https://')) shell.openExternal(url);
    }
  });
  mainWindow.loadURL(APP_URL);
  mainWindow.on('closed', () => { mainWindow = null; });
}

function configureUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on('checking-for-update', () => sendUpdateStatus('checking'));
  autoUpdater.on('update-available', info => sendUpdateStatus('available', { version: info.version }));
  autoUpdater.on('update-not-available', info => sendUpdateStatus('current', { version: info.version }));
  autoUpdater.on('download-progress', progress => sendUpdateStatus('downloading', { percent: Math.round(progress.percent) }));
  autoUpdater.on('update-downloaded', info => {
    downloadedUpdate = true;
    sendUpdateStatus('downloaded', { version: info.version });
    if (Notification.isSupported()) {
      new Notification({ title: 'PanelVerse update ready', body: `Version ${info.version} installs when you close PanelVerse.` }).show();
    }
  });
  autoUpdater.on('error', error => {
    sendUpdateStatus('error', { message: error.message });
    console.error('PanelVerse update check failed:', error.message);
  });

  ipcMain.handle('panelverse:check-for-updates', async () => {
    try {
      const result = await autoUpdater.checkForUpdates();
      return { ok: true, version: result?.updateInfo?.version || app.getVersion() };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  });
  ipcMain.handle('panelverse:install-update', () => {
    if (!downloadedUpdate) return false;
    autoUpdater.quitAndInstall(false, true);
    return true;
  });
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.panelverse.desktop');
  createWindow();
  if (app.isPackaged) {
    configureUpdater();
    setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 5000);
    setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000);
  }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
