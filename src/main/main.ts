import { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { WindowState, loadWindowState, saveWindowState } from './windowState';

let mainWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let creaturesWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

// Use app.isPackaged for reliable production detection in Electron
// Falls back to NODE_ENV check for edge cases
const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';

// Settings storage
interface AppSettings {
  alwaysOnTop: boolean;
  autoStart: boolean;
  background: string;
  dayNight: boolean;
  weather: string;
  volume: number;
  mute: boolean;
}

function getSettingsPath(): string {
  const userDataPath = app.getPath('documents');
  const zenGardenPath = path.join(userDataPath, 'ZenGarden');
  if (!fs.existsSync(zenGardenPath)) {
    fs.mkdirSync(zenGardenPath, { recursive: true });
  }
  return path.join(zenGardenPath, 'settings.json');
}

function loadSettings(): AppSettings {
  try {
    const settingsPath = getSettingsPath();
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
  return {
    alwaysOnTop: true,
    autoStart: false,
    background: 'transparent',
    dayNight: false,
    weather: 'clear',
    volume: 80,
    mute: false,
  };
}

function saveSettings(settings: AppSettings): void {
  try {
    fs.writeFileSync(getSettingsPath(), JSON.stringify(settings, null, 2));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

function createWindow(): void {
  const windowState = loadWindowState();
  const settings = loadSettings();

  mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 300,
    minHeight: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: settings.alwaysOnTop,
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

function createSettingsWindow(): void {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 400,
    height: 520,
    minWidth: 350,
    minHeight: 400,
    frame: false,
    resizable: true,
    parent: mainWindow || undefined,
    modal: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (isDev) {
    const vitePort = process.env.VITE_PORT || '5173';
    settingsWindow.loadURL(`http://localhost:${vitePort}/settings.html`);
  } else {
    settingsWindow.loadFile(path.join(__dirname, '../../renderer/settings.html'));
  }

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function createCreaturesWindow(): void {
  if (creaturesWindow) {
    creaturesWindow.focus();
    return;
  }

  creaturesWindow = new BrowserWindow({
    width: 450,
    height: 550,
    minWidth: 350,
    minHeight: 400,
    frame: false,
    resizable: true,
    parent: mainWindow || undefined,
    modal: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (isDev) {
    const vitePort = process.env.VITE_PORT || '5173';
    creaturesWindow.loadURL(`http://localhost:${vitePort}/creatures.html`);
  } else {
    creaturesWindow.loadFile(path.join(__dirname, '../../renderer/creatures.html'));
  }

  creaturesWindow.on('closed', () => {
    creaturesWindow = null;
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
      label: 'Creature Manager',
      click: () => createCreaturesWindow(),
    },
    {
      label: 'Settings',
      click: () => createSettingsWindow(),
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
    createSettingsWindow();
  });
}

function registerIpcHandlers(): void {
  // Window management
  ipcMain.handle('open-settings-window', () => {
    createSettingsWindow();
  });

  ipcMain.handle('open-creatures-window', () => {
    createCreaturesWindow();
  });

  ipcMain.handle('close-window', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    win?.close();
  });

  // Settings
  ipcMain.handle('get-settings', () => {
    return loadSettings();
  });

  ipcMain.handle('save-settings', (_, settings: AppSettings) => {
    saveSettings(settings);
    // Apply settings that can be changed at runtime
    if (mainWindow) {
      mainWindow.setAlwaysOnTop(settings.alwaysOnTop);
    }
    // Notify main window about settings change
    mainWindow?.webContents.send('settings-changed', settings);
  });

  // Creature management - these need to communicate with the renderer
  ipcMain.handle('get-creature-data', async () => {
    return new Promise((resolve) => {
      mainWindow?.webContents.send('request-creature-data');
      ipcMain.once('creature-data-response', (_, data) => {
        resolve(data);
      });
      // Timeout fallback
      setTimeout(() => resolve({ available: [], active: [] }), 1000);
    });
  });

  ipcMain.handle('spawn-creature', async (_, name: string) => {
    mainWindow?.webContents.send('spawn-creature', name);
  });

  ipcMain.handle('despawn-creature', async (_, id: string) => {
    mainWindow?.webContents.send('despawn-creature', id);
  });

  ipcMain.handle('despawn-all-creatures', async () => {
    mainWindow?.webContents.send('despawn-all-creatures');
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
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
