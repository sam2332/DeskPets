import { Container, Graphics } from 'pixi.js';

export interface DayNightConfig {
  /** Whether day/night cycle is enabled */
  enabled: boolean;
  /** Hour when night starts (0-23), default 20 (8 PM) */
  nightStart: number;
  /** Hour when day starts (0-23), default 6 (6 AM) */
  dayStart: number;
  /** Duration of dawn/dusk transition in hours, default 1 */
  transitionDuration: number;
  /** Maximum darkness level (0-1), default 0.6 */
  maxDarkness: number;
  /** Night tint color, default dark blue */
  nightTint: number;
}

const DEFAULT_CONFIG: DayNightConfig = {
  enabled: true,
  nightStart: 20,    // 8 PM
  dayStart: 6,       // 6 AM
  transitionDuration: 1,
  maxDarkness: 0.5,  // 50% max darkness
  nightTint: 0x1a1a3a, // Dark blue tint
};

/**
 * DayNightCycle creates a dimming overlay based on real time of day.
 * Renders on the UI layer to dim everything beneath it.
 */
export class DayNightCycle {
  private container: Container;
  private overlay: Graphics;
  private config: DayNightConfig;
  private width: number;
  private height: number;
  private currentDarkness: number = 0;
  private targetDarkness: number = 0;

  constructor(width: number, height: number, config: Partial<DayNightConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.width = width;
    this.height = height;

    this.container = new Container();
    this.container.label = 'DayNightOverlay';

    this.overlay = new Graphics();
    this.container.addChild(this.overlay);

    // Initial draw
    this.updateOverlay();
  }

  /**
   * Get the container to add to the render layer
   */
  getContainer(): Container {
    return this.container;
  }

  /**
   * Enable/disable the day/night cycle
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.container.visible = enabled;
    
    if (!enabled) {
      this.currentDarkness = 0;
      this.targetDarkness = 0;
    }
  }

  /**
   * Update configuration
   */
  setConfig(config: Partial<DayNightConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Update renderer dimensions on resize
   */
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.updateOverlay();
  }

  /**
   * Calculate darkness level based on current hour
   * Returns 0 (full day) to 1 (full night)
   */
  private calculateDarkness(hour: number): number {
    const { nightStart, dayStart, transitionDuration } = this.config;
    
    // Handle the case where night wraps around midnight
    const nightEnd = dayStart;
    const dayEnd = nightStart;
    
    // Full night period (between nightStart + transition and dayStart - transition)
    const nightFullStart = (nightStart + transitionDuration) % 24;
    const nightFullEnd = (dayStart - transitionDuration + 24) % 24;
    
    // Check if we're in full night
    if (this.isHourInRange(hour, nightFullStart, nightFullEnd)) {
      return 1;
    }
    
    // Check if we're in full day
    const dayFullStart = (dayStart + transitionDuration) % 24;
    const dayFullEnd = (nightStart - transitionDuration + 24) % 24;
    if (this.isHourInRange(hour, dayFullStart, dayFullEnd)) {
      return 0;
    }
    
    // Dusk transition (evening, getting darker)
    if (this.isHourInRange(hour, dayEnd - transitionDuration, dayEnd + transitionDuration)) {
      const duskStart = nightStart - transitionDuration;
      let progress = (hour - duskStart) / (transitionDuration * 2);
      if (hour < duskStart) progress = (hour + 24 - duskStart) / (transitionDuration * 2);
      return Math.min(1, Math.max(0, progress));
    }
    
    // Dawn transition (morning, getting lighter)
    if (this.isHourInRange(hour, nightEnd - transitionDuration, nightEnd + transitionDuration)) {
      const dawnStart = dayStart - transitionDuration;
      let progress: number;
      if (hour >= dawnStart) {
        progress = 1 - (hour - dawnStart) / (transitionDuration * 2);
      } else {
        progress = 1 - (hour + 24 - dawnStart) / (transitionDuration * 2);
      }
      return Math.min(1, Math.max(0, progress));
    }
    
    return 0;
  }

  /**
   * Check if hour is in a range (handles midnight wrap)
   */
  private isHourInRange(hour: number, start: number, end: number): boolean {
    if (start <= end) {
      return hour >= start && hour < end;
    } else {
      // Range wraps around midnight
      return hour >= start || hour < end;
    }
  }

  /**
   * Update the overlay graphics
   */
  private updateOverlay(): void {
    this.overlay.clear();
    
    if (this.currentDarkness <= 0) {
      return;
    }

    const alpha = this.currentDarkness * this.config.maxDarkness;
    
    this.overlay.rect(0, 0, this.width, this.height);
    this.overlay.fill({ color: this.config.nightTint, alpha });
  }

  /**
   * Update the day/night cycle each frame
   */
  update(deltaMs: number): void {
    if (!this.config.enabled) {
      return;
    }

    // Get current time with fractional hours for smooth transitions
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    
    // Calculate target darkness
    this.targetDarkness = this.calculateDarkness(hour);
    
    // Smooth transition to target
    const transitionSpeed = 0.001; // How fast to transition (per ms)
    const diff = this.targetDarkness - this.currentDarkness;
    
    if (Math.abs(diff) > 0.001) {
      this.currentDarkness += Math.sign(diff) * Math.min(Math.abs(diff), transitionSpeed * deltaMs);
      this.updateOverlay();
    }
  }

  /**
   * Get current darkness level (0-1)
   */
  getDarkness(): number {
    return this.currentDarkness;
  }

  /**
   * Check if it's currently night
   */
  isNight(): boolean {
    return this.currentDarkness > 0.5;
  }

  /**
   * Force a specific darkness level (for testing)
   */
  setDarkness(darkness: number): void {
    this.currentDarkness = Math.min(1, Math.max(0, darkness));
    this.targetDarkness = this.currentDarkness;
    this.updateOverlay();
  }

  /**
   * Destroy the day/night cycle
   */
  destroy(): void {
    this.overlay.destroy();
    this.container.destroy();
  }
}
