/**
 * Shared type definitions for ZenGarden
 * Used by both main process and renderer
 */
export interface CreatureAPI {
    moveTo(x: number, y: number, speed: number): void;
    stop(): void;
    getPosition(): Position;
    isMoving(): boolean;
    playAnimation(name: string, loop: boolean): void;
    isAnimationFinished(): boolean;
    setAnimationSpeed(fps: number): void;
    spawnProp(type: string, x: number, y: number, lifetime: number): string;
    despawn(propId: string): void;
    getWindowBounds(): Size;
    getBounds(): Size;
    getDepthWallY(): number;
    randomPosition(): Position;
    getActiveWindowTitle(): Promise<string>;
    getTimeSinceLastInput(): Promise<number>;
    getTimeOfDay(): number;
    playSound(filename: string, volume?: number): void;
    stopSound(soundId: string): void;
    setState(key: string, value: unknown): void;
    getState(key: string): unknown;
    getDeltaTime(): number;
    scheduleAction(callback: () => void, delay: number): void;
    log(message: string): void;
    logError(message: string): void;
}
export interface CreaturePlugin {
    onCreate(api: CreatureAPI): void;
    onUpdate(deltaTime: number): void;
    onDestroy(): void;
    onLeftClick?(): void;
    onRightClick?(): void;
    onDoubleClick?(): void;
    onDragStart?(): void;
    onDragEnd?(): void;
    getState?(): unknown;
    setState?(state: unknown): void;
}
export interface Position {
    x: number;
    y: number;
}
export interface Size {
    width: number;
    height: number;
}
export interface Bounds extends Position, Size {
}
export interface AnimationDefinition {
    name: string;
    frames: string[];
    fps: number;
    loop: boolean;
}
export interface SpriteSet {
    name: string;
    animations: Map<string, AnimationDefinition>;
}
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
export type WeatherType = 'clear' | 'rain' | 'snow';
export interface WeatherSettings {
    type: WeatherType;
    intensity: number;
}
export interface DayNightSettings {
    enabled: boolean;
    transitionDuration: number;
    nightStart: number;
    dayStart: number;
}
//# sourceMappingURL=types.d.ts.map