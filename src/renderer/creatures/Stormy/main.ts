import type { CreatureAPI, CreaturePlugin, WeatherType } from '../../../shared/types';

type AnimationState = 'idle' | 'walking' | 'cheering';

/**
 * Stormy - A creature that reacts to weather conditions
 * 
 * Behaviors:
 * - Happy and energetic in rain/storms, dances and splashes
 * - Playful in snow, makes snowballs
 * - Calm and content in clear weather
 * - Seeks shelter (moves to edges) during heavy precipitation
 */
export default class Stormy implements CreaturePlugin {
  private api!: CreatureAPI;
  private animState: AnimationState = 'idle';
  private lastWeather: WeatherType | null = null;
  private idleTimer: number = 0;
  private effectTimer: number = 0;
  private wanderCooldown: number = 0;
  private excitement: number = 0; // 0-1, increases with weather intensity

  onCreate(api: CreatureAPI): void {
    this.api = api;
    this.api.log('Stormy spawned! *looks at the sky*');
    this.api.playAnimation('idle', true);
    
    // Check initial weather
    const weather = this.api.getWeather();
    if (weather) {
      this.lastWeather = weather.condition;
    }
  }

  onUpdate(deltaTime: number): void {
    this.idleTimer += deltaTime;
    this.effectTimer += deltaTime;
    this.wanderCooldown -= deltaTime;
    
    const weather = this.api.getWeather();
    
    // React to weather changes
    if (weather && weather.condition !== this.lastWeather) {
      this.onWeatherChange(this.lastWeather, weather.condition);
      this.lastWeather = weather.condition;
    }
    
    // Update excitement based on weather intensity
    if (weather) {
      const targetExcitement = weather.intensity;
      this.excitement += (targetExcitement - this.excitement) * 0.001 * deltaTime;
    } else {
      this.excitement *= 0.99; // Slowly calm down
    }
    
    // Behavior based on weather
    if (weather) {
      switch (weather.condition) {
        case 'rain':
        case 'storm':
          this.rainBehavior(deltaTime, weather.intensity);
          break;
        case 'snow':
          this.snowBehavior(deltaTime, weather.intensity);
          break;
        case 'cloudy':
          this.cloudyBehavior(deltaTime);
          break;
        default:
          this.clearBehavior(deltaTime);
      }
    } else {
      this.clearBehavior(deltaTime);
    }
    
    // Handle animation transitions
    if (this.animState === 'cheering' && this.api.isAnimationFinished()) {
      this.setAnimState('idle');
    }
    
    if (this.animState === 'walking' && !this.api.isMoving()) {
      this.setAnimState('idle');
    }
  }

  private onWeatherChange(from: WeatherType | null, to: WeatherType): void {
    this.api.log(`Weather changed from ${from ?? 'unknown'} to ${to}!`);
    
    if (to === 'rain' || to === 'storm') {
      this.api.log('*excited* Rain! Rain!');
      this.celebrate('rain');
    } else if (to === 'snow') {
      this.api.log('*happy* Snow day!');
      this.celebrate('snow');
    } else if (to === 'clear' && (from === 'rain' || from === 'storm')) {
      this.api.log('*looks sad* The rain stopped...');
    }
  }

  private rainBehavior(deltaTime: number, intensity: number): void {
    // Love rain - dance and splash!
    const effectInterval = 2000 - intensity * 1500; // More effects in heavy rain
    
    if (this.effectTimer > effectInterval) {
      this.effectTimer = 0;
      const pos = this.api.getPosition();
      
      // Splash effects
      if (Math.random() < 0.5) {
        this.api.spawnProp('bubble', pos.x + (Math.random() - 0.5) * 30, pos.y - 5, 1500);
      }
    }
    
    // Active wandering in rain
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      const wanderChance = 0.015 + intensity * 0.02; // More active in heavy rain
      if (Math.random() < wanderChance) {
        this.wander(40 + intensity * 30); // Faster in heavy rain
      }
    }
    
