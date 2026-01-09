# ZenGarden Implementation Tasks

## Phase 1: Core Infrastructure ✅ In Progress

### 1.1 Project Setup
- [ ] Initialize npm project with TypeScript
- [ ] Install Electron + PixiJS + React dependencies
- [ ] Configure tsconfig.json for Electron (main/renderer)
- [ ] Set up build scripts (dev, build, package)

### 1.2 Window Management
- [ ] Create frameless, always-on-top BrowserWindow (400x200)
- [ ] Implement click-drag to reposition window
- [ ] Persist window position/size to state.json
- [ ] System tray icon with menu (Settings, Quit)
- [ ] Hotkey support (Ctrl+Shift+G for settings)

---

## Phase 2: Rendering System

### 2.1 PixiJS Integration
- [ ] Set up PixiJS Application in renderer
- [ ] Create layer containers (background, props, creatures, weather, UI)
- [ ] Implement depth-sorting by Y position
- [ ] Configure 60fps render loop with deltaTime

### 2.2 Sprite System
- [ ] Load PNG frames from folder structure
- [ ] Implement AnimatedSprite from frame sequences
- [ ] Support sprite flipping (left/right facing)
- [ ] Default 8 FPS animation speed

### 2.3 Background System
- [ ] Load static PNG/JPG backgrounds
- [ ] GIF support for animated backgrounds (gif-frames)
- [ ] Day/night tinting overlay
- [ ] Weather particle effects (rain, snow)

---

## Phase 3: Plugin System

### 3.1 Plugin Loader
- [ ] Scan Documents/ZenGarden/creatures/ for plugins
- [ ] Dynamic import of main.ts files
- [ ] TypeScript compilation for plugins (esbuild)
- [ ] Error handling (don't crash on bad plugins)

### 3.2 Hot Reload
- [ ] File watcher with chokidar
- [ ] Preserve creature state across reloads
- [ ] Call onDestroy() before unload
- [ ] Call onCreate() after reload

### 3.3 Plugin Lifecycle
- [ ] onCreate(api) initialization hook
- [ ] onUpdate(deltaTime) per-frame hook
- [ ] onDestroy() cleanup hook
- [ ] Mouse event hooks (click, drag)

---

## Phase 4: CreatureAPI Implementation

### 4.1 Movement
- [ ] moveTo(x, y, speed) with linear interpolation
- [ ] stop() to cancel movement
- [ ] getPosition() returns {x, y}
- [ ] isMoving() state check
- [ ] Boundary enforcement (window edges, depth wall at Y=50%)

### 4.2 Animation
- [ ] playAnimation(name, loop) switches animation
- [ ] isAnimationFinished() for non-looping anims
- [ ] setAnimationSpeed(fps) override
- [ ] Auto-flip sprites based on movement direction

### 4.3 Props
- [x] spawnProp(type, x, y, lifetime) creates visual prop
- [x] despawn(propId) manual removal
- [x] Auto-expire props after lifetime
- [x] Props support animations
- [x] Built-in prop types: confetti, bubble, heart, sparkle, star, zzz, sweat, exclamation, question, music_note
- [x] PropManager for central prop lifecycle management
- [x] PropBehavior system (gravity, drag, rotation, fade, scale animation, custom callbacks)

---

## Phase 5: System Integration

### 5.1 System APIs (Main Process)
- [ ] getActiveWindowTitle() via active-win
- [ ] getTimeSinceLastInput() via Windows API
- [ ] getTimeOfDay() returns current hour

### 5.2 IPC Bridge
- [ ] Main→Renderer channel for system data
- [ ] Async handlers that don't block render
- [ ] Throttle system queries (max 1/sec)

---

## Phase 6: Audio System

- [ ] Web Audio API integration
- [ ] playSound(filename, volume) from plugin sounds/
- [ ] stopSound(soundId)
- [ ] Global volume control
- [ ] Mute all toggle

---

## Phase 7: User Interaction

### 7.1 Mouse Events
- [ ] Click detection on creature sprites
- [ ] onLeftClick/onRightClick/onDoubleClick routing
- [ ] Drag-to-move creatures (if allowed)
- [ ] Empty space click = drag window

### 7.2 Settings UI (React)
- [ ] Settings panel overlay/window
- [ ] Creature enable/disable toggles
- [ ] Volume slider
- [ ] Background selector
- [ ] Weather/Day-night toggles

### 7.3 Debug Tools
- [ ] Command log viewer
- [ ] Live creature state inspector
- [ ] Performance monitor (FPS, memory)

---

## Phase 8: State Persistence

- [ ] Define state.json schema
- [ ] Auto-save every 30 seconds
- [ ] Load state on app startup
- [ ] Creature getState()/setState() hooks
- [ ] State migration for schema changes

---

## Phase 9: Demo Creatures

- [ ] WorkCheerer - cheers when VS Code active
- [ ] IdleReminder - prompts after 5 min idle
- [ ] WeatherBunny - reacts to weather setting
- [ ] Create placeholder sprite sets
- [ ] Add sound effects

---

## Phase 10: Polish & Release

- [ ] Performance profiling and optimization
- [ ] Memory leak testing
- [ ] Error boundary improvements
- [ ] User documentation
- [ ] Windows installer (electron-builder)
- [ ] GitHub repository setup

---

## Current Focus
> **Phase 1.1 & 2.1**: Setting up project and basic renderer pipeline
