import 'pixi.js/unsafe-eval';
import { Application, Container, Sprite, Assets } from 'pixi.js';
import { RenderLayer, RenderLayerType, LAYER_ORDER } from './RenderLayer';

/**
 * Main rendering engine for the ZenGarden diorama.
 * Manages PixiJS application and rendering layers.
 */
export class GardenRenderer {
  private app: Application;
  private container: HTMLElement;
  private layers: Map<RenderLayerType, RenderLayer> = new Map();
  private initialized = false;
  private backgroundSprite: Sprite | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.app = new Application();
  }

  /**
   * Initialize the PixiJS application and create layers
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    await this.app.init({
      background: 0x87CEEB, // Sky blue fallback
      backgroundAlpha: 1,
      width: this.container.clientWidth || 400,
      height: this.container.clientHeight || 200,
      antialias: false, // Pixel art - keep crisp
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    // Add canvas to DOM
    this.container.appendChild(this.app.canvas);

    // Create rendering layers in order
    this.createLayers();
    
    // Load default background (use relative path for file:// protocol)
    await this.loadBackground('assets/backgrounds/garden.png');

    this.initialized = true;
    console.log('GardenRenderer initialized with layers:', LAYER_ORDER);
  }

  /**
   * Load and display a background image
   */
  async loadBackground(path: string): Promise<void> {
    try {
      const texture = await Assets.load(path);
      
      // Remove old background if exists
      if (this.backgroundSprite) {
        this.backgroundSprite.destroy();
      }
      
      this.backgroundSprite = new Sprite(texture);
      
      // Scale to fit the renderer size
      const bounds = this.getBounds();
      this.backgroundSprite.width = bounds.width;
      this.backgroundSprite.height = bounds.height;
      
      // Add to background layer
      const bgLayer = this.layers.get(RenderLayerType.BACKGROUND);
      if (bgLayer) {
        bgLayer.container.addChildAt(this.backgroundSprite, 0);
      }
      
      console.log(`Background loaded: ${path}`);
    } catch (error) {
      console.warn(`Failed to load background: ${path}`, error);
    }
  }

  /**
   * Create all rendering layers in correct z-order
   */
  private createLayers(): void {
    for (const layerType of LAYER_ORDER) {
      const layer = new RenderLayer(layerType);
      this.layers.set(layerType, layer);
      this.app.stage.addChild(layer.container);
    }
  }

  /**
   * Get a specific layer for adding sprites
   */
  getLayer(type: RenderLayerType): RenderLayer | undefined {
    return this.layers.get(type);
  }

  /**
   * Start the render loop
   */
  start(): void {
    this.app.ticker.add(() => {
      this.update(this.app.ticker.deltaMS);
    });
  }

  /**
   * Main update loop - called every frame
   */
  private update(deltaMs: number): void {
    // Update each layer (for animations, effects, etc.)
    for (const layer of this.layers.values()) {
      layer.update(deltaMs);
    }

    // Depth-sort creatures and props by Y position
    this.depthSort(RenderLayerType.CREATURES);
    this.depthSort(RenderLayerType.PROPS);
  }

  /**
   * Sort children in a layer by Y position for depth effect
   */
  private depthSort(layerType: RenderLayerType): void {
    const layer = this.layers.get(layerType);
    if (!layer) return;

    layer.container.children.sort((a: Container, b: Container) => {
      return (a.y || 0) - (b.y || 0);
    });
  }

  /**
   * Resize the renderer
   */
  resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
  }

  /**
   * Get the depth wall Y position (50% of height)
   * Creatures cannot walk above this line
   */
  getDepthWallY(): number {
    return this.app.renderer.height * 0.5;
  }

  /**
   * Get current window bounds
   */
  getBounds(): { width: number; height: number } {
    return {
      width: this.app.renderer.width,
      height: this.app.renderer.height,
    };
  }

  /**
   * Get the PixiJS application (for advanced usage)
   */
  getApp(): Application {
    return this.app;
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    this.app.destroy(true, { children: true, texture: true });
    this.layers.clear();
    this.initialized = false;
  }
}
