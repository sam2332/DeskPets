import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods to renderer
contextBridge.exposeInMainWorld('zenGarden', {
  // Window control
  openSettingsWindow: () => ipcRenderer.invoke('open-settings-window'),
  openCreaturesWindow: () => ipcRenderer.invoke('open-creatures-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),

  onOpenSettings: (callback: () => void) => {
    ipcRenderer.on('open-settings', callback);
  },
  onToggleSettings: (callback: () => void) => {
    ipcRenderer.on('toggle-settings', callback);
  },

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: unknown) => ipcRenderer.invoke('save-settings', settings),
  onSettingsChanged: (callback: (settings: unknown) => void) => {
    ipcRenderer.on('settings-changed', (_, settings) => callback(settings));
  },

  // Creature management (for creature manager window)
  getCreatureData: () => ipcRenderer.invoke('get-creature-data'),
  spawnCreature: (name: string) => ipcRenderer.invoke('spawn-creature', name),
  despawnCreature: (id: string) => ipcRenderer.invoke('despawn-creature', id),
  despawnAllCreatures: () => ipcRenderer.invoke('despawn-all-creatures'),

  // Creature management (for main window to respond to requests)
  onRequestCreatureData: (callback: () => void) => {
    ipcRenderer.on('request-creature-data', callback);
  },
  sendCreatureData: (data: unknown) => {
    ipcRenderer.send('creature-data-response', data);
  },
  onSpawnCreature: (callback: (name: string) => void) => {
    ipcRenderer.on('spawn-creature', (_, name) => callback(name));
  },
  onDespawnCreature: (callback: (id: string) => void) => {
    ipcRenderer.on('despawn-creature', (_, id) => callback(id));
  },
  onDespawnAllCreatures: (callback: () => void) => {
    ipcRenderer.on('despawn-all-creatures', callback);
  },

  // System APIs (to be implemented)
  getActiveWindowTitle: (): Promise<string> => {
    return ipcRenderer.invoke('get-active-window-title');
  },
  getTimeSinceLastInput: (): Promise<number> => {
    return ipcRenderer.invoke('get-time-since-last-input');
  },
  getTimeOfDay: (): number => {
    return new Date().getHours();
  },

  // Plugin management (to be implemented)
  getCreaturePlugins: (): Promise<string[]> => {
    return ipcRenderer.invoke('get-creature-plugins');
  },
  onPluginChanged: (callback: (pluginName: string) => void) => {
    ipcRenderer.on('plugin-changed', (_, pluginName) => callback(pluginName));
  },
});

// Type definitions for the exposed API
export interface ZenGardenAPI {
  // Window control
  openSettingsWindow: () => Promise<void>;
  openCreaturesWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  onOpenSettings: (callback: () => void) => void;
  onToggleSettings: (callback: () => void) => void;

  // Settings
  getSettings: () => Promise<unknown>;
  saveSettings: (settings: unknown) => Promise<void>;
  onSettingsChanged: (callback: (settings: unknown) => void) => void;

  // Creature management (for creature manager window)
  getCreatureData: () => Promise<{ available: string[]; active: unknown[] }>;
  spawnCreature: (name: string) => Promise<void>;
  despawnCreature: (id: string) => Promise<void>;
  despawnAllCreatures: () => Promise<void>;

  // Creature management (for main window)
  onRequestCreatureData: (callback: () => void) => void;
  sendCreatureData: (data: unknown) => void;
  onSpawnCreature: (callback: (name: string) => void) => void;
  onDespawnCreature: (callback: (id: string) => void) => void;
  onDespawnAllCreatures: (callback: () => void) => void;

  // System APIs
  getActiveWindowTitle: () => Promise<string>;
  getTimeSinceLastInput: () => Promise<number>;
  getTimeOfDay: () => number;
  getCreaturePlugins: () => Promise<string[]>;
  onPluginChanged: (callback: (pluginName: string) => void) => void;
}

declare global {
  interface Window {
    zenGarden: ZenGardenAPI;
  }
}
