import { GardenRenderer } from './engine/GardenRenderer';
import { RenderLayerType } from './engine/RenderLayer';
import { CreatureManager } from './creatures/CreatureManager';
import { PropManager } from './props/PropManager';
import { initWeatherService, WeatherRenderer } from './weather';
import type { WeatherData } from './weather';
import { DayNightCycle } from './environment';

// Initialize the garden renderer
const app = document.getElementById('app')!;
const renderer = new GardenRenderer(app);

let creatureManager: CreatureManager;
let propManager: PropManager;
let weatherRenderer: WeatherRenderer;
let dayNightCycle: DayNightCycle;
let currentWeather: WeatherData | null = null;

// Main initialization
async function init() {
  await renderer.init();
  
  // Start the render loop AFTER init
  renderer.start();
  
  console.log('ZenGarden Renderer initialized');
  console.log('Layers:', Object.values(RenderLayerType));
  
  // Create prop manager (must be created before creature manager)
  propManager = new PropManager(renderer);
  
  // Initialize weather system
  await initWeatherSystem();
  
  // Initialize day/night cycle
  initDayNightCycle();
  
  // Create creature manager with prop manager, weather, and day/night getters
  creatureManager = new CreatureManager(
    renderer,
    propManager,
    () => currentWeather,
    () => dayNightCycle
  );
  
  // Spawn demo creatures
  creatureManager.spawn('WorkCheerer');
  creatureManager.spawn('Bubbles');
  
  // Add creature and prop update to render loop
  const pixiApp = renderer.getApp();
  pixiApp.ticker.add(() => {
    const deltaMs = pixiApp.ticker.deltaMS;
    creatureManager.update(deltaMs);
    propManager.update(deltaMs);
    weatherRenderer.update(deltaMs);
    dayNightCycle.update(deltaMs);
  });
  
  // Set up click handling
  setupClickHandling();
  
  // Set up control button handlers
  setupControlButtons();
  
  // Set up IPC handlers for creature management
  setupCreatureIpc();
  
  // Listen for settings toggle
  window.zenGarden?.onToggleSettings(() => {
    console.log('Settings toggle requested');
    window.zenGarden?.openSettingsWindow();
  });
  
  console.log('Demo creature spawned! Click on it to make it cheer.');
}

/**
 * Initialize the weather system with real-time weather data
 */
async function initWeatherSystem(): Promise<void> {
  const bounds = renderer.getBounds();
  
  // Create weather renderer and add to WEATHER layer
  weatherRenderer = new WeatherRenderer(bounds.width, bounds.height);
  const weatherLayer = renderer.getLayer(RenderLayerType.WEATHER);
  if (weatherLayer) {
    weatherLayer.add(weatherRenderer.getContainer());
  }
  
  // Initialize weather service with default location
  const weatherService = initWeatherService({
    // Default to East Lansing, MI - can be configured in settings
    latitude: 42.719642,
    longitude: -84.584038,
    timezone: 'America/Chicago',
    refreshInterval: 30, // Refresh every 30 minutes
  });
  
  // Subscribe to weather updates
  weatherService.subscribe((weather) => {
    currentWeather = weather;
    weatherRenderer.setWeather(weather);
    console.log(`[Weather] Updated: ${weather.condition}, ${weather.temperature.toFixed(1)}°C`);
  });
  
  // Start fetching weather data
  await weatherService.start();
}

/**
 * Initialize the day/night cycle for ambient lighting
 */
function initDayNightCycle(): void {
  const bounds = renderer.getBounds();
  
  // Create day/night cycle with default settings
  dayNightCycle = new DayNightCycle(bounds.width, bounds.height, {
    enabled: true,
    nightStart: 20,       // 8 PM
    dayStart: 6,          // 6 AM
    transitionDuration: 1, // 1 hour transitions
    maxDarkness: 0.5,     // 50% max darkness
    nightTint: 0x1a1a3a,  // Dark blue tint
  });
  
  // Add to UI layer (renders on top of everything)
  const uiLayer = renderer.getLayer(RenderLayerType.UI);
  if (uiLayer) {
    uiLayer.add(dayNightCycle.getContainer());
  }
  
  console.log('[DayNight] Cycle initialized');
}

