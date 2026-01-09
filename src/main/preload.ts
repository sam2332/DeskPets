import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods to renderer
contextBridge.exposeInMainWorld('zenGarden', {
  // Window control
  onOpenSettings: (callback: () => void) => {
    ipcRenderer.on('open-settings', callback);
  },
  onToggleSettings: (callback: () => void) => {
    ipcRenderer.on('toggle-settings', callback);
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
  onOpenSettings: (callback: () => void) => void;
  onToggleSettings: (callback: () => void) => void;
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
