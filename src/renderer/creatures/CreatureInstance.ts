import type { CreatureAPI, CreaturePlugin, Position, Size, WeatherInfo, DayNightInfo, EnvironmentInfo } from '../../shared/types';
import type { ICreatureSprite } from './ICreatureSprite';
import { createCreatureSprite } from './SpriteFactory';
import { PlaceholderSprite } from './PlaceholderSprite';
import { RenderLayerType } from '../engine/RenderLayer';
import type { GardenRenderer } from '../engine/GardenRenderer';
import type { PropManager } from '../props/PropManager';
import type { WeatherData } from '../weather';
import type { DayNightCycle } from '../environment';

/**
 * Manages a single creature instance, providing the CreatureAPI
 * and handling movement, animation, and lifecycle.
 */
export class CreatureInstance {
  readonly id: string;
  readonly pluginName: string;
  
  private plugin: CreaturePlugin;
  private sprite: ICreatureSprite;
  private renderer: GardenRenderer;
  private propManager: PropManager;
  private weatherGetter: () => WeatherData | null;
  private dayNightGetter: () => DayNightCycle | null;
  private position: Position = { x: 0, y: 0 };
  private targetPosition: Position | null = null;
  private moveSpeed: number = 0;
  private isMovingFlag: boolean = false;
  private isDragging: boolean = false;
  private deltaTime: number = 0;
  private scheduledActions: Array<{ callback: () => void; executeAt: number }> = [];
  private state: Record<string, unknown> = {};
  private destroyed: boolean = false;
  private initialized: boolean = false;

  constructor(
    id: string,
    pluginName: string,
    plugin: CreaturePlugin,
    renderer: GardenRenderer,
    propManager: PropManager,
    weatherGetter: () => WeatherData | null = () => null,
    dayNightGetter: () => DayNightCycle | null = () => null
  ) {
    this.id = id;
    this.pluginName = pluginName;
    this.plugin = plugin;
    this.renderer = renderer;
    this.propManager = propManager;
    this.weatherGetter = weatherGetter;
    this.dayNightGetter = dayNightGetter;
    
    // Start with placeholder sprite (will be replaced when loaded)
    this.sprite = new PlaceholderSprite();
    
    // Add to creatures layer
    const layer = renderer.getLayer(RenderLayerType.CREATURES);
    if (layer) {
      layer.add(this.sprite.container);
    }
    
    // Initialize at random position
    const pos = this.randomPosition();
    this.setPosition(pos.x, pos.y);
    
    // Load real sprites asynchronously
    this.loadSprites();
    
    // Initialize plugin with API
    this.plugin.onCreate(this.createAPI());
    this.initialized = true;
  }

  /**
   * Async sprite loading - replaces placeholder with real sprites
   */
  private async loadSprites(): Promise<void> {
    try {
      const newSprite = await createCreatureSprite(this.pluginName);
      
      if (this.destroyed) {
        newSprite.destroy();
        return;
      }
      
      // Get current state from old sprite
      const currentPos = this.sprite.position;
      
      // Remove old sprite from layer
      const layer = this.renderer.getLayer(RenderLayerType.CREATURES);
      if (layer) {
        layer.remove(this.sprite.container);
      }
      
      // Destroy old sprite
      this.sprite.destroy();
      
      // Use new sprite
      this.sprite = newSprite;
      this.sprite.position = currentPos;
      
      // Add new sprite to layer
      if (layer) {
        layer.add(this.sprite.container);
      }
      
      // Play idle animation
      this.sprite.playAnimation('idle', true);
      
      console.log(`[${this.pluginName}] Sprites loaded successfully`);
    } catch (error) {
      console.warn(`[${this.pluginName}] Failed to load sprites, keeping placeholder:`, error);
    }
  }

