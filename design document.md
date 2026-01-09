# Zen Garden Living Programs - Comprehensive Design Document

**Version:** 1.0

**Date:** January 9, 2026

**Status:** Design Phase

**Project Codename:** ZenGarden

---

## Executive Summary

**Project Purpose:** A desktop companion application featuring programmable pixel-art creatures that live in a small, draggable window. Creatures are "living programs" written in TypeScript/Python that can walk, animate, spawn props, and respond to system events like active applications and user input.

**Key Innovation:** Plugin-based creature system where each creature is a self-contained program with full system access, enabling creative automations and interactions beyond typical desktop pets.

**Target Platform:** Windows (primary), Electron-based for cross-platform potential

**Primary Language:** TypeScript

**Expected Users:** Developers, productivity enthusiasts, desktop customization fans

---

## Table of Contents

1. [Project Overview](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#1-project-overview)
2. [Architecture Overview](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#2-architecture-overview)
3. [Functional Requirements](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#3-functional-requirements)
4. [Technical Specifications](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#4-technical-specifications)
5. [Creature Plugin System](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#5-creature-plugin-system)
6. [API Reference](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#6-api-reference)
7. [User Interface Design](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#7-user-interface-design)
8. [Data Models](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#8-data-models)
9. [Implementation Plan](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#9-implementation-plan)
10. [Risk Assessment](https://claude.ai/chat/166ee07f-72e3-486d-8abc-6308a93366c0#10-risk-assessment)

---

## 1. Project Overview

### 1.1 Problem Statement

Users need ambient, calming desktop companions that can also serve functional purposes (productivity reminders, system monitoring, entertainment). Existing solutions are either purely decorative or overly complex productivity tools.

### 1.2 Proposed Solution

A minimalist pixel-art "zen garden" window (400x200px) where programmable creatures exist as TypeScript/Python plugins. Each creature can:

* Walk around the 2D diorama space
* Play sprite-based animations
* Spawn temporary visual props
* React to system events (active window, idle time, time of day)
* Execute arbitrary code with system access

### 1.3 Success Metrics

* **MVP Success:** 3+ demo creatures functioning smoothly
* **Plugin System Success:** External developers can create creatures in <1 hour
* **Performance Target:** 60fps with 10 creatures active
* **User Adoption:** Window remains open during work sessions (>2hr average)

---

## 2. Architecture Overview

### 2.1 System Components

```
┌─────────────────────────────────────────────┐
│          Electron Main Process              │
│  - Window Management                        │
│  - System API Access (active window, idle)  │
│  - File System Operations                   │
│  - Plugin Lifecycle Management              │
└──────────────┬──────────────────────────────┘
               │ IPC
┌──────────────┴──────────────────────────────┐
│        Electron Renderer Process            │
│  ┌────────────────────────────────────────┐ │
│  │   Rendering Engine (Canvas/PixiJS)     │ │
│  │   - Sprite rendering                   │ │
│  │   - Animation system                   │ │
│  │   - Physics/collision (simple)         │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │   Plugin Runtime (VM2 or Worker)       │ │
│  │   - Creature instance execution        │ │
│  │   - API exposure                       │ │
│  │   - Hot reload support                 │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │   UI Layer (React/Vue/Vanilla)         │ │
│  │   - Settings panel                     │ │
│  │   - Creature manager                   │ │
│  │   - Command log                        │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│         File System Structure               │
│                                             │
│  Documents/ZenGarden/                       │
│    ├── creatures/                           │
│    │   ├── WorkCheerer/                     │
│    │   │   ├── main.ts                      │
│    │   │   ├── config.json                  │
│    │   │   └── sprites/                     │
│    │   │       └── main/                    │
│    │   │           ├── idle/                │
│    │   │           └── walking/             │
│    │   └── PandaLifter/                     │
│    ├── state.json                           │
│    ├── config.json                          │
│    └── logs/                                │
└─────────────────────────────────────────────┘
```

### 2.2 Technology Stack

**Core Application:**

* **Framework:** Electron (familiar, good Windows support, system access)
* **Language:** TypeScript
* **Rendering:** HTML5 Canvas + PixiJS (sprite rendering library)
* **UI Framework:** React (settings panel, creature manager)
* **State Management:** Zustand or simple React Context

**Plugin Runtime:**

* **TypeScript Plugins:** Direct execution via dynamic import with hot reload
* **Python Plugins:** Python shell execution via child_process (future phase)
* **Sandboxing:** None (plugins have full system access by design)

**Supporting Libraries:**

* `active-win` - Get active window title (Windows)
* `@electron/remote` - Main/renderer IPC simplification
* `chokidar` - File watching for hot reload
* `gif-frames` - GIF parsing for animated backgrounds

---

## 3. Functional Requirements

### FR-001: Window Management

**Priority:** Critical

**Description:** Application runs as a frameless, always-on-top window with drag capability

**Acceptance Criteria:**

* [ ] Window is 400x200px by default
* [ ] No title bar or standard window chrome
* [ ] Always-on-top behavior
* [ ] Click-and-drag anywhere to reposition
* [ ] Position/size persists across sessions
* [ ] Window can be resized freely (no size limits)

**Dependencies:** None

---

### FR-002: Diorama Environment

**Priority:** Critical

**Description:** 2D diorama space with fake 3D depth

**Acceptance Criteria:**

* [ ] Background layer supports static images, GIFs, PNGs
* [ ] Background can be animated (GIF support)
* [ ] Midground layer for environmental props (rocks, plants)
* [ ] Props can be interacted with by creatures (lift, move)
* [ ] "Depth wall" at Y=50% prevents creatures from walking "into" background
* [ ] Day/night cycle changes background tint/lighting
* [ ] Weather effects (rain, snow) overlay on top layer

**Dependencies:** FR-001

---

### FR-003: Creature Plugin System

**Priority:** Critical

**Description:** Hot-reloadable plugin system for creature behaviors

**Acceptance Criteria:**

* [ ] Plugins stored in `Documents/ZenGarden/creatures/`
* [ ] Each creature in subfolder: `CreatureName/main.ts`
* [ ] Hot reload on file change (no app restart)
* [ ] Plugin errors logged, don't crash app
* [ ] Multiple instances of same creature type supported
* [ ] Creatures persist state across reloads

**Dependencies:** None

---

### FR-004: Creature Movement

**Priority:** High

**Description:** Simple 2D movement within diorama boundaries

**Acceptance Criteria:**

* [ ] `moveTo(x, y, speed)` moves creature linearly
* [ ] Speed in pixels/second
* [ ] Creatures automatically flip sprites when moving left
* [ ] Creatures stop at window edges (no wrapping)
* [ ] Creatures respect depth wall (Y < 50% of window height)
* [ ] Movement cancellable via `stop()` command

**Dependencies:** FR-001, FR-003

---

### FR-005: Sprite Animation System

**Priority:** Critical

**Description:** Frame-based sprite animation from PNG sequences

**Acceptance Criteria:**

* [ ] Animations defined in folder structure: `sprites/main/idle/1.png, 2.png, 3.png`
* [ ] `playAnimation(name, loop)` switches animation
* [ ] Supports multiple sprite sets per creature (main, additional_object)
* [ ] Default frame rate: 8 FPS (configurable per animation)
* [ ] Smooth animation blending between states
* [ ] Animation events not needed for MVP

**Dependencies:** FR-003

---

### FR-006: Props System

**Priority:** Medium

**Description:** Creatures spawn temporary visual props

**Acceptance Criteria:**

* [ ] `spawnProp(type, x, y, lifetime)` creates prop
* [ ] Props are visual only (no collision)
* [ ] Props auto-expire after lifetime (milliseconds)
* [ ] Props can be manually removed via `despawn(propId)`
* [ ] Props use same sprite system as creatures
* [ ] Props can play animations (idle, interact, destroy)

**Dependencies:** FR-005

---

### FR-007: System Integration API

**Priority:** High

**Description:** Creatures access system information

**Acceptance Criteria:**

* [ ] `getActiveWindowTitle()` returns focused app name
* [ ] `getTimeSinceLastInput()` returns seconds since keyboard/mouse
* [ ] `getTimeOfDay()` returns hour (0-23) for day/night logic
* [ ] `getWindowBounds()` returns current window size/position
* [ ] API calls don't block rendering thread

**Dependencies:** FR-003

---

### FR-008: User Interaction

**Priority:** High

**Description:** Mouse interactions with creatures

**Acceptance Criteria:**

* [ ] Left-click triggers `onLeftClick()` handler in creature
* [ ] Right-click triggers `onRightClick()` handler
* [ ] Double-click triggers `onDoubleClick()` handler
* [ ] Click-and-drag can move creatures (if creature allows)
* [ ] Hover shows creature name tooltip (optional)

**Dependencies:** FR-001, FR-003

---

### FR-009: Settings & Configuration

**Priority:** Medium

**Description:** User-facing settings panel

**Acceptance Criteria:**

* [ ] Settings accessible via system tray icon or hotkey
* [ ] Settings UI overlays garden or opens separate window
* [ ] Can load/unload creature plugins
* [ ] Volume controls for creature sounds
* [ ] Mute all toggle
* [ ] Real-time creature parameter editing (JSON config)
* [ ] Command log viewer for debugging

**Dependencies:** FR-003

---

### FR-010: State Persistence

**Priority:** High

**Description:** Garden state saves between sessions

**Acceptance Criteria:**

* [ ] Window position/size saved to `state.json`
* [ ] Active creatures list saved
* [ ] Creature-specific state saved (via creature API)
* [ ] Background/environment settings saved
* [ ] Auto-save every 30 seconds
* [ ] Load state on app startup

**Dependencies:** All previous FRs

---

## 4. Technical Specifications

### 4.1 Rendering System

**Technology:** HTML5 Canvas with PixiJS

**Rationale:**

* PixiJS provides excellent 2D sprite performance
* Handles sprite sheets, animations, and layers efficiently
* WebGL acceleration when available
* Familiar to web developers

**Rendering Pipeline:**

1. Background layer (static or animated)
2. Environmental props layer (depth-sorted)
3. Creatures layer (depth-sorted by Y position)
4. Props layer (depth-sorted)
5. Weather effects layer
6. UI overlay layer

**Frame Budget:** 60 FPS (16.67ms per frame)

* Rendering: 8ms
* Plugin execution: 6ms
* Input handling: 2ms

---

### 4.2 Plugin Execution Model

**Hot Reload Mechanism:**

```typescript
// Watcher implementation
chokidar.watch('Documents/ZenGarden/creatures/**/*.ts')
  .on('change', async (path) => {
    const creatureName = extractCreatureName(path);
    await unloadCreature(creatureName);
    await loadCreature(creatureName);
  });
```

**Plugin Lifecycle:**

1. **Load:** Dynamic import of `main.ts`
2. **Initialize:** Call `onCreate()` with API context
3. **Update Loop:** Call `onUpdate(deltaTime)` each frame
4. **Unload:** Call `onDestroy()`, cleanup resources

**Error Handling:**

* Plugin errors caught and logged
* Creature pauses on error, doesn't crash app
* Error visible in command log

---

### 4.3 Physics & Collision

**Approach:** Simple AABB collision for boundaries only

**Implementation:**

```typescript
interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

function keepInBounds(creature: Creature, bounds: Bounds) {
  creature.x = Math.max(0, Math.min(bounds.width, creature.x));
  creature.y = Math.max(bounds.height * 0.5, Math.min(bounds.height, creature.y));
}
```

**No inter-creature collision** (per requirements)

---

### 4.4 Day/Night & Weather System

**Day/Night Cycle:**

```typescript
interface DayNightSettings {
  enabled: boolean;
  transitionDuration: number; // minutes
  nightStart: number; // hour (0-23)
  dayStart: number; // hour (0-23)
}

function getDayNightTint(hour: number): number {
  // Returns 0xFFFFFF (day) to 0x333366 (night)
}
```

**Weather System:**

```typescript
interface Weather {
  type: 'clear' | 'rain' | 'snow';
  intensity: number; // 0-1
}

// Particle systems for rain/snow
class WeatherEffect {
  particles: Particle[];
  update(deltaTime: number);
  render(context: CanvasRenderingContext2D);
}
```

---

### 4.5 Audio System

**Implementation:**

* Web Audio API for sounds
* Creature sounds loaded from `sounds/` folder in plugin
* Global volume control + per-creature volume
* Mute toggle

```typescript
interface AudioAPI {
  playSound(filename: string, volume?: number): void;
  stopSound(soundId: string): void;
  setVolume(volume: number): void; // 0-1
}
```

---

## 5. Creature Plugin System

### 5.1 Plugin Structure

```
creatures/
└── WorkCheerer/
    ├── main.ts              # Required: Entry point
    ├── config.json          # Optional: Default configuration
    ├── sprites/
    │   └── main/
    │       ├── idle/
    │       │   ├── 1.png
    │       │   ├── 2.png
    │       │   └── 3.png
    │       ├── walking/
    │       │   ├── 1.png
    │       │   ├── 2.png
    │       │   └── 3.png
    │       └── cheering/
    │           ├── 1.png
    │           ├── 2.png
    │           └── 3.png
    └── sounds/
        └── cheer.mp3
```

### 5.2 Plugin Template

```typescript
// main.ts
import { CreatureAPI, CreatureState } from 'zengarden-types';

export default class WorkCheerer {
  private api: CreatureAPI;
  private state: CreatureState;
  private checkInterval: number = 5000; // ms
  private lastCheck: number = 0;

  // Called when creature is first created
  onCreate(api: CreatureAPI) {
    this.api = api;
    this.state = {
      mood: 'neutral',
      lastCheerTime: Date.now()
    };
  
    // Load initial animation
    this.api.playAnimation('idle', true);
  }

  // Called every frame
  onUpdate(deltaTime: number) {
    this.lastCheck += deltaTime;
  
    // Check active window every 5 seconds
    if (this.lastCheck >= this.checkInterval) {
      this.lastCheck = 0;
      this.checkActiveWindow();
    }

    // Idle wander behavior
    if (this.api.isAnimationFinished() && Math.random() < 0.01) {
      this.wander();
    }
  }

  private async checkActiveWindow() {
    const activeWindow = await this.api.getActiveWindowTitle();
  
    if (activeWindow.includes('Visual Studio Code')) {
      this.cheer();
    }
  }

  private cheer() {
    // Play cheer animation
    this.api.playAnimation('cheering', false);
  
    // Play sound
    this.api.playSound('cheer.mp3', 0.5);
  
    // Spawn celebration prop (confetti)
    this.api.spawnProp('confetti', this.api.getPosition().x, this.api.getPosition().y - 20, 2000);
  
    this.state.lastCheerTime = Date.now();
  }

  private wander() {
    const bounds = this.api.getWindowBounds();
    const randomX = Math.random() * bounds.width;
    const randomY = bounds.height * 0.5 + Math.random() * bounds.height * 0.5;
  
    this.api.moveTo(randomX, randomY, 50); // 50 px/sec
    this.api.playAnimation('walking', true);
  }

  // Called when clicked
  onLeftClick() {
    this.cheer();
  }

  // Called when creature is removed
  onDestroy() {
    // Cleanup if needed
  }

  // Save state between sessions
  getState() {
    return this.state;
  }

  // Restore state on load
  setState(state: CreatureState) {
    this.state = state;
  }
}
```

### 5.3 Configuration Schema

```json
// config.json
{
  "name": "Work Cheerer",
  "version": "1.0.0",
  "author": "Lady Meadows",
  "description": "Cheers when you open VS Code",
  "defaultState": {
    "mood": "neutral",
    "energy": 100
  },
  "settings": {
    "checkInterval": {
      "type": "number",
      "default": 5000,
      "label": "Check interval (ms)",
      "min": 1000,
      "max": 60000
    },
    "targetApps": {
      "type": "array",
      "default": ["Visual Studio Code"],
      "label": "Apps to cheer for"
    }
  }
}
```

---

## 6. API Reference

### 6.1 CreatureAPI Interface

```typescript
interface CreatureAPI {
  // Movement
  moveTo(x: number, y: number, speed: number): void;
  stop(): void;
  getPosition(): { x: number; y: number };
  isMoving(): boolean;

  // Animation
  playAnimation(name: string, loop: boolean): void;
  isAnimationFinished(): boolean;
  setAnimationSpeed(fps: number): void;

  // Props
  spawnProp(type: string, x: number, y: number, lifetime: number): string;
  despawn(propId: string): void;

  // Perception
  getWindowBounds(): { width: number; height: number };
  randomPosition(): { x: number; y: number };
  
  // System Access
  getActiveWindowTitle(): Promise<string>;
  getTimeSinceLastInput(): Promise<number>; // seconds
  getTimeOfDay(): number; // hour (0-23)
  
  // Audio
  playSound(filename: string, volume?: number): void;
  stopSound(soundId: string): void;

  // State
  setState(key: string, value: any): void;
  getState(key: string): any;
  
  // Time
  getDeltaTime(): number; // milliseconds since last frame
  scheduleAction(callback: () => void, delay: number): void;
  
  // Logging
  log(message: string): void;
  logError(message: string): void;
}
```

### 6.2 Creature Lifecycle Hooks

```typescript
interface CreaturePlugin {
  onCreate(api: CreatureAPI): void;
  onUpdate(deltaTime: number): void;
  onDestroy(): void;
  
  // Mouse events
  onLeftClick?(): void;
  onRightClick?(): void;
  onDoubleClick?(): void;
  onDragStart?(): void;
  onDragEnd?(): void;
  
  // State persistence
  getState?(): any;
  setState?(state: any): void;
}
```

---

## 7. User Interface Design

### 7.1 Main Window (Garden View)

```
┌─────────────────────────────────────────┐
│                                         │ 400px wide
│         [Background Image/GIF]          │
│                                         │
│    🐼 ← Creature sprite                 │
│              💎 ← Prop                  │
│                                         │
│         ☁️ ← Weather effect             │
└─────────────────────────────────────────┘
                200px tall
```

**Interactions:**

* Click-drag anywhere (empty space) to move window
* Click creatures to interact
* Right-click for context menu (future)

---

### 7.2 Settings Panel

Accessed via system tray icon or hotkey (`Ctrl+Shift+G`)

```
┌────────────────────────────────────────┐
│  Zen Garden Settings                   │
├────────────────────────────────────────┤
│                                        │
│  📦 Creatures                          │
│  ├─ [x] Work Cheerer      [Config]    │
│  ├─ [ ] Panda Lifter      [Config]    │
│  └─ [ ] Weather Bunny     [Config]    │
│                                        │
│  + Add Creature...                     │
│                                        │
│  🎨 Environment                        │
│  Background: [Browse...] garden.gif    │
│  Day/Night: [x] Enabled                │
│  Weather: [ Rain | Snow | Clear ]      │
│                                        │
│  🔊 Audio                              │
│  Master Volume: [=========>     ] 80%  │
│  Mute All: [ ]                         │
│                                        │
│  🐛 Debug                              │
│  Command Log: [Show]                   │
│  Hot Reload: [x] Enabled               │
│                                        │
│  [Save]  [Cancel]  [Reset to Default]  │
└────────────────────────────────────────┘
```

---

### 7.3 Command Log

Floating window for debugging

```
┌────────────────────────────────────────┐
│  Command Log                    [Clear]│
├────────────────────────────────────────┤
│ [14:23:45] WorkCheerer: Loaded         │
│ [14:23:50] WorkCheerer: moveTo(120,80) │
│ [14:23:51] WorkCheerer: playAnim(walk) │
│ [14:24:00] WorkCheerer: Active window: │
│            "Visual Studio Code"        │
│ [14:24:01] WorkCheerer: playAnim(cheer)│
│ [14:24:01] WorkCheerer: spawnProp(...)│
│ [ERROR] PandaLifter: Animation 'jump'  │
│         not found                      │
└────────────────────────────────────────┘
```

---

## 8. Data Models

### 8.1 State Persistence Schema

```typescript
// state.json
interface AppState {
  window: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  environment: {
    background: string; // file path
    dayNightEnabled: boolean;
    weather: 'clear' | 'rain' | 'snow';
  };
  audio: {
    masterVolume: number; // 0-1
    muted: boolean;
  };
  creatures: Array<{
    pluginName: string;
    enabled: boolean;
    instanceId: string;
    position: { x: number; y: number };
    state: any; // creature-specific state
  }>;
}
```

### 8.2 Creature Instance Model

```typescript
interface CreatureInstance {
  id: string;
  pluginName: string;
  plugin: CreaturePlugin;
  sprite: PIXI.Sprite;
  currentAnimation: string;
  animationFrame: number;
  position: { x: number; y: number };
  velocity: { x: number; y: number };
  state: any;
  isMoving: boolean;
  facingLeft: boolean;
}
```

### 8.3 Prop Model

```typescript
interface Prop {
  id: string;
  type: string;
  sprite: PIXI.Sprite;
  position: { x: number; y: number };
  lifetime: number; // milliseconds
  createdAt: number; // timestamp
  ownerId: string; // creature instance ID
}
```

---

## 9. Implementation Plan

### Phase 1: Core Infrastructure (Week 1)

**Goal:** Basic Electron app with window management

**Tasks:**

1. Set up Electron + TypeScript project
2. Create frameless, always-on-top window
3. Implement drag-to-move functionality
4. Window position/size persistence
5. Basic Canvas rendering setup
6. System tray icon with menu

**Deliverables:**

* Empty garden window that can be moved/resized
* Window state persists across launches

---

### Phase 2: Rendering System (Week 1-2)

**Goal:** Sprite rendering and animation

**Tasks:**

1. Integrate PixiJS
2. Implement sprite loading from PNG files
3. Frame-based animation system
4. Layer management (background, creatures, props)
5. GIF support for animated backgrounds
6. Day/night tinting system

**Deliverables:**

* Static sprite displays in window
* Animations play from folder structure
* Background can be set via config

---

### Phase 3: Plugin System (Week 2)

**Goal:** Hot-reloadable creature plugins

**Tasks:**

1. Plugin folder structure and detection
2. Dynamic TypeScript import system
3. File watcher for hot reload
4. Plugin lifecycle management (load/unload)
5. Error handling and logging
6. CreatureAPI interface implementation

**Deliverables:**

* Can load `main.ts` from creature folders
* Hot reload works on file save
* Plugin errors don't crash app

---

### Phase 4: Creature API - Basic (Week 3)

**Goal:** Movement and animation API

**Tasks:**

1. `moveTo()` implementation with linear interpolation
2. `playAnimation()` with loop support
3. `getPosition()` and `getWindowBounds()`
4. Boundary collision (window edges, depth wall)
5. Sprite flipping for left/right facing
6. `getDeltaTime()` for frame-independent timing

**Deliverables:**

* Creatures can walk around
* Animations switch properly
* Creatures stay in bounds

---

### Phase 5: System Integration (Week 3)

**Goal:** System access APIs

**Tasks:**

1. Implement `getActiveWindowTitle()` (Windows)
2. Implement `getTimeSinceLastInput()` (idle detection)
3. Implement `getTimeOfDay()`
4. IPC bridge between main/renderer for system calls
5. Permissions handling (if needed)

**Deliverables:**

* Creatures can detect active application
* Can respond to user idle time

---

### Phase 6: Props & Audio (Week 4)

**Goal:** Props system and sound

**Tasks:**

1. `spawnProp()` implementation
2. Prop lifetime management and auto-despawn
3. Prop animation support
4. Audio API implementation (Web Audio)
5. Sound file loading from plugin folders
6. Volume controls and mute

**Deliverables:**

* Creatures can spawn visual props
* Sound effects play on events

---

### Phase 7: User Interaction (Week 4)

**Goal:** Mouse events and settings UI

**Tasks:**

1. Click detection on creatures
2. Mouse event handlers (left/right/double-click)
3. Settings panel UI (React)
4. Creature load/unload via UI
5. Config editor for creature parameters
6. Command log viewer

**Deliverables:**

* Can click creatures to trigger actions
* Settings UI functional
* Debug log visible

---

### Phase 8: State Persistence (Week 5)

**Goal:** Save/load garden state

**Tasks:**

1. `state.json` schema implementation
2. Auto-save mechanism (every 30s)
3. Load state on startup
4. Creature state get/set API
5. Migration system for state changes

**Deliverables:**

* Garden state persists across sessions
* Creatures remember their state

---

### Phase 9: Demo Creatures (Week 5)

**Goal:** Create example creatures

**Tasks:**

1. **WorkCheerer:** Cheers when VS Code active
2. **IdleReminder:** Prompts after 5 min idle
3. **WeatherBunny:** Changes behavior with weather
4. Polish animations and sounds
5. Write plugin documentation

**Deliverables:**

* 3 functional demo creatures
* Plugin creation guide

---

### Phase 10: Polish & Launch (Week 6)

**Goal:** Bug fixes and release prep

**Tasks:**

1. Performance optimization
2. Memory leak testing
3. Error handling improvements
4. User documentation
5. Installer creation (Windows)
6. GitHub repository setup

**Deliverables:**

* Stable v1.0 release
* Public repository with docs

---

## 10. Risk Assessment

### 10.1 Technical Risks

| Risk                                | Impact | Likelihood | Mitigation                                                       |
| ----------------------------------- | ------ | ---------- | ---------------------------------------------------------------- |
| Plugin execution performance issues | High   | Medium     | Profile early, limit update frequency, use Web Workers if needed |
| Electron app memory leaks           | High   | Medium     | Regular profiling, proper cleanup in lifecycle hooks             |
| Hot reload instability              | Medium | High       | Comprehensive error handling, state preservation on reload       |
| Windows API access issues           | High   | Low        | Test on multiple Windows versions, fallback to polling           |
| Sprite animation frame drops        | Medium | Medium     | Use requestAnimationFrame, optimize rendering pipeline           |

### 10.2 Scope Risks

| Risk                                           | Impact | Mitigation                                       |
| ---------------------------------------------- | ------ | ------------------------------------------------ |
| Feature creep (too many creature capabilities) | High   | Strict MVP scope, defer advanced features        |
| Plugin API too complex                         | High   | Simple API first, iterate based on user feedback |
| Cross-platform ambitions delay Windows release | Medium | Focus on Windows, add macOS/Linux later          |

### 10.3 User Experience Risks

| Risk                                   | Impact | Mitigation                                            |
| -------------------------------------- | ------ | ----------------------------------------------------- |
| Window is annoying rather than calming | High   | Always-on-top toggle, easy dismiss/minimize           |
| Plugin creation too difficult          | High   | Excellent documentation, templates, examples          |
| Performance issues on older hardware   | Medium | Performance monitoring, graceful degradation settings |

---

## 11. Future Enhancements (Post-MVP)

* **Python plugin support** via Python shell
* **Creature-to-creature communication** (shared state bus)
* **Online creature repository** with auto-download
* **Advanced physics** (pathfinding, obstacle avoidance)
* **Creature lifecycle events** (birth, death, aging)
* **User drawing on background** (zen garden raking)
* **Multiple windows** (creature migration between gardens)
* **VR/AR support** (creatures on desktop in VR space)

---

## Appendices

### A. Creature Plugin Examples

See `examples/` folder for full implementations:

* `WorkCheerer/` - Productivity companion
* `IdleReminder/` - Break reminder system
* `WeatherBunny/` - Weather-reactive pet

### B. API Quick Reference

See `docs/API.md` for complete API documentation

### C. Troubleshooting Guide

See `docs/TROUBLESHOOTING.md` for common issues

---

**Document End**

---

# Next Steps

Would you like me to now generate:

1. **The detailed, prioritized task list** for implementation (broken into atomic tasks with dependencies)?
2. **The plugin development guide** for creature creators?
3. **Specific code scaffolding** for any component (e.g., the plugin loader, animation system)?

Let me know which would be most valuable to proceed with implementation!
