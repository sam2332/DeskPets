import type { CreatureAPI } from '../../../shared/types';

type AnimationState = 'idle' | 'walking' | 'cheering';

/**
 * Bubbles - A cheerful blue bubble creature
 * Floats around peacefully and blows bubbles when clicked.
 */
export default class Bubbles {
  private api!: CreatureAPI;
  private animState: AnimationState = 'idle';
  private targetX: number = 0;
  private targetY: number = 0;
  private speed: number = 0.3; // Slower, floaty movement
  private idleTimer: number = 0;
  private bubbleTimer: number = 0;

  onCreate(api: CreatureAPI): void {
    this.api = api;
    
    // Start at a random position
    const bounds = api.getBounds();
    const pos = api.getPosition();
    this.targetX = pos.x;
    this.targetY = pos.y;
    
    api.playAnimation('idle', true);
    console.log('[Bubbles] Bubbles spawned! A peaceful bubble friend.');
  }

  onUpdate(deltaTime: number): void {
    this.idleTimer += deltaTime;
    this.bubbleTimer += deltaTime;

    // Occasionally blow a small bubble
    if (this.bubbleTimer > 5000) {
      this.bubbleTimer = 0;
      this.blowBubble();
    }

    if (this.animState === 'idle') {
      // Pick a new destination every 4-8 seconds
      if (this.idleTimer > 4000 + Math.random() * 4000) {
        this.pickNewDestination();
        this.idleTimer = 0;
      }
    } else if (this.animState === 'walking') {
      this.moveTowardsTarget(deltaTime);
    } else if (this.animState === 'cheering') {
      // Return to idle after animation
      if (this.api.isAnimationFinished()) {
        this.setAnimState('idle');
      }
    }
  }

  private setAnimState(newState: AnimationState): void {
    if (this.animState !== newState) {
      this.animState = newState;
      this.api.playAnimation(newState, newState !== 'cheering');
    }
  }

  private pickNewDestination(): void {
    const bounds = this.api.getBounds();
    const depthWall = this.api.getDepthWallY();
    
    // Pick a random spot in the walkable area
    this.targetX = 30 + Math.random() * (bounds.width - 60);
    this.targetY = depthWall + Math.random() * (bounds.height - depthWall - 30);
    
    this.setAnimState('walking');
  }

  private moveTowardsTarget(deltaTime: number): void {
    const pos = this.api.getPosition();
    const dx = this.targetX - pos.x;
    const dy = this.targetY - pos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 5) {
      this.api.stop();
      this.setAnimState('idle');
      return;
    }

    // Add a slight floating wobble
    const wobble = Math.sin(Date.now() / 500) * 0.5;
    
    this.api.moveTo(
      pos.x + (dx / distance) * this.speed * deltaTime * 0.05,
      pos.y + (dy / distance) * this.speed * deltaTime * 0.05 + wobble,
      this.speed
    );
  }

  private blowBubble(): void {
    const pos = this.api.getPosition();
    // Spawn a bubble prop that floats up
    this.api.spawnProp('bubble', pos.x, pos.y - 20, 3000);
    console.log('[Bubbles] *blows a bubble*');
  }

  onLeftClick(): void {
    console.log('[Bubbles] Clicked! Blowing bubbles!');
    this.setAnimState('cheering');
    
    // Blow multiple bubbles
    const pos = this.api.getPosition();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.api.spawnProp('bubble', 
          pos.x + (Math.random() - 0.5) * 30,
          pos.y - 10 - Math.random() * 20,
          2000 + Math.random() * 2000
        );
      }, i * 200);
    }
    
    this.api.playSound('bubble.mp3', 0.4);
  }

  onRightClick(): void {
    console.log('[Bubbles] *happy wiggle*');
    // Do a little wiggle
    this.setAnimState('cheering');
  }

  onDestroy(): void {
    console.log('[Bubbles] Bubbles floated away...');
  }

  getState(): object {
    return {
      targetX: this.targetX,
      targetY: this.targetY,
      animState: this.animState,
    };
  }

  setState(savedState: any): void {
    if (savedState) {
      this.targetX = savedState.targetX ?? this.targetX;
      this.targetY = savedState.targetY ?? this.targetY;
    }
  }
}