    // Occasional happy cheers
    if (intensity > 0.5 && Math.random() < 0.0005 * intensity) {
      this.setAnimState('cheering');
    }
  }

  private snowBehavior(deltaTime: number, intensity: number): void {
    // Playful in snow
    const effectInterval = 3000 - intensity * 1500;
    
    if (this.effectTimer > effectInterval) {
      this.effectTimer = 0;
      const pos = this.api.getPosition();
      
      // Sparkle effects (like playing in snow)
      this.api.spawnProp('sparkle', pos.x + (Math.random() - 0.5) * 30, pos.y - 15, 2000);
    }
    
    // Moderate wandering in snow
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.01) {
        this.wander(25 + intensity * 15); // Slower in heavy snow
      }
    }
  }

  private cloudyBehavior(deltaTime: number): void {
    // Contemplative, looking at the sky
    
    // Rare wandering
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.005) {
        this.wander(30);
      }
    }
  }

  private clearBehavior(deltaTime: number): void {
    // Calm and content, but misses the rain
    
    // Occasional sigh (sweat drop represents longing for rain)
    if (this.effectTimer > 8000) {
      this.effectTimer = 0;
      if (Math.random() < 0.3) {
        const pos = this.api.getPosition();
        this.api.spawnProp('sweat', pos.x + 15, pos.y - 20, 1500);
      }
    }
    
    // Normal wandering
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.008) {
        this.wander(35);
      }
    }
  }

  private setAnimState(newState: AnimationState): void {
    if (this.animState !== newState) {
      this.animState = newState;
      this.api.playAnimation(newState, newState !== 'cheering');
    }
  }

  private wander(speed: number): void {
    const bounds = this.api.getWindowBounds();
    const depthWall = this.api.getDepthWallY();
    
    const targetX = 30 + Math.random() * (bounds.width - 60);
    const targetY = depthWall + Math.random() * (bounds.height - depthWall - 30);
    
    this.api.moveTo(targetX, targetY, speed);
    this.setAnimState('walking');
    this.wanderCooldown = 2000 + Math.random() * 3000;
  }

  private celebrate(type: 'rain' | 'snow'): void {
    this.setAnimState('cheering');
    const pos = this.api.getPosition();
    
    const propType = type === 'rain' ? 'bubble' : 'sparkle';
    
    // Spawn celebration effects
    for (let i = 0; i < 5; i++) {
      this.api.scheduleAction(() => {
        this.api.spawnProp(propType,
          pos.x + (Math.random() - 0.5) * 50,
          pos.y - 10 - Math.random() * 30,
          2000
        );
      }, i * 150);
    }
  }

  onLeftClick(): void {
    const weather = this.api.getWeather();
    
    if (weather?.isRaining) {
      this.api.log('*splashes happily*');
      this.celebrate('rain');
    } else if (weather?.isSnowing) {
      this.api.log('*throws snowball*');
      this.celebrate('snow');
    } else {
      this.api.log('*wishes for rain*');
      this.setAnimState('cheering');
      const pos = this.api.getPosition();
      this.api.spawnProp('sweat', pos.x + 15, pos.y - 20, 2000);
    }
  }

  onRightClick(): void {
    const weather = this.api.getWeather();
    if (weather) {
      this.api.log(`Weather: ${weather.condition}, Temp: ${weather.temperature.toFixed(1)}°C, Intensity: ${(weather.intensity * 100).toFixed(0)}%`);
    } else {
      this.api.log('No weather data available');
    }
  }

  onDestroy(): void {
    this.api.log('Stormy wandered off to find rain...');
  }

  getState(): object {
    return {
      lastWeather: this.lastWeather,
      excitement: this.excitement,
    };
  }

  setState(state: unknown): void {
    if (state && typeof state === 'object') {
      const s = state as any;
      this.lastWeather = s.lastWeather ?? this.lastWeather;
      this.excitement = s.excitement ?? this.excitement;
    }
  }
}