  /**
   * Create the CreatureAPI for this instance
   */
  private createAPI(): CreatureAPI {
    return {
      // Movement
      moveTo: (x: number, y: number, speed: number) => this.moveTo(x, y, speed),
      stop: () => this.stop(),
      getPosition: () => ({ ...this.position }),
      isMoving: () => this.isMovingFlag,

      // Animation
      playAnimation: (name: string, loop: boolean) => this.sprite.playAnimation(name, loop),
      isAnimationFinished: () => this.sprite.isAnimationFinished(),
      setAnimationSpeed: (fps: number) => this.sprite.setAnimationSpeed(fps),

      // Props
      spawnProp: (type: string, x: number, y: number, lifetime: number) => {
        // Spawn props using the PropManager
        const ids = this.propManager.spawn(type, x, y, lifetime, this.getPropCount(type));
        console.log(`[${this.pluginName}] spawnProp: ${type} at (${x}, ${y}) for ${lifetime}ms -> ${ids.length} props`);
        return ids[0] ?? `prop_${Date.now()}`; // Return first ID for single prop
      },
      despawn: (propId: string) => {
        this.propManager.despawn(propId);
        console.log(`[${this.pluginName}] despawn: ${propId}`);
      },

      // Perception
      getWindowBounds: () => this.renderer.getBounds(),
      getBounds: () => this.renderer.getBounds(),
      getDepthWallY: () => this.renderer.getDepthWallY(),
      randomPosition: () => this.randomPosition(),

      // System Access
      getActiveWindowTitle: async () => {
        if (window.zenGarden?.getActiveWindowTitle) {
          return window.zenGarden.getActiveWindowTitle();
        }
        return 'Unknown';
      },
      getTimeSinceLastInput: async () => {
        if (window.zenGarden?.getTimeSinceLastInput) {
          return window.zenGarden.getTimeSinceLastInput();
        }
        return 0;
      },
      getTimeOfDay: () => new Date().getHours(),
      
      // Weather
      getWeather: () => {
        const weather = this.weatherGetter();
        if (!weather) return null;
        
        const weatherInfo: WeatherInfo = {
          condition: weather.condition,
          temperature: weather.temperature,
          intensity: weather.intensity,
          isRaining: weather.condition === 'rain' || weather.condition === 'storm',
          isSnowing: weather.condition === 'snow',
        };
        return weatherInfo;
      },
      
      // Environment (combined weather + day/night)
      getEnvironment: () => {
        return {
          weather: this.getWeatherInfo(),
          dayNight: this.getDayNightInfo(),
        };
      },
      getDayNight: () => this.getDayNightInfo(),
      isNight: () => this.getDayNightInfo().isNight,
      isDay: () => this.getDayNightInfo().isDay,

      // Audio
      playSound: (filename: string, volume?: number) => {
        console.log(`[${this.pluginName}] playSound: ${filename} at volume ${volume ?? 1}`);
        // TODO: Implement audio system
      },
      stopSound: (soundId: string) => {
        console.log(`[${this.pluginName}] stopSound: ${soundId}`);
      },

      // State
      setState: (key: string, value: unknown) => {
        this.state[key] = value;
      },
      getState: (key: string) => this.state[key],

      // Time
      getDeltaTime: () => this.deltaTime,
      scheduleAction: (callback: () => void, delay: number) => {
        this.scheduledActions.push({
          callback,
          executeAt: Date.now() + delay,
        });
      },

      // Logging
      log: (message: string) => console.log(`[${this.pluginName}] ${message}`),
      logError: (message: string) => console.error(`[${this.pluginName}] ${message}`),
    };
  }

  /**
   * Get default prop count based on type (particle effects spawn multiple)
   */
  private getPropCount(type: string): number {
    const counts: Record<string, number> = {
      confetti: 12,
      bubble: 5,
      heart: 3,
      sparkle: 8,
      star: 5,
      zzz: 1,
      sweat: 2,
      exclamation: 1,
      question: 1,
      music_note: 3,
    };
    return counts[type] ?? 1;
  }

  /**
   * Get weather info for the API
   */
  private getWeatherInfo(): WeatherInfo | null {
    const weather = this.weatherGetter();
    if (!weather) return null;
    
    return {
      condition: weather.condition,
      temperature: weather.temperature,
      intensity: weather.intensity,
      isRaining: weather.condition === 'rain' || weather.condition === 'storm',
      isSnowing: weather.condition === 'snow',
    };
  }

  /**
   * Get day/night info for the API
   */
  private getDayNightInfo(): DayNightInfo {
    const dayNight = this.dayNightGetter();
    const hour = new Date().getHours();
    
    if (!dayNight) {
      // Default to day if no cycle available
      return {
        isNight: false,
        isDay: true,
        darkness: 0,
        hour,
      };
    }
    
    return {
      isNight: dayNight.isNight(),
      isDay: !dayNight.isNight(),
      darkness: dayNight.getDarkness(),
      hour,
    };
  }

  /**
   * Get a random valid position within the garden
   */
  private randomPosition(): Position {
    const bounds = this.renderer.getBounds();
    const depthWall = this.renderer.getDepthWallY();
    
    return {
      x: Math.random() * bounds.width,
      y: depthWall + Math.random() * (bounds.height - depthWall),
    };
  }

