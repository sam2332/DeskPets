import type { CreatureAPI, CreaturePlugin } from '../../../shared/types';

/**
 * WorkCheerer - Demo creature that cheers when VS Code is active
 * 
 * Behaviors:
 * - Wanders around the garden randomly
 * - Cheers when it detects VS Code is the active window
 * - Responds to clicks with a cheer animation
 */
export default class WorkCheerer implements CreaturePlugin {
  private api!: CreatureAPI;
  private checkInterval: number = 5000; // Check active window every 5 seconds
  private lastCheck: number = 0;
  private wanderCooldown: number = 0;
  private state = {
    mood: 'neutral' as 'neutral' | 'happy' | 'tired',
    cheerCount: 0,
    lastCheerTime: 0,
  };

  onCreate(api: CreatureAPI): void {
    this.api = api;
    this.api.log('WorkCheerer spawned!');
    
    // Start with idle animation
    this.api.playAnimation('idle', true);
    
    // Position randomly in valid area
    const pos = this.api.randomPosition();
    // Note: Position is set by the creature manager, not here
  }

  onUpdate(deltaTime: number): void {
    this.lastCheck += deltaTime;
    this.wanderCooldown -= deltaTime;

    // Check active window periodically
    if (this.lastCheck >= this.checkInterval) {
      this.lastCheck = 0;
      this.checkActiveWindow();
    }

    // Random wandering behavior when idle
    if (this.wanderCooldown <= 0 && !this.api.isMoving()) {
      if (this.api.isAnimationFinished() || this.api.isMoving() === false) {
        // 1% chance per frame to start wandering
        if (Math.random() < 0.01) {
          this.wander();
        }
      }
    }

    // Return to idle when stopped moving
    if (!this.api.isMoving() && this.api.isAnimationFinished()) {
      this.api.playAnimation('idle', true);
    }
  }

  private async checkActiveWindow(): Promise<void> {
    try {
      const activeWindow = await this.api.getActiveWindowTitle();
      
      // Cheer for productive apps!
      const productiveApps = ['Visual Studio Code', 'Code', 'VSCode'];
      const isProductive = productiveApps.some(app => 
        activeWindow.toLowerCase().includes(app.toLowerCase())
      );

      if (isProductive) {
        // Don't cheer too often
        const now = Date.now();
        if (now - this.state.lastCheerTime > 30000) { // 30 second cooldown
          this.cheer();
        }
      }
    } catch (error) {
      // System API not available, that's fine
    }
  }

  private cheer(): void {
    this.api.log('Cheering for productivity!');
    
    // Stop moving and play cheer animation
    this.api.stop();
    this.api.playAnimation('cheering', false);
    
    // Spawn confetti prop above creature
    const pos = this.api.getPosition();
    this.api.spawnProp('confetti', pos.x, pos.y - 30, 2000);
    
    // Play sound
    this.api.playSound('cheer.mp3', 0.5);
    
    // Update state
    this.state.mood = 'happy';
    this.state.cheerCount++;
    this.state.lastCheerTime = Date.now();
    
    // Cooldown before wandering again
    this.wanderCooldown = 3000;
  }

  private wander(): void {
    const bounds = this.api.getWindowBounds();
    
    // Random position within valid walking area (bottom 50% of window)
    const targetX = Math.random() * bounds.width;
    const targetY = bounds.height * 0.5 + Math.random() * bounds.height * 0.5;
    
    // Move at 30-60 pixels per second
    const speed = 30 + Math.random() * 30;
    
    this.api.moveTo(targetX, targetY, speed);
    this.api.playAnimation('walking', true);
    
    // Don't wander again for a bit
    this.wanderCooldown = 2000 + Math.random() * 3000;
  }

  onLeftClick(): void {
    this.api.log('Clicked! Time to cheer!');
    this.cheer();
  }

  onRightClick(): void {
    // Wave animation on right-click
    this.api.stop();
    this.api.playAnimation('waving', false);
  }

  onDestroy(): void {
    this.api.log('WorkCheerer leaving...');
  }

  getState(): unknown {
    return this.state;
  }

  setState(state: unknown): void {
    if (state && typeof state === 'object') {
      this.state = { ...this.state, ...(state as typeof this.state) };
    }
  }
}
