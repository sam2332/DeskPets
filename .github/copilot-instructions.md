# ZenGarden - Copilot Instructions

## Project Overview
Desktop companion app featuring programmable pixel-art creatures as TypeScript plugins. Electron-based with PixiJS rendering. Creatures are "living programs" with full system access.

## Architecture
```
Main Process (Electron)     →  Window mgmt, system APIs, plugin lifecycle
    ↓ IPC
Renderer Process            →  PixiJS canvas, plugin runtime, React UI
    ↓
Plugin System               →  Hot-reloadable creature plugins in Documents/ZenGarden/creatures/
```

## Tech Stack
- **Framework:** Electron + TypeScript
- **Rendering:** HTML5 Canvas + PixiJS (layered: background → props → creatures → weather → UI)
- **UI:** React (settings panel, creature manager)
- **System APIs:** `active-win` (window detection), `chokidar` (hot reload)

## Key Conventions

### Plugin Structure
Each creature lives in `Documents/ZenGarden/creatures/{CreatureName}/`:
```
CreatureName/
├── main.ts           # Entry point, exports default class
├── config.json       # Optional settings schema
├── sprites/main/{idle,walking,...}/*.png
└── sounds/*.mp3
```

### Creature Plugin Pattern
```typescript
export default class CreatureName {
  onCreate(api: CreatureAPI) { }   // Initialize, load animations
  onUpdate(deltaTime: number) { }  // Called every frame
  onDestroy() { }                  // Cleanup
  onLeftClick?() { }               // User interaction handlers
  getState?(): any { }             // Persistence
  setState?(state: any) { }
}
```

### CreatureAPI Key Methods
- Movement: `moveTo(x, y, speed)`, `stop()`, `getPosition()`
- Animation: `playAnimation(name, loop)`, `isAnimationFinished()`
- Props: `spawnProp(type, x, y, lifetime)`, `despawn(propId)`
- System: `getActiveWindowTitle()`, `getTimeSinceLastInput()`, `getTimeOfDay()`
- Audio: `playSound(filename, volume)`

### Rendering Layers (bottom to top)
1. Background (static/GIF)
2. Environmental props (depth-sorted)
3. Creatures (depth-sorted by Y position)
4. Spawned props
5. Weather effects
6. UI overlay

### Critical Rules
- **No sandboxing:** Plugins have full system access by design
- **Depth wall:** Creatures cannot walk above Y=50% (prevents "walking into" background)
- **Sprite flipping:** Auto-flip sprites when moving left
- **Frame budget:** 60fps target (8ms render, 6ms plugins, 2ms input)
- **Hot reload:** File changes trigger `onDestroy()` → reload → `onCreate()` (preserve state)

### State Persistence
- App state: `Documents/ZenGarden/state.json` (window pos, active creatures, settings)
- Creature state: via `getState()`/`setState()` hooks, auto-saved every 30s
- Config: `Documents/ZenGarden/config.json`

## Development Commands
```powershell
# Install dependencies
npm install

# Development with hot reload
npm run dev

# Build for production
npm run build

# Package Windows installer
npm run package
```

## Window Behavior
- Default size: 400x200px, frameless, always-on-top
- Drag anywhere to reposition
- Settings via system tray or Ctrl+Shift+G

## File Naming
- Creature folders: PascalCase (`WorkCheerer`, `IdleReminder`)
- Sprite animations: lowercase folders (`idle`, `walking`, `cheering`)
- Sprite frames: numbered PNGs (`1.png`, `2.png`, `3.png`)
