# ZenGarden - Copilot Instructions

## Project Overview
Desktop companion app featuring programmable pixel-art creatures. Electron main process handles window management and system APIs; Vite-bundled renderer runs PixiJS canvas with creature plugins. Currently in active development (Phase 2-3).

## Architecture

```
src/main/              → Electron main process (window, tray, IPC, system APIs)
  main.ts              → BrowserWindow setup, tray menu, global shortcuts
  preload.ts           → contextBridge exposes `window.zenGarden` API to renderer
  windowState.ts       → Persist/restore window bounds

src/renderer/          → Vite-bundled renderer process
  main.ts              → Entry point: init GardenRenderer, CreatureManager, click handling
  engine/              → PixiJS rendering system
    GardenRenderer.ts  → Application init, layer management, depth sorting
    RenderLayer.ts     → Layer enum (BACKGROUND→ENVIRONMENT→CREATURES→PROPS→WEATHER→UI)
    AnimatedCreatureSprite.ts → Frame-by-frame PNG animation player
  creatures/           → Creature system
    CreatureManager.ts → Spawn/despawn creatures, route click events
    CreatureInstance.ts → Per-creature state, movement, CreatureAPI implementation
    SpriteFactory.ts   → Async sprite loading from assets
    {CreatureName}/main.ts → Individual creature plugins

src/shared/types.ts    → Shared interfaces (CreatureAPI, CreaturePlugin, Position, etc.)
```

## Development Commands
```powershell
npm run dev          # Concurrent: tsc watch (main) + vite dev server (renderer)
npm run dev:main     # TypeScript compile main process only
npm run dev:renderer # Vite dev server on :5173
npm run build        # Production build: main + renderer
npm start            # Run built Electron app
npm run package      # electron-builder Windows installer
```

## Key Patterns

### Creature Plugin Contract
Plugins implement `CreaturePlugin` interface from `src/shared/types.ts`:
```typescript
export default class MyCreature implements CreaturePlugin {
  private api!: CreatureAPI;
  onCreate(api: CreatureAPI): void { this.api = api; this.api.playAnimation('idle', true); }
  onUpdate(deltaTime: number): void { /* called every frame (deltaMs) */ }
  onDestroy(): void { /* cleanup */ }
  onLeftClick?(): void { /* user clicked creature */ }
  getState?(): unknown { /* return serializable state */ }
  setState?(state: unknown): void { /* restore state */ }
}
```

### Adding a New Creature
1. Create folder: `src/renderer/creatures/{CreatureName}/main.ts`
2. Add sprites: `src/renderer/assets/creatures/{CreatureName}/sprites/main/{idle,walking,cheering}/1.png,2.png,...`
3. Copy to public: `src/renderer/public/assets/creatures/{CreatureName}/...` (Vite serves from public/)
4. Register in `CreatureManager.ts`:
   ```typescript
   import MyCreature from './{CreatureName}/main';
   private plugins: Map<string, new () => CreaturePlugin> = new Map([
     ['MyCreature', MyCreature],
   ]);
   ```
5. Spawn in `renderer/main.ts`: `creatureManager.spawn('MyCreature');`

### CreatureAPI Quick Reference
```typescript
// Movement (speed = pixels/sec, respects depth wall at Y=50%)
api.moveTo(x, y, speed); api.stop(); api.getPosition(); api.isMoving();

// Animation (loads from sprites/main/{name}/*.png)
api.playAnimation('idle', loop); api.isAnimationFinished(); api.setAnimationSpeed(fps);

// System (async, via IPC to main process)
await api.getActiveWindowTitle(); await api.getTimeSinceLastInput(); api.getTimeOfDay();

// Utils
api.randomPosition(); api.getWindowBounds(); api.getDepthWallY();
api.scheduleAction(callback, delayMs); api.log(msg); api.logError(msg);
```

### Sprite Asset Conventions
- Location: `src/renderer/public/assets/creatures/{Name}/sprites/main/{animation}/`
- Frame files: numbered PNGs (`1.png`, `2.png`, `3.png`)
- Default FPS: 8 (configurable via `setAnimationSpeed`)
- Anchor: bottom-center (sprites auto-flip horizontally when moving left)

### Rendering Layers (z-order, see `RenderLayer.ts`)
`BACKGROUND → ENVIRONMENT → CREATURES → PROPS → WEATHER → UI`
- Creatures/props auto-sorted by Y position in `GardenRenderer.update()`
- Depth wall at 50% height prevents creatures walking "into" background

### IPC Bridge (`preload.ts` → `window.zenGarden`)
```typescript
window.zenGarden.getActiveWindowTitle()     // Promise<string>
window.zenGarden.getTimeSinceLastInput()    // Promise<number> (seconds)
window.zenGarden.onToggleSettings(callback) // Ctrl+Shift+G listener
```

## Critical Implementation Notes
- **No sandbox:** Plugins run with full renderer privileges (by design)
- **Async sprite loading:** `CreatureInstance` starts with `PlaceholderSprite`, replaces when loaded
- **Click handling:** Canvas click → `CreatureManager.handleClick()` → hit test → creature's `onLeftClick()`
- **State not yet persisted:** `getState()`/`setState()` hooks exist but auto-save not implemented
- **Props/Audio stubs:** `spawnProp()` and `playSound()` log only—not yet functional

## Window Behavior
- Default: 400×200px, frameless, transparent, always-on-top
- Drag anywhere (CSS `-webkit-app-region: drag` on `.drag-region`)
- Tray icon: Show Garden, Settings, Quit
- Hotkey: Ctrl+Shift+G toggles settings (TODO: settings UI)

## Project Status (see TODO.md)
- ✅ Phase 1: Core infrastructure (window, tray, shortcuts)
- ✅ Phase 2: PixiJS rendering, layer system, sprite animation
- 🔄 Phase 3: Plugin system (basic loading works, hot reload TODO)
- ⬜ Phase 4+: System APIs, props, audio, settings UI, persistence
