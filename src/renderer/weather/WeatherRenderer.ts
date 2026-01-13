import { Container, Graphics } from 'pixi.js';
import type { WeatherData, WeatherCondition } from './WeatherService';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  graphic: Graphics;
  life: number;
  maxLife: number;
}

/**
 * WeatherRenderer creates visual particle effects for weather conditions.
 * Renders rain, snow, and other weather effects on the WEATHER layer.
 */
export class WeatherRenderer {
  private container: Container;
  private particles: Particle[] = [];
  private condition: WeatherCondition = 'clear';
  private intensity: number = 0;
  private width: number;
  private height: number;
  private enabled: boolean = true;

  // Particle settings per weather type
  private readonly RAIN_COLOR = 0x6699cc;
  private readonly SNOW_COLOR = 0xffffff;
  private readonly MAX_PARTICLES = 200;

  constructor(width: number, height: number) {
    this.container = new Container();
    this.container.label = 'WeatherEffects';
    this.width = width;
    this.height = height;
  }

  /**
   * Get the container to add to the render layer
   */
  getContainer(): Container {
    return this.container;
  }

  /**
   * Update weather conditions based on weather data
   */
  setWeather(weather: WeatherData | null): void {
    if (!weather) {
      this.condition = 'clear';
      this.intensity = 0;
      return;
    }

    this.condition = weather.condition;
    this.intensity = weather.intensity;

    console.log(`[WeatherRenderer] Weather set to: ${this.condition} (intensity: ${this.intensity.toFixed(2)})`);
  }

  /**
   * Enable/disable weather rendering
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.container.visible = enabled;
    
    if (!enabled) {
      this.clearParticles();
    }
  }

  /**
   * Update renderer dimensions on resize
   */
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  /**
   * Update particles each frame
   */
  update(deltaMs: number): void {
    if (!this.enabled || this.condition === 'clear' || this.intensity === 0) {
      // Gradually remove particles when weather clears
      if (this.particles.length > 0) {
        this.updateExistingParticles(deltaMs);
      }
      return;
    }

    // Spawn new particles based on intensity
    this.spawnParticles(deltaMs);
    
    // Update existing particles
    this.updateExistingParticles(deltaMs);
  }

  /**
   * Spawn new particles based on weather type and intensity
   */
  private spawnParticles(deltaMs: number): void {
    // Calculate spawn rate based on intensity
    const baseRate = this.condition === 'rain' || this.condition === 'storm' ? 50 : 20;
    const spawnRate = baseRate * this.intensity;
    const particlesToSpawn = Math.min(
      Math.floor(spawnRate * deltaMs / 1000),
      this.MAX_PARTICLES - this.particles.length
    );

    for (let i = 0; i < particlesToSpawn; i++) {
      this.spawnParticle();
    }
  }

  /**
   * Spawn a single particle
   */
  private spawnParticle(): void {
    const graphic = new Graphics();
    
    switch (this.condition) {
      case 'rain':
      case 'storm':
        this.createRainDrop(graphic);
        break;
      case 'snow':
        this.createSnowflake(graphic);
        break;
      default:
        return; // No particles for clear/cloudy/fog
    }

    const particle: Particle = {
      x: Math.random() * (this.width + 100) - 50, // Start slightly off-screen
      y: -10,
      vx: this.condition === 'storm' ? -50 - Math.random() * 100 : -10 - Math.random() * 20,
      vy: this.getParticleSpeed(),
      graphic,
      life: 0,
      maxLife: 5000 + Math.random() * 3000,
    };

    graphic.position.set(particle.x, particle.y);
    this.container.addChild(graphic);
    this.particles.push(particle);
  }

  /**
   * Create a rain drop graphic
   */
  private createRainDrop(graphic: Graphics): void {
    const length = 8 + Math.random() * 12;
    const alpha = 0.4 + Math.random() * 0.4;
    
    graphic.moveTo(0, 0);
    graphic.lineTo(2, length);
    graphic.stroke({ width: 1.5, color: this.RAIN_COLOR, alpha });
  }

  /**
   * Create a snowflake graphic
   */
  private createSnowflake(graphic: Graphics): void {
    const size = 2 + Math.random() * 4;
    const alpha = 0.6 + Math.random() * 0.4;
    
    graphic.circle(0, 0, size);
    graphic.fill({ color: this.SNOW_COLOR, alpha });
  }

  /**
   * Get particle fall speed based on weather type
   */
  private getParticleSpeed(): number {
    switch (this.condition) {
      case 'rain':
        return 300 + Math.random() * 200;
      case 'storm':
        return 400 + Math.random() * 300;
      case 'snow':
        return 30 + Math.random() * 50;
      default:
        return 100;
    }
  }

  /**
   * Update existing particles
   */
  private updateExistingParticles(deltaMs: number): void {
    const deltaS = deltaMs / 1000;
    const toRemove: number[] = [];

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      
      // Update position
      p.x += p.vx * deltaS;
      p.y += p.vy * deltaS;
      p.life += deltaMs;

      // Add gentle sway for snow
      if (this.condition === 'snow') {
        p.x += Math.sin(p.life / 500) * 0.5;
      }

      p.graphic.position.set(p.x, p.y);

      // Check if particle should be removed
      if (p.y > this.height + 20 || p.x < -50 || p.life > p.maxLife) {
        toRemove.push(i);
      }
    }

    // Remove dead particles (reverse order to maintain indices)
    for (let i = toRemove.length - 1; i >= 0; i--) {
      const idx = toRemove[i];
      const particle = this.particles[idx];
      this.container.removeChild(particle.graphic);
      particle.graphic.destroy();
      this.particles.splice(idx, 1);
    }
  }

  /**
   * Clear all particles
   */
  private clearParticles(): void {
    for (const particle of this.particles) {
      this.container.removeChild(particle.graphic);
      particle.graphic.destroy();
    }
    this.particles = [];
  }

  /**
   * Destroy the weather renderer
   */
  destroy(): void {
    this.clearParticles();
    this.container.destroy();
  }
}
