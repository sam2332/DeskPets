import type { Container } from 'pixi.js';
import type { Position } from '../../shared/types';

/**
 * Interface for creature sprites (both placeholder and animated)
 */
export interface ICreatureSprite {
  readonly container: Container;
  
  position: Position;
  
  playAnimation(name: string, loop: boolean): void;
  isAnimationFinished(): boolean;
  setAnimationSpeed(fps: number): void;
  setFacingLeft(left: boolean): void;
  update(deltaMs: number): void;
  destroy(): void;
}
