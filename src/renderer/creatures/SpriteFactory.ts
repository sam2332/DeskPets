import { AnimatedCreatureSprite } from '../engine/AnimatedCreatureSprite';
import { PlaceholderSprite } from './PlaceholderSprite';
import type { ICreatureSprite } from './ICreatureSprite';

// Define available animations for each creature
const CREATURE_ANIMATIONS: Record<string, { animations: string[]; frames: number }> = {
  Bubbles: { animations: ['idle', 'walking', 'cheering'], frames: 4 },
  Sunny: { animations: ['idle', 'walking', 'cheering'], frames: 4 },
  Mossy: { animations: ['idle', 'walking', 'cheering'], frames: 4 },
  WorkCheerer: { animations: ['idle', 'walking', 'cheering'], frames: 4 },
};

/**
 * Factory to create creature sprites.
 * Attempts to load real sprite assets, falls back to placeholder if not found.
 */
export async function createCreatureSprite(
  creatureName: string
): Promise<ICreatureSprite> {
  const config = CREATURE_ANIMATIONS[creatureName];
  
  if (!config) {
    console.log(`[SpriteFactory] No sprite config for ${creatureName}, using placeholder`);
    return new PlaceholderSprite();
  }

  const sprite = new AnimatedCreatureSprite();
  // Use relative path (no leading slash) for file:// protocol compatibility
  const basePath = `assets/creatures/${creatureName}/sprites/main`;
  
  let loadedAny = false;
  
  for (const animName of config.animations) {
    try {
      await sprite.loadAnimation(basePath, animName, config.frames, 8);
      loadedAny = true;
    } catch (error) {
      console.warn(`[SpriteFactory] Failed to load ${animName} for ${creatureName}`);
    }
  }

  if (loadedAny) {
    console.log(`[SpriteFactory] Loaded sprites for ${creatureName}`);
    return sprite;
  } else {
    console.log(`[SpriteFactory] No sprites found for ${creatureName}, using placeholder`);
    sprite.destroy();
    return new PlaceholderSprite();
  }
}
