import { Container, Sprite, Texture, Assets, Graphics } from 'pixi.js';
import type { Position } from '../../shared/types';
import type { PropDefinition, PropBehavior } from './PropDefinition';

/**
 * Manages a single prop instance with its own behavior and animation
 */
export class PropInstance {
  readonly id: string;
  readonly type: string;
  readonly container: Container;
  
  private sprite: Sprite | null = null;
  private graphics: Graphics | null = null;
  private definition: PropDefinition;
  private behavior: PropBehavior;
  private position: Position;
  private lifetime: number;
  private age: number = 0;
  private destroyed: boolean = false;
  
  // Animation state
  private textures: Texture[] = [];
  private currentFrame: number = 0;
  private frameTimer: number = 0;
  private animationPhase: number = 0;
  
  // Behavior state
  private velocity: Position = { x: 0, y: 0 };
  private rotation: number = 0;
  private rotationSpeed: number = 0;
  private scale: number = 1;
  private alpha: number = 1;
  private behaviorState: Record<string, unknown> = {};

  constructor(
    id: string,
    type: string,
    definition: PropDefinition,
    x: number,
    y: number,
    lifetime: number
  ) {
    this.id = id;
    this.type = type;
    this.definition = definition;
    this.behavior = definition.behavior;
    this.position = { x, y };
    this.lifetime = lifetime;
    
    this.container = new Container();
    this.container.x = x;
    this.container.y = y;
    
    this.initVisuals();
    this.initBehavior();
  }

  /**
   * Initialize visuals (sprites or graphics)
   */
  private initVisuals(): void {
    if (this.definition.frames && this.definition.frames.length > 0) {
      // Will load async
      this.loadFrames();
    } else if (this.definition.createGraphics) {
      // Procedural graphics
      this.graphics = this.definition.createGraphics();
      this.container.addChild(this.graphics);
    } else {
      // Default fallback - simple particle
      this.graphics = this.createDefaultGraphics();
      this.container.addChild(this.graphics);
    }
    
    // Apply initial scale and anchor
    if (this.definition.scale) {
      this.scale = this.definition.scale;
      this.container.scale.set(this.scale);
    }
  }

  /**
   * Load animation frames
   */
  private async loadFrames(): Promise<void> {
    if (!this.definition.frames) return;
    
    for (const framePath of this.definition.frames) {
      try {
        const texture = await Assets.load(framePath);
        this.textures.push(texture);
      } catch (error) {
        console.warn(`Failed to load prop frame: ${framePath}`);
      }
    }
    
    if (this.textures.length > 0) {
      this.sprite = new Sprite(this.textures[0]);
      this.sprite.anchor.set(0.5, 0.5);
      this.container.addChild(this.sprite);
      
      // Remove graphics if we loaded sprites successfully
      if (this.graphics) {
        this.container.removeChild(this.graphics);
        this.graphics.destroy();
        this.graphics = null;
      }
    }
  }

  /**
   * Create default graphics for unknown prop types
   */
  private createDefaultGraphics(): Graphics {
    const g = new Graphics();
    g.circle(0, 0, 5);
    g.fill(0xFFFFFF);
    return g;
  }

  /**
   * Initialize behavior state
   */
  private initBehavior(): void {
    // Set initial velocity
    if (this.behavior.initialVelocity) {
      const vel = this.behavior.initialVelocity;
      this.velocity.x = vel.x + (vel.randomX ?? 0) * (Math.random() - 0.5) * 2;
      this.velocity.y = vel.y + (vel.randomY ?? 0) * (Math.random() - 0.5) * 2;
    }
    
    // Set rotation
    if (this.behavior.rotationSpeed) {
      this.rotationSpeed = this.behavior.rotationSpeed.base + 
        (this.behavior.rotationSpeed.random ?? 0) * (Math.random() - 0.5) * 2;
    }
    
    // Run onCreate if defined
    if (this.behavior.onCreate) {
      this.behavior.onCreate(this, this.behaviorState);
    }
  }

  /**
   * Update prop each frame
   */
  update(deltaMs: number): boolean {
    if (this.destroyed) return false;
    
    this.age += deltaMs;
    
    // Check lifetime
    if (this.age >= this.lifetime) {
      return false; // Signal removal
    }
    
    const progress = this.age / this.lifetime; // 0 to 1
    
    // Apply gravity
    if (this.behavior.gravity) {
      this.velocity.y += this.behavior.gravity * (deltaMs / 1000);
    }
    
    // Apply friction/drag
    if (this.behavior.drag) {
      const drag = 1 - this.behavior.drag * (deltaMs / 1000);
      this.velocity.x *= drag;
      this.velocity.y *= drag;
    }
    
    // Update position
    this.position.x += this.velocity.x * (deltaMs / 1000);
    this.position.y += this.velocity.y * (deltaMs / 1000);
    this.container.x = this.position.x;
    this.container.y = this.position.y;
    
    // Update rotation
    if (this.rotationSpeed !== 0) {
      this.rotation += this.rotationSpeed * (deltaMs / 1000);
      this.container.rotation = this.rotation;
    }
    
    // Fade out near end of lifetime
    if (this.behavior.fadeOut) {
      const fadeStart = 1 - this.behavior.fadeOut;
      if (progress > fadeStart) {
        this.alpha = 1 - (progress - fadeStart) / this.behavior.fadeOut;
        this.container.alpha = this.alpha;
      }
    }
    
    // Scale animation
    if (this.behavior.scaleOverTime) {
      const scaleAnim = this.behavior.scaleOverTime;
      this.container.scale.set(
        this.scale * (scaleAnim.start + (scaleAnim.end - scaleAnim.start) * progress)
      );
    }
    
    // Update sprite animation
    if (this.textures.length > 1 && this.sprite) {
      this.frameTimer += deltaMs;
      const frameTime = 1000 / (this.definition.fps ?? 8);
      if (this.frameTimer >= frameTime) {
        this.frameTimer -= frameTime;
        this.currentFrame = (this.currentFrame + 1) % this.textures.length;
        this.sprite.texture = this.textures[this.currentFrame];
      }
    }
    
    // Custom update behavior
    if (this.behavior.onUpdate) {
      this.behavior.onUpdate(this, deltaMs, progress, this.behaviorState);
    }
    
    return true; // Keep alive
  }

  /**
   * Get current position
   */
  getPosition(): Position {
    return { ...this.position };
  }

  /**
   * Set position
   */
  setPosition(x: number, y: number): void {
    this.position.x = x;
    this.position.y = y;
    this.container.x = x;
    this.container.y = y;
  }

  /**
   * Set velocity
   */
  setVelocity(x: number, y: number): void {
    this.velocity.x = x;
    this.velocity.y = y;
  }

  /**
   * Get velocity
   */
  getVelocity(): Position {
    return { ...this.velocity };
  }

  /**
   * Destroy and cleanup
   */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    
    if (this.behavior.onDestroy) {
      this.behavior.onDestroy(this, this.behaviorState);
    }
    
    this.container.destroy({ children: true });
    this.textures = [];
  }
}
