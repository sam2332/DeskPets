import type { GardenRenderer } from '../engine/GardenRenderer';
import { RenderLayerType } from '../engine/RenderLayer';
import { PropInstance } from './PropInstance';
import { createBuiltInProps, type PropDefinition } from './PropDefinition';

/**
 * Manages all props in the garden - spawning, updating, and cleanup
 */
export class PropManager {
  private renderer: GardenRenderer;
  private props: Map<string, PropInstance> = new Map();
  private definitions: Map<string, PropDefinition>;
  private nextId: number = 1;

  constructor(renderer: GardenRenderer) {
    this.renderer = renderer;
    this.definitions = createBuiltInProps();
    console.log('PropManager initialized with built-in props:', Array.from(this.definitions.keys()));
  }

  /**
   * Register a custom prop definition
   */
  registerProp(definition: PropDefinition): void {
    this.definitions.set(definition.type, definition);
    console.log(`Registered custom prop: ${definition.type}`);
  }

  /**
   * Spawn a prop at the given position
   * @param type Prop type (e.g., 'confetti', 'bubble')
   * @param x X position
   * @param y Y position
   * @param lifetime Duration in milliseconds
   * @param count Number of props to spawn (default 1)
   * @returns Array of prop IDs
   */
  spawn(
    type: string, 
    x: number, 
    y: number, 
    lifetime: number, 
    count: number = 1
  ): string[] {
    const definition = this.definitions.get(type);
    if (!definition) {
      console.warn(`Unknown prop type: ${type}. Available: ${Array.from(this.definitions.keys()).join(', ')}`);
      return [];
    }

    const ids: string[] = [];
    const layer = this.renderer.getLayer(RenderLayerType.PROPS);
    if (!layer) {
      console.error('PROPS layer not found');
      return [];
    }

    for (let i = 0; i < count; i++) {
      const id = `prop_${this.nextId++}`;
      
      // Add some spread for multiple props
      const spreadX = count > 1 ? (Math.random() - 0.5) * 30 : 0;
      const spreadY = count > 1 ? (Math.random() - 0.5) * 20 : 0;
      
      const prop = new PropInstance(
        id,
        type,
        definition,
        x + spreadX,
        y + spreadY,
        lifetime
      );

      this.props.set(id, prop);
      layer.add(prop.container);
      ids.push(id);
    }

    return ids;
  }

  /**
   * Spawn confetti burst (convenience method)
   */
  spawnConfetti(x: number, y: number, count: number = 10): string[] {
    return this.spawn('confetti', x, y, 2000, count);
  }

  /**
   * Spawn bubbles (convenience method)
   */
  spawnBubbles(x: number, y: number, count: number = 5): string[] {
    return this.spawn('bubble', x, y, 3000, count);
  }

  /**
   * Spawn hearts (convenience method)
   */
  spawnHearts(x: number, y: number, count: number = 3): string[] {
    return this.spawn('heart', x, y, 2500, count);
  }

  /**
   * Manually despawn a prop
   */
  despawn(propId: string): boolean {
    const prop = this.props.get(propId);
    if (!prop) return false;

    const layer = this.renderer.getLayer(RenderLayerType.PROPS);
    if (layer) {
      layer.remove(prop.container);
    }

    prop.destroy();
    this.props.delete(propId);
    return true;
  }

  /**
   * Update all props
   */
  update(deltaMs: number): void {
    const toRemove: string[] = [];

    for (const [id, prop] of this.props) {
      const alive = prop.update(deltaMs);
      if (!alive) {
        toRemove.push(id);
      }
    }

    // Remove expired props
    for (const id of toRemove) {
      this.despawn(id);
    }
  }

  /**
   * Get count of active props
   */
  get count(): number {
    return this.props.size;
  }

  /**
   * Clear all props
   */
  clear(): void {
    for (const id of Array.from(this.props.keys())) {
      this.despawn(id);
    }
  }

  /**
   * Destroy manager and all props
   */
  destroy(): void {
    this.clear();
    this.definitions.clear();
  }
}
