import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
}

const DEFAULT_STATE: WindowState = {
  width: 800,
  height: 400,
};

function getStatePath(): string {
  const userDataPath = app.getPath('documents');
  const zenGardenPath = path.join(userDataPath, 'ZenGarden');
  
  // Ensure directory exists
  if (!fs.existsSync(zenGardenPath)) {
    fs.mkdirSync(zenGardenPath, { recursive: true });
  }
  
  return path.join(zenGardenPath, 'state.json');
}

export function loadWindowState(): WindowState {
  try {
    const statePath = getStatePath();
    if (fs.existsSync(statePath)) {
      const data = fs.readFileSync(statePath, 'utf-8');
      const state = JSON.parse(data);
      return {
        ...DEFAULT_STATE,
        ...state.window,
      };
    }
  } catch (error) {
    console.error('Failed to load window state:', error);
  }
  return DEFAULT_STATE;
}

export function saveWindowState(windowState: WindowState): void {
  try {
    const statePath = getStatePath();
    let state: Record<string, unknown> = {};
    
    // Load existing state to preserve other data
    if (fs.existsSync(statePath)) {
      const data = fs.readFileSync(statePath, 'utf-8');
      state = JSON.parse(data);
    }
    
    state.window = windowState;
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  } catch (error) {
    console.error('Failed to save window state:', error);
  }
}
