/**
 * Shared type definitions for ZenGarden
 * Used by both main process and renderer
 */

// ============================================
// Creature Plugin Types
// ============================================

export interface CreatureAPI {
  // Movement
  moveTo(x: number, y: number, speed: number): void;
  stop(): void;
  getPosition(): Position;
  isMoving(): boolean;

  // Animation
  playAnimation(name: string, loop: boolean): void;
  isAnimationFinished(): boolean;
  setAnimationSpeed(fps: number): void;

  // Props
  spawnProp(type: string, x: number, y: number, lifetime: number): string;
  despawn(propId: string): void;

  // Perception
  getWindowBounds(): Size;
  getBounds(): Size;
  getDepthWallY(): number;
  randomPosition(): Position;

  // System Access
  getActiveWindowTitle(): Promise<string>;
  getTimeSinceLastInput(): Promise<number>;
  getTimeOfDay(): number;
  
  // Weather
  getWeather(): WeatherInfo | null;
  
  // Environment (weather + day/night combined)
  getEnvironment(): EnvironmentInfo;
  getDayNight(): DayNightInfo;
  isNight(): boolean;
  isDay(): boolean;

  // Audio
  playSound(filename: string, volume?: number): void;
  stopSound(soundId: string): void;

  // State
  setState(key: string, value: unknown): void;
  getState(key: string): unknown;

  // Time
  getDeltaTime(): number;
  scheduleAction(callback: () => void, delay: number): void;

  // Logging
  log(message: string): void;
  logError(message: string): void;
}

export interface CreaturePlugin {
  onCreate(api: CreatureAPI): void;
  onUpdate(deltaTime: number): void;
  onDestroy(): void;

  // Mouse events (optional)
  onLeftClick?(): void;
  onRightClick?(): void;
  onDoubleClick?(): void;
  onDragStart?(): void;
  onDragEnd?(): void;

  // State persistence (optional)
  getState?(): unknown;
  setState?(state: unknown): void;
}

// ============================================
// Geometry Types
// ============================================

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds extends Position, Size {}

// ============================================
// Animation Types
// ============================================

export interface AnimationDefinition {
  name: string;
  frames: string[]; // Paths to frame images
  fps: number;
  loop: boolean;
}

export interface SpriteSet {
  name: string; // e.g., "main", "held_object"
  animations: Map<string, AnimationDefinition>;
}

// ============================================
// State Persistence Types
// ============================================

export interface AppState {
  window: {
    x?: number;
    y?: number;
    width: number;
    height: number;
  };
  environment: {
    background: string;
    dayNightEnabled: boolean;
    weather: 'clear' | 'rain' | 'snow';
  };
  audio: {
    masterVolume: number;
    muted: boolean;
  };
  creatures: CreatureInstanceState[];
}

export interface CreatureInstanceState {
  pluginName: string;
  enabled: boolean;
  instanceId: string;
  position: Position;
  state: unknown;
}

// ============================================
// Plugin Config Types
// ============================================

export interface PluginConfig {
  name: string;
  version: string;
  author?: string;
  description?: string;
  defaultState?: Record<string, unknown>;
  settings?: Record<string, PluginSettingDefinition>;
}

export interface PluginSettingDefinition {
  type: 'number' | 'string' | 'boolean' | 'array';
  default: unknown;
  label: string;
  min?: number;
  max?: number;
}

// ============================================
// Weather Types
// ============================================

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog';

export interface WeatherSettings {
  type: WeatherType;
  intensity: number; // 0-1
}

export interface WeatherInfo {
  /** Current weather condition */
  condition: WeatherType;
  /** Temperature in Celsius */
  temperature: number;
  /** Weather intensity 0-1 */
  intensity: number;
  /** Is it currently raining? */
  isRaining: boolean;
  /** Is it currently snowing? */
  isSnowing: boolean;
}

// ============================================
// Day/Night Types
// ============================================

export interface DayNightSettings {
  enabled: boolean;
  transitionDuration: number; // minutes
  nightStart: number; // hour (0-23)
  dayStart: number; // hour (0-23)
}

export interface DayNightInfo {
  /** Is it currently night? */
  isNight: boolean;
  /** Is it currently day? */
  isDay: boolean;
  /** Current darkness level 0-1 (0 = full day, 1 = full night) */
  darkness: number;
  /** Current hour (0-23) */
  hour: number;
}

// ============================================
// Environment Info (combines weather + day/night)
// ============================================

export interface EnvironmentInfo {
  /** Current weather conditions */
  weather: WeatherInfo | null;
  /** Current day/night state */
  dayNight: DayNightInfo;
}
