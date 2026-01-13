import type { CreaturePlugin } from '../../shared/types';
import { CreatureInstance } from './CreatureInstance';
import type { GardenRenderer } from '../engine/GardenRenderer';
import type { PropManager } from '../props/PropManager';
import type { WeatherData } from '../weather';
import type { DayNightCycle } from '../environment';

// Import built-in demo creatures
import WorkCheerer from './WorkCheerer/main';
import Bubbles from './Bubbles/main';
import Nightowl from './Nightowl/main';
import Stormy from './Stormy/main';

/**
 * Manages all creature instances in the garden.
 * Handles spawning, updating, and destroying creatures.
 */
export class CreatureManager {
  private renderer: GardenRenderer;
  private propManager: PropManager;
  private weatherGetter: () => WeatherData | null;
  private dayNightGetter: () => DayNightCycle | null;
  private creatures: Map<string, CreatureInstance> = new Map();
  private nextId: number = 1;
  private draggedCreature: CreatureInstance | null = null;
  private dragOffset: { x: number; y: number } = { x: 0, y: 0 };

  // Registry of available creature plugins
  private plugins = new Map<string, new () => CreaturePlugin>([
    ['WorkCheerer', WorkCheerer],
    ['Bubbles', Bubbles],
    ['Nightowl', Nightowl],
    ['Stormy', Stormy],
  ]);

  constructor(
    renderer: GardenRenderer,
    propManager: PropManager,
    weatherGetter: () => WeatherData | null = () => null,
    dayNightGetter: () => DayNightCycle | null = () => null
  ) {
    this.renderer = renderer;
    this.propManager = propManager;
    this.weatherGetter = weatherGetter;
    this.dayNightGetter = dayNightGetter;
  }

  /**
   * Spawn a new creature instance
   */
  spawn(pluginName: string): CreatureInstance | null {
    const PluginClass = this.plugins.get(pluginName);
    if (!PluginClass) {
      console.error(`Unknown creature plugin: ${pluginName}`);
      return null;
    }

    try {
      const id = `creature_${this.nextId++}`;
      const plugin = new PluginClass();
      const instance = new CreatureInstance(
        id,
        pluginName,
        plugin,
        this.renderer,
        this.propManager,
        this.weatherGetter,
        this.dayNightGetter
      );
      
      this.creatures.set(id, instance);
      console.log(`Spawned ${pluginName} as ${id}`);
      
      return instance;
    } catch (error) {
      console.error(`Failed to spawn ${pluginName}:`, error);
      return null;
    }
  }

  /**
   * Remove a creature by ID
   */
  despawn(id: string): void {
    const creature = this.creatures.get(id);
    if (creature) {
      creature.destroy();
      this.creatures.delete(id);
      console.log(`Despawned ${id}`);
    }
  }

  /**
   * Update all creatures
   */
  update(deltaMs: number): void {
    for (const creature of this.creatures.values()) {
      creature.update(deltaMs);
    }
  }

  /**
   * Get creature at screen position (for click handling)
   */
  getCreatureAt(x: number, y: number): CreatureInstance | null {
    // Check in reverse order (top-most first)
    const creatureList = Array.from(this.creatures.values()).reverse();
    
    for (const creature of creatureList) {
      const bounds = creature.getBounds();
      if (
        x >= bounds.x &&
        x <= bounds.x + bounds.width &&
        y >= bounds.y &&
        y <= bounds.y + bounds.height
      ) {
        return creature;
      }
    }
    
    return null;
  }

  /**
   * Handle click at position
   */
  handleClick(x: number, y: number, button: 'left' | 'right'): boolean {
    const creature = this.getCreatureAt(x, y);
    if (creature) {
      if (button === 'left') {
        creature.onLeftClick();
      } else {
        creature.onRightClick();
      }
      return true;
    }
    return false;
  }

  /**
   * Start dragging a creature
   */
  startDrag(x: number, y: number): boolean {
    const creature = this.getCreatureAt(x, y);
    if (creature) {
      this.draggedCreature = creature;
      const pos = creature.getPosition();
      this.dragOffset = { x: x - pos.x, y: y - pos.y };
      creature.onDragStart();
      return true;
    }
    return false;
  }

  /**
   * Update drag position
   */
  updateDrag(x: number, y: number): void {
    if (this.draggedCreature) {
      this.draggedCreature.setDragPosition(
        x - this.dragOffset.x,
        y - this.dragOffset.y
      );
    }
  }

  /**
   * End dragging
   */
  endDrag(): void {
    if (this.draggedCreature) {
      this.draggedCreature.onDragEnd();
      this.draggedCreature = null;
    }
  }

  /**
   * Check if currently dragging
   */
  isDragging(): boolean {
    return this.draggedCreature !== null;
  }

  /**
   * Get list of available plugins
   */
  getAvailablePlugins(): string[] {
    return Array.from(this.plugins.keys());
  }

  /**
   * Get all active creatures
   */
  getCreatures(): CreatureInstance[] {
    return Array.from(this.creatures.values());
  }

  /**
   * Save all creature states
   */
  saveStates(): Array<{ id: string; pluginName: string; state: unknown }> {
    return Array.from(this.creatures.values()).map(c => ({
      id: c.id,
      pluginName: c.pluginName,
      state: c.getState(),
    }));
  }

  /**
   * Destroy all creatures
   */
  destroyAll(): void {
    for (const creature of this.creatures.values()) {
      creature.destroy();
    }
    this.creatures.clear();
  }
}