function setupControlButtons() {
  const settingsBtn = document.getElementById('btn-settings');
  const creaturesBtn = document.getElementById('btn-creatures');
  
  settingsBtn?.addEventListener('click', () => {
    window.zenGarden?.openSettingsWindow();
  });
  
  creaturesBtn?.addEventListener('click', () => {
    window.zenGarden?.openCreaturesWindow();
  });
}

function setupCreatureIpc() {
  // Respond to creature data requests from the creature manager window
  window.zenGarden?.onRequestCreatureData(() => {
    const available = creatureManager.getAvailablePlugins();
    const active = creatureManager.getCreatures().map(c => ({
      id: c.id,
      pluginName: c.pluginName,
      position: c.getPosition(),
    }));
    window.zenGarden.sendCreatureData({ available, active });
  });
  
  // Handle spawn requests
  window.zenGarden?.onSpawnCreature((name: string) => {
    console.log('Spawning creature:', name);
    creatureManager.spawn(name);
  });
  
  // Handle despawn requests
  window.zenGarden?.onDespawnCreature((id: string) => {
    console.log('Despawning creature:', id);
    creatureManager.despawn(id);
  });
  
  // Handle despawn all requests
  window.zenGarden?.onDespawnAllCreatures(() => {
    console.log('Despawning all creatures');
    creatureManager.destroyAll();
  });
  
  // Handle settings changes
  window.zenGarden?.onSettingsChanged((settings: unknown) => {
    console.log('Settings changed:', settings);
    // TODO: Apply settings to renderer (background, weather, etc.)
  });
}

function setupClickHandling() {
  const canvas = renderer.getApp().canvas;
  let isDragging = false;
  let dragStartTime = 0;
  const CLICK_THRESHOLD_MS = 200; // If held longer than this, it's a drag not a click
  
  canvas.addEventListener('mousedown', (e: MouseEvent) => {
    if (e.button !== 0) return; // Left mouse button only
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (creatureManager.startDrag(x, y)) {
      isDragging = true;
      dragStartTime = Date.now();
      e.preventDefault();
    }
  });
  
  canvas.addEventListener('mousemove', (e: MouseEvent) => {
    if (!isDragging) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    creatureManager.updateDrag(x, y);
  });
  
  canvas.addEventListener('mouseup', (e: MouseEvent) => {
    if (e.button !== 0) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (isDragging) {
      const dragDuration = Date.now() - dragStartTime;
      creatureManager.endDrag();
      
      // If it was a quick tap, treat as a click
      if (dragDuration < CLICK_THRESHOLD_MS) {
        creatureManager.handleClick(x, y, 'left');
      }
      
      isDragging = false;
    }
  });
  
  // Handle mouse leaving the canvas while dragging
  canvas.addEventListener('mouseleave', () => {
    if (isDragging) {
      creatureManager.endDrag();
      isDragging = false;
    }
  });
  
  canvas.addEventListener('contextmenu', (e: MouseEvent) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    creatureManager.handleClick(x, y, 'right');
  });
}

init().catch(console.error);

// Handle window resize
window.addEventListener('resize', () => {
  if (renderer.getApp()?.renderer) {
    renderer.resize(window.innerWidth, window.innerHeight);
    weatherRenderer?.resize(window.innerWidth, window.innerHeight);
    dayNightCycle?.resize(window.innerWidth, window.innerHeight);
  }
});

// Export for debugging
(window as any).gardenRenderer = renderer;
(window as any).creatureManager = creatureManager!;
(window as any).propManager = propManager!;
(window as any).weatherRenderer = weatherRenderer!;
(window as any).dayNightCycle = dayNightCycle!;
