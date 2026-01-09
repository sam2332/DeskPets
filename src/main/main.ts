import { app, BrowserWindow, Tray, Menu, globalShortcut } from 'electron';
import * as path from 'path';
import { WindowState, loadWindowState, saveWindowState } from './windowState';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

const isDev = process.env.NODE_ENV !== 'production';

function createWindow(): void {
  const windowState = loadWindowState();

  mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 300,
    minHeight: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: true,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Make window visible and focused
  mainWindow.show();
  mainWindow.focus();

  // Load renderer
  if (isDev) {
    // Try the default Vite port, fallback to common alternatives
    const vitePort = process.env.VITE_PORT || '5173';
    mainWindow.loadURL(`http://localhost:${vitePort}`);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    // Production: renderer is at dist/renderer/index.html
    // Main is at dist/main/main/main.js, so go up 2 levels
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'));
  }

  // Save window state on move/resize
  mainWindow.on('moved', () => {
    if (mainWindow) {
      const bounds = mainWindow.getBounds();
      saveWindowState({ ...bounds });
    }
  });

  mainWindow.on('resized', () => {
    if (mainWindow) {
      const bounds = mainWindow.getBounds();
      saveWindowState({ ...bounds });
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray(): void {
  // Use a placeholder icon path - replace with actual icon
  const iconPath = isDev 
    ? path.join(__dirname, '../../../assets/tray-icon.png')
    : path.join(__dirname, '../../../assets/tray-icon.png');
  
  try {
    tray = new Tray(iconPath);
  } catch {
    // Fallback if icon doesn't exist
    console.log('Tray icon not found, skipping tray creation');
    return;
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Garden',
      click: () => mainWindow?.show(),
    },
    {
      label: 'Settings',
      click: () => {
        mainWindow?.webContents.send('open-settings');
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]);

  tray.setToolTip('ZenGarden');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    mainWindow?.show();
  });
}

function registerShortcuts(): void {
  // Ctrl+Shift+G to toggle settings
  globalShortcut.register('CommandOrControl+Shift+G', () => {
    mainWindow?.webContents.send('toggle-settings');
  });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  registerShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