  /**
   * Set creature position
   */
  private setPosition(x: number, y: number): void {
    const bounds = this.renderer.getBounds();
    const depthWall = this.renderer.getDepthWallY();
    
    // Clamp to valid area
    this.position.x = Math.max(20, Math.min(bounds.width - 20, x));
    this.position.y = Math.max(depthWall, Math.min(bounds.height - 10, y));
    
    this.sprite.position = this.position;
  }

  /**
   * Start moving to a target position
   */
  private moveTo(x: number, y: number, speed: number): void {
    this.targetPosition = { x, y };
    this.moveSpeed = speed;
    this.isMovingFlag = true;
  }

  /**
   * Stop moving
   */
  private stop(): void {
    this.targetPosition = null;
    this.isMovingFlag = false;
  }

  /**
   * Update creature each frame
   */
  update(deltaMs: number): void {
    if (this.destroyed) return;
    
    this.deltaTime = deltaMs;
    
    // Skip movement updates while being dragged
    if (this.isDragging) {
      // Still update sprite animation
      this.sprite.update(deltaMs);
      return;
    }

    // Process movement
    if (this.targetPosition && this.isMovingFlag) {
      const dx = this.targetPosition.x - this.position.x;
      const dy = this.targetPosition.y - this.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 2) {
        // Arrived at destination
        this.setPosition(this.targetPosition.x, this.targetPosition.y);
        this.stop();
      } else {
        // Move towards target
        const moveDistance = (this.moveSpeed * deltaMs) / 1000;
        const ratio = Math.min(moveDistance / distance, 1);
        
        this.setPosition(
          this.position.x + dx * ratio,
          this.position.y + dy * ratio
        );
        
        // Face direction of movement
        this.sprite.setFacingLeft(dx < 0);
      }
    }
    
    // Process scheduled actions
    const now = Date.now();
    this.scheduledActions = this.scheduledActions.filter(action => {
      if (action.executeAt <= now) {
        try {
          action.callback();
        } catch (error) {
          console.error(`[${this.pluginName}] Scheduled action error:`, error);
        }
        return false;
      }
      return true;
    });
    
    // Update sprite animation
    this.sprite.update(deltaMs);
    
    // Call plugin update
    try {
      this.plugin.onUpdate(deltaMs);
    } catch (error) {
      console.error(`[${this.pluginName}] onUpdate error:`, error);
    }
  }

  /**
   * Handle left click on creature
   */
  onLeftClick(): void {
    if (this.plugin.onLeftClick) {
      try {
        this.plugin.onLeftClick();
      } catch (error) {
        console.error(`[${this.pluginName}] onLeftClick error:`, error);
      }
    }
  }

  /**
   * Handle right click on creature
   */
  onRightClick(): void {
    if (this.plugin.onRightClick) {
      try {
        this.plugin.onRightClick();
      } catch (error) {
        console.error(`[${this.pluginName}] onRightClick error:`, error);
      }
    }
  }

  /**
   * Called when drag starts
   */
  onDragStart(): void {
    this.isDragging = true;
    this.stop(); // Stop any current movement
  }

  /**
   * Set position during drag (bypasses clamping for smoother feel)
   */
  setDragPosition(x: number, y: number): void {
    if (!this.isDragging) return;
    
    const bounds = this.renderer.getBounds();
    const depthWall = this.renderer.getDepthWallY();
    
    // Clamp to valid area
    this.position.x = Math.max(20, Math.min(bounds.width - 20, x));
    this.position.y = Math.max(depthWall, Math.min(bounds.height - 10, y));
    
    this.sprite.position = this.position;
  }

  /**
   * Called when drag ends
   */
  onDragEnd(): void {
    this.isDragging = false;
  }

  /**
   * Get current position (public for drag offset calculation)
   */
  getPosition(): { x: number; y: number } {
    return { ...this.position };
  }

  /**
   * Get creature's current bounds for hit testing
   */
  getBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.position.x - 20,
      y: this.position.y - 40,
      width: 40,
      height: 40,
    };
  }

  /**
   * Save creature state
   */
  getState(): unknown {
    if (this.plugin.getState) {
      return this.plugin.getState();
    }
    return this.state;
  }

  /**
   * Restore creature state
   */
  setState(state: unknown): void {
    if (this.plugin.setState) {
      this.plugin.setState(state);
    }
  }

  /**
   * Destroy creature and cleanup
   */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    
    try {
      this.plugin.onDestroy();
    } catch (error) {
      console.error(`[${this.pluginName}] onDestroy error:`, error);
    }
    
    const layer = this.renderer.getLayer(RenderLayerType.CREATURES);
    if (layer) {
      layer.remove(this.sprite.container);
    }
    
    this.sprite.destroy();
    this.scheduledActions = [];
  }
}
