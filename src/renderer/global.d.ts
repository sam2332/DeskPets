/**
 * Type declarations for the ZenGarden API exposed via preload
 */

interface ZenGardenAPI {
  // Window control
  openSettingsWindow: () => Promise<void>;
  openCreaturesWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  onOpenSettings: (callback: () => void) => void;
  onToggleSettings: (callback: () => void) => void;

  // Settings
  getSettings: () => Promise<AppSettings | null>;
  saveSettings: (settings: AppSettings) => Promise<void>;
  onSettingsChanged: (callback: (settings: AppSettings) => void) => void;

  // Creature management (for creature manager window)
  getCreatureData: () => Promise<{ available: string[]; active: CreatureInfo[] }>;
  spawnCreature: (name: string) => Promise<void>;
  despawnCreature: (id: string) => Promise<void>;
  despawnAllCreatures: () => Promise<void>;

  // Creature management (for main window)
  onRequestCreatureData: (callback: () => void) => void;
  sendCreatureData: (data: { available: string[]; active: CreatureInfo[] }) => void;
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

interface AppSettings {
  alwaysOnTop: boolean;
  autoStart: boolean;
  background: string;
  dayNight: boolean;
  weather: string;
  volume: number;
  mute: boolean;
}

interface CreatureInfo {
  id: string;
  pluginName: string;
  position: { x: number; y: number };
}

declare global {
  interface Window {
    zenGarden: ZenGardenAPI;
  }
}

export {};
