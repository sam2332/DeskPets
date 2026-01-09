import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { Position } from '../../shared/types';
import type { ICreatureSprite } from './ICreatureSprite';

/**
 * Placeholder sprite for development when real sprites aren't available.
 * Renders a simple colored shape with animation name text.
 */
export class PlaceholderSprite implements ICreatureSprite {
  readonly container: Container;
  private graphics: Graphics;
  private label: Text;
  private currentAnimation: string = 'idle';
  private animationFrame: number = 0;
  private frameTimer: number = 0;
  private fps: number = 8;
  private isPlaying: boolean = true;
  private loop: boolean = true;
  private facingLeft: boolean = false;
  
  // Animation frame counts for placeholder
  private animationFrames: Map<string, number> = new Map([
    ['idle', 4],
    ['walking', 6],
    ['cheering', 8],
    ['waving', 4],
  ]);

  // Colors for different animations
  private animationColors: Map<string, number> = new Map([
    ['idle', 0x4CAF50],      // Green
    ['walking', 0x2196F3],   // Blue
    ['cheering', 0xFFEB3B],  // Yellow
    ['waving', 0xFF9800],    // Orange
  ]);

  constructor() {
    this.container = new Container();
    
    // Create graphics for the placeholder body
    this.graphics = new Graphics();
    this.container.addChild(this.graphics);
    
    // Create label for animation name
    const style = new TextStyle({
      fontFamily: 'Arial',
      fontSize: 10,
      fill: 0xFFFFFF,
      align: 'center',
    });
    this.label = new Text({ text: 'idle', style });
    this.label.anchor.set(0.5, 0);
    this.label.y = -45;
    this.container.addChild(this.label);
    
    this.drawPlaceholder();
  }

  private drawPlaceholder(): void {
    const color = this.animationColors.get(this.currentAnimation) || 0x888888;
    const bounceOffset = Math.sin(this.animationFrame * 0.5) * 3;
    
    this.graphics.clear();
    
    // Body (circle)
    this.graphics.circle(0, -20 + bounceOffset, 15);
    this.graphics.fill({ color });
    this.graphics.stroke({ color: 0x333333, width: 2 });
    
    // Eyes
    const eyeOffsetX = this.facingLeft ? -5 : 5;
    this.graphics.circle(-5, -23 + bounceOffset, 3);
    this.graphics.circle(5, -23 + bounceOffset, 3);
    this.graphics.fill({ color: 0xFFFFFF });
    
    // Pupils (look in facing direction)
    this.graphics.circle(-5 + eyeOffsetX * 0.3, -23 + bounceOffset, 1.5);
    this.graphics.circle(5 + eyeOffsetX * 0.3, -23 + bounceOffset, 1.5);
    this.graphics.fill({ color: 0x000000 });
    
    // Legs (animate when walking)
    if (this.currentAnimation === 'walking') {
      const legOffset = Math.sin(this.animationFrame) * 5;
      this.graphics.moveTo(-5, -5 + bounceOffset);
      this.graphics.lineTo(-5 + legOffset, 0);
      this.graphics.moveTo(5, -5 + bounceOffset);
      this.graphics.lineTo(5 - legOffset, 0);
      this.graphics.stroke({ color: 0x333333, width: 3 });
    } else {
      // Standing legs
      this.graphics.moveTo(-5, -5 + bounceOffset);
      this.graphics.lineTo(-5, 0);
      this.graphics.moveTo(5, -5 + bounceOffset);
      this.graphics.lineTo(5, 0);
      this.graphics.stroke({ color: 0x333333, width: 3 });
    }
    
    // Arms for waving/cheering
    if (this.currentAnimation === 'cheering' || this.currentAnimation === 'waving') {
      const armAngle = Math.sin(this.animationFrame * 2) * 0.5;
      // Left arm
      this.graphics.moveTo(-15, -20 + bounceOffset);
      this.graphics.lineTo(-20, -35 + Math.sin(armAngle) * 10);
      // Right arm
      this.graphics.moveTo(15, -20 + bounceOffset);
      this.graphics.lineTo(20, -35 + Math.cos(armAngle) * 10);
      this.graphics.stroke({ color: 0x333333, width: 3 });
    }
    
    // Frame counter
    this.label.text = `${this.currentAnimation} [${this.animationFrame + 1}]`;
  }

  playAnimation(name: string, loop: boolean = true): void {
    if (this.currentAnimation === name && this.isPlaying) return;
    
    this.currentAnimation = name;
    this.animationFrame = 0;
    this.frameTimer = 0;
    this.loop = loop;
    this.isPlaying = true;
    this.drawPlaceholder();
  }

  stop(): void {
    this.isPlaying = false;
  }

  isAnimationFinished(): boolean {
    if (this.loop) return false;
    const frameCount = this.animationFrames.get(this.currentAnimation) || 4;
    return this.animationFrame >= frameCount - 1 && !this.isPlaying;
  }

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
    const frameCount = this.animationFrames.get(this.currentAnimation) || 4;
    this.animationFrame++;

    if (this.animationFrame >= frameCount) {
      if (this.loop) {
        this.animationFrame = 0;
      } else {
        this.animationFrame = frameCount - 1;
        this.isPlaying = false;
      }
    }

    this.drawPlaceholder();
  }

  setFacingLeft(left: boolean): void {
    if (this.facingLeft !== left) {
      this.facingLeft = left;
      this.container.scale.x = left ? -1 : 1;
    }
  }

  setAnimationSpeed(fps: number): void {
    this.fps = fps;
  }

  get position(): Position {
    return { x: this.container.x, y: this.container.y };
  }

  set position(pos: Position) {
    this.container.x = pos.x;
    this.container.y = pos.y;
  }

  getCurrentAnimation(): string {
    return this.currentAnimation;
  }

  hasAnimation(name: string): boolean {
    return this.animationFrames.has(name);
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
