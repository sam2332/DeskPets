import { GardenRenderer } from './engine/GardenRenderer';
import { RenderLayerType } from './engine/RenderLayer';

// Initialize the garden renderer
const app = document.getElementById('app')!;
const renderer = new GardenRenderer(app);

// Start the render loop
renderer.start();

// Demo: Add some test content to show layers are working
async function demo() {
  await renderer.init();
  
  // Log layer info
  console.log('ZenGarden Renderer initialized');
  console.log('Layers:', Object.values(RenderLayerType));
  
  // Listen for settings toggle
  window.zenGarden?.onToggleSettings(() => {
    console.log('Settings toggle requested');
    // TODO: Show settings panel
  });
}

demo().catch(console.error);

// Handle window resize
window.addEventListener('resize', () => {
  renderer.resize(window.innerWidth, window.innerHeight);
});

// Export for debugging
(window as any).gardenRenderer = renderer;
