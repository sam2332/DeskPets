import { Container, Sprite, Texture, Assets } from 'pixi.js';
import type { Position, AnimationDefinition } from '../../shared/types';
import type { ICreatureSprite } from '../creatures/ICreatureSprite';

/**
 * Animated sprite that plays frame sequences from PNG files.
 * Handles loading frames from folder structure like:
 *   sprites/main/idle/1.png, 2.png, 3.png
 */
export class AnimatedCreatureSprite implements ICreatureSprite {
  readonly container: Container;
  private sprite: Sprite;
  private animations: Map<string, AnimationDefinition> = new Map();
  private currentAnimation: string = '';
  private currentFrame: number = 0;
  private frameTimer: number = 0;
  private fps: number = 8;
  private isPlaying: boolean = false;
  private loop: boolean = true;
  private facingLeft: boolean = false;
  private textures: Map<string, Texture[]> = new Map();

  constructor() {
    this.container = new Container();
    this.sprite = new Sprite();
    this.container.addChild(this.sprite);
    
    // Center anchor for proper flipping
    this.sprite.anchor.set(0.5, 1); // Bottom-center anchor
  }

  /**
   * Load animation frames from a base path
   * @param basePath Path to sprites folder (e.g., "creatures/WorkCheerer/sprites/main")
   * @param animationName Name of animation (e.g., "idle", "walking")
   * @param frameCount Number of frames (will load 1.png through N.png)
   */
  async loadAnimation(
    basePath: string,
    animationName: string,
    frameCount: number,
    fps: number = 8
  ): Promise<void> {
    const textures: Texture[] = [];
    const framePaths: string[] = [];

    for (let i = 1; i <= frameCount; i++) {
      const framePath = `${basePath}/${animationName}/${i}.png`;
      framePaths.push(framePath);
      
      try {
        const texture = await Assets.load(framePath);
        textures.push(texture);
      } catch (error) {
        console.error(`Failed to load frame: ${framePath}`, error);
      }
    }

    if (textures.length > 0) {
      this.textures.set(animationName, textures);
      this.animations.set(animationName, {
        name: animationName,
        frames: framePaths,
        fps,
        loop: true,
      });
    }
  }

  /**
   * Play an animation by name
   */
  playAnimation(name: string, loop: boolean = true): void {
    if (!this.textures.has(name)) {
      console.warn(`Animation not found: ${name}`);
      return;
    }

    // Don't restart if same animation is playing
    if (this.currentAnimation === name && this.isPlaying) {
      return;
    }

    this.currentAnimation = name;
    this.currentFrame = 0;
    this.frameTimer = 0;
    this.loop = loop;
    this.isPlaying = true;

    const anim = this.animations.get(name);
    if (anim) {
      this.fps = anim.fps;
    }

    this.updateTexture();
  }

  /**
   * Stop the current animation
   */
  stop(): void {
    this.isPlaying = false;
  }

  /**
   * Check if current animation has finished (for non-looping animations)
   */
  isAnimationFinished(): boolean {
    if (this.loop) return false;
    
    const textures = this.textures.get(this.currentAnimation);
    if (!textures) return true;
    
    return this.currentFrame >= textures.length - 1 && !this.isPlaying;
  }

  /**
   * Update animation frame based on delta time
   */
  update(deltaMs: number): void {
    if (!this.isPlaying) return;

    this.frameTimer += deltaMs;
    const frameTime = 1000 / this.fps;

    if (this.frameTimer >= frameTime) {
      this.frameTimer -= frameTime;
      this.advanceFrame();
    }
  }

  private advanceFrame(): void {
    const textures = this.textures.get(this.currentAnimation);
    if (!textures || textures.length === 0) return;

    this.currentFrame++;

    if (this.currentFrame >= textures.length) {
      if (this.loop) {
        this.currentFrame = 0;
      } else {
        this.currentFrame = textures.length - 1;
        this.isPlaying = false;
      }
    }

    this.updateTexture();
  }

  private updateTexture(): void {
    const textures = this.textures.get(this.currentAnimation);
    if (!textures || textures.length === 0) return;

    this.sprite.texture = textures[this.currentFrame];
  }

  /**
   * Set sprite facing direction (auto-flip)
   */
  setFacingLeft(left: boolean): void {
    if (this.facingLeft !== left) {
      this.facingLeft = left;
      this.sprite.scale.x = left ? -Math.abs(this.sprite.scale.x) : Math.abs(this.sprite.scale.x);
    }
  }

  /**
   * Set animation speed
   */
  setAnimationSpeed(fps: number): void {
    this.fps = fps;
  }

  /**
   * Get/set position
   */
  get position(): Position {
    return { x: this.container.x, y: this.container.y };
  }

  set position(pos: Position) {
    this.container.x = pos.x;
    this.container.y = pos.y;
  }

  /**
   * Get current animation name
   */
  getCurrentAnimation(): string {
    return this.currentAnimation;
  }

  /**
   * Check if an animation exists
   */
  hasAnimation(name: string): boolean {
    return this.textures.has(name);
  }

  /**
   * Get available animation names
   */
  getAnimationNames(): string[] {
    return Array.from(this.textures.keys());
  }

  /**
   * Destroy and cleanup resources
   */
  destroy(): void {
    this.container.destroy({ children: true });
    this.textures.clear();
    this.animations.clear();
  }
}
