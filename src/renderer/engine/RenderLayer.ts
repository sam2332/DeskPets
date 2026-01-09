import { Container } from 'pixi.js';

/**
 * Rendering layer types in z-order (bottom to top)
 */
export enum RenderLayerType {
  /** Static or animated background image */
  BACKGROUND = 'background',
  /** Environmental props (rocks, plants) - depth sorted */
  ENVIRONMENT = 'environment',
  /** Creature sprites - depth sorted by Y position */
  CREATURES = 'creatures',
  /** Spawned props from creatures - depth sorted */
  PROPS = 'props',
  /** Weather effects (rain, snow particles) */
  WEATHER = 'weather',
  /** UI overlay (settings, tooltips) */
  UI = 'ui',
}

/**
 * Layer rendering order (bottom to top)
 */
export const LAYER_ORDER: RenderLayerType[] = [
  RenderLayerType.BACKGROUND,
  RenderLayerType.ENVIRONMENT,
  RenderLayerType.CREATURES,
  RenderLayerType.PROPS,
  RenderLayerType.WEATHER,
  RenderLayerType.UI,
];

/**
 * A rendering layer that holds sprites at a specific z-depth
 */
export class RenderLayer {
  readonly type: RenderLayerType;
  readonly container: Container;

  constructor(type: RenderLayerType) {
    this.type = type;
    this.container = new Container();
    this.container.label = type; // For debugging
  }

  /**
   * Update the layer (called every frame)
   * Override in subclasses for layer-specific updates
   */
  update(deltaMs: number): void {
    // Base implementation does nothing
    // Weather layer would update particles here
  }

  /**
   * Add a display object to this layer
   */
  add(child: Container): void {
    this.container.addChild(child);
  }

  /**
   * Remove a display object from this layer
   */
  remove(child: Container): void {
    this.container.removeChild(child);
  }

  /**
   * Clear all children from this layer
   */
  clear(): void {
    this.container.removeChildren();
  }

  /**
   * Get number of children in this layer
   */
  get childCount(): number {
    return this.container.children.length;
  }
}
