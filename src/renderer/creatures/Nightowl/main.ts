import type { CreatureAPI, CreaturePlugin } from '../../../shared/types';

type AnimationState = 'idle' | 'walking' | 'cheering';
type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

/**
 * Nightowl - A creature that reacts to the day/night cycle
 * 
 * Behaviors:
 * - Active and playful at night, spawns stars and sparkles
 * - Sleepy and slow during the day, shows zzz's
 * - Gets excited during dawn/dusk transitions
 */
export default class Nightowl implements CreaturePlugin {
  private api!: CreatureAPI;
  private animState: AnimationState = 'idle';
  private lastTimeOfDay: TimeOfDay = 'day';
  private idleTimer: number = 0;
  private effectTimer: number = 0;
  private wanderCooldown: number = 0;
  private isSleeping: boolean = false;

  onCreate(api: CreatureAPI): void {
    this.api = api;
    this.api.log('Nightowl spawned! *hoots*');
    this.api.playAnimation('idle', true);
    
    // Check initial time of day
    this.lastTimeOfDay = this.getTimeOfDay();
  }

  onUpdate(deltaTime: number): void {
    this.idleTimer += deltaTime;
    this.effectTimer += deltaTime;
    this.wanderCooldown -= deltaTime;
    
    const dayNight = this.api.getDayNight();
    const currentTime = this.getTimeOfDay();
    
    // React to time changes
    if (currentTime !== this.lastTimeOfDay) {
      this.onTimeChange(this.lastTimeOfDay, currentTime);
      this.lastTimeOfDay = currentTime;
    }
    
    // Behavior based on time of day
    if (dayNight.isNight) {
      this.nightBehavior(deltaTime);
    } else if (dayNight.darkness > 0.3) {
      this.twilightBehavior(deltaTime);
    } else {
      this.dayBehavior(deltaTime);
    }
    
    // Handle animation transitions
    if (this.animState === 'cheering' && this.api.isAnimationFinished()) {
      this.setAnimState('idle');
    }
    
    if (this.animState === 'walking' && !this.api.isMoving()) {
      this.setAnimState('idle');
    }
  }

  private getTimeOfDay(): TimeOfDay {
    const hour = this.api.getDayNight().hour;
    if (hour >= 5 && hour < 8) return 'morning';
    if (hour >= 8 && hour < 18) return 'day';
    if (hour >= 18 && hour < 21) return 'evening';
    return 'night';
  }

  private onTimeChange(from: TimeOfDay, to: TimeOfDay): void {
    this.api.log(`Time changed from ${from} to ${to}!`);
    
    if (to === 'night') {
      // Wake up excited!
      this.api.log('*wakes up excited* The night is here!');
      this.isSleeping = false;
      this.celebrate();
    } else if (to === 'morning') {
      // Getting sleepy...
      this.api.log('*yawns* Time to sleep...');
      this.isSleeping = true;
      this.showSleepy();
    } else if (to === 'evening') {
      // Starting to wake up
      this.api.log('*stretches* Evening is coming!');
      this.isSleeping = false;
    }
  }

  private nightBehavior(deltaTime: number): void {
    // Active at night - move around and spawn stars
    
    // Spawn stars/sparkles occasionally
    if (this.effectTimer > 3000) {
      this.effectTimer = 0;
      const pos = this.api.getPosition();
      this.api.spawnProp('star', pos.x + (Math.random() - 0.5) * 40, pos.y - 30, 2500);
    }
    
    // Wander actively
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.02) { // 2% chance per frame
        this.wander(60); // Fast movement at night
      }
    }
  }

  private twilightBehavior(deltaTime: number): void {
    // Transition period - occasional sparkles
    if (this.effectTimer > 5000) {
      this.effectTimer = 0;
      const pos = this.api.getPosition();
      this.api.spawnProp('sparkle', pos.x, pos.y - 20, 2000);
    }
    
    // Moderate wandering
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.01) {
        this.wander(40);
      }
    }
  }

  private dayBehavior(deltaTime: number): void {
    // Sleepy during the day
    
    // Show zzz's while sleeping
    if (this.isSleeping && this.effectTimer > 4000) {
      this.effectTimer = 0;
      const pos = this.api.getPosition();
      this.api.spawnProp('zzz', pos.x + 15, pos.y - 25, 2000);
    }
    
    // Rarely move during day
    if (this.wanderCooldown <= 0 && !this.api.isMoving() && this.animState === 'idle') {
      if (Math.random() < 0.002) { // Very rare
        this.wander(15); // Very slow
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

  private celebrate(): void {
    this.setAnimState('cheering');
    const pos = this.api.getPosition();
    
    // Spawn multiple stars
    for (let i = 0; i < 5; i++) {
      this.api.scheduleAction(() => {
        this.api.spawnProp('star',
          pos.x + (Math.random() - 0.5) * 50,
          pos.y - 20 - Math.random() * 30,
          2000
        );
      }, i * 150);
    }
  }

  private showSleepy(): void {
    this.setAnimState('idle');
    const pos = this.api.getPosition();
    this.api.spawnProp('zzz', pos.x + 15, pos.y - 25, 3000);
  }

  onLeftClick(): void {
    const dayNight = this.api.getDayNight();
    
    if (dayNight.isNight) {
      this.api.log('*happy hoot!*');
      this.celebrate();
    } else {
      this.api.log('*sleepy chirp*');
      // Show being disturbed
      this.isSleeping = false;
      this.setAnimState('cheering');
      this.api.scheduleAction(() => {
        this.isSleeping = true;
        this.setAnimState('idle');
      }, 1500);
    }
  }

  onRightClick(): void {
    const dayNight = this.api.getDayNight();
    this.api.log(`Darkness level: ${(dayNight.darkness * 100).toFixed(0)}%`);
  }

  onDestroy(): void {
    this.api.log('Nightowl flew away...');
  }

  getState(): object {
    return {
      lastTimeOfDay: this.lastTimeOfDay,
      isSleeping: this.isSleeping,
    };
  }

  setState(state: unknown): void {
    if (state && typeof state === 'object') {
      const s = state as any;
      this.lastTimeOfDay = s.lastTimeOfDay ?? this.lastTimeOfDay;
      this.isSleeping = s.isSleeping ?? this.isSleeping;
    }
  }
}
