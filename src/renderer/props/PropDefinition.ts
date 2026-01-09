import { Graphics } from 'pixi.js';
import type { PropInstance } from './PropInstance';

/**
 * Defines a prop's visual appearance and behavior
 */
export interface PropDefinition {
  /** Unique type name */
  type: string;
  
  /** Frame paths for animated props */
  frames?: string[];
  
  /** Animation FPS */
  fps?: number;
  
  /** Initial scale */
  scale?: number;
  
  /** Creates procedural graphics if no frames */
  createGraphics?: () => Graphics;
  
  /** Behavior configuration */
  behavior: PropBehavior;
}

/**
 * Defines how a prop moves and animates over its lifetime
 */
export interface PropBehavior {
  /** Initial velocity */
  initialVelocity?: {
    x: number;
    y: number;
    randomX?: number;  // Random variance
    randomY?: number;
  };
  
  /** Gravity (pixels/sec²) */
  gravity?: number;
  
  /** Drag coefficient (0-1, applied per second) */
  drag?: number;
  
  /** Rotation speed configuration */
  rotationSpeed?: {
    base: number;     // radians/sec
    random?: number;  // Random variance
  };
  
  /** Fade out during last N% of lifetime (0-1) */
  fadeOut?: number;
  
  /** Scale animation over lifetime */
  scaleOverTime?: {
    start: number;
    end: number;
  };
  
  /** Called when prop is created */
  onCreate?: (prop: PropInstance, state: Record<string, unknown>) => void;
  
  /** Called every frame */
  onUpdate?: (
    prop: PropInstance, 
    deltaMs: number, 
    progress: number, 
    state: Record<string, unknown>
  ) => void;
  
  /** Called when prop is destroyed */
  onDestroy?: (prop: PropInstance, state: Record<string, unknown>) => void;
}

/**
 * Creates the built-in prop type registry
 */
export function createBuiltInProps(): Map<string, PropDefinition> {
  const props = new Map<string, PropDefinition>();
  
  // =============================================
  // CONFETTI - Celebratory falling pieces
  // =============================================
  props.set('confetti', {
    type: 'confetti',
    scale: 0.8,
    createGraphics: () => {
      const g = new Graphics();
      const colors = [0xFF6B6B, 0x4ECDC4, 0xFFE66D, 0x95E1D3, 0xF38181, 0xAA96DA];
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      // Random shape
      const shape = Math.floor(Math.random() * 3);
      if (shape === 0) {
        // Square
        g.rect(-4, -4, 8, 8);
      } else if (shape === 1) {
        // Circle
        g.circle(0, 0, 4);
      } else {
        // Star/triangle
        g.moveTo(0, -5);
        g.lineTo(4, 4);
        g.lineTo(-4, 4);
        g.closePath();
      }
      g.fill(color);
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -150,
        randomX: 100,
        randomY: 50,
      },
      gravity: 300,
      drag: 0.5,
      rotationSpeed: {
        base: 3,
        random: 4,
      },
      fadeOut: 0.3,
    },
  });
  
  // =============================================
  // BUBBLE - Floating rising bubble
  // =============================================
  props.set('bubble', {
    type: 'bubble',
    scale: 1,
    createGraphics: () => {
      const g = new Graphics();
      const size = 6 + Math.random() * 6;
      
      // Bubble body
      g.circle(0, 0, size);
      g.fill({ color: 0x87CEEB, alpha: 0.4 });
      g.stroke({ color: 0xFFFFFF, width: 1, alpha: 0.6 });
      
      // Highlight
      g.circle(-size * 0.3, -size * 0.3, size * 0.2);
      g.fill({ color: 0xFFFFFF, alpha: 0.8 });
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -40,
        randomX: 20,
        randomY: 10,
      },
      gravity: -20, // Negative = floats up
      drag: 0.3,
      fadeOut: 0.2,
      scaleOverTime: {
        start: 0.5,
        end: 1.2,
      },
      onUpdate: (prop, deltaMs, progress, state) => {
        // Wobble side to side
        const wobblePhase = (state.wobblePhase as number ?? 0) + deltaMs * 0.005;
        state.wobblePhase = wobblePhase;
        
        const vel = prop.getVelocity();
        vel.x = Math.sin(wobblePhase) * 15;
        prop.setVelocity(vel.x, vel.y);
      },
    },
  });
  
  // =============================================
  // HEART - Floating heart that rises and fades
  // =============================================
  props.set('heart', {
    type: 'heart',
    scale: 0.8,
    createGraphics: () => {
      const g = new Graphics();
      
      // Draw heart shape
      g.moveTo(0, -4);
      g.bezierCurveTo(-8, -12, -14, 0, 0, 10);
      g.moveTo(0, -4);
      g.bezierCurveTo(8, -12, 14, 0, 0, 10);
      g.fill(0xFF6B6B);
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -60,
        randomX: 30,
        randomY: 10,
      },
      gravity: -10,
      drag: 0.8,
      fadeOut: 0.4,
      scaleOverTime: {
        start: 0.3,
        end: 1.0,
      },
      rotationSpeed: {
        base: 0,
        random: 0.5,
      },
    },
  });
  
  // =============================================
  // SPARKLE - Quick flash of light
  // =============================================
  props.set('sparkle', {
    type: 'sparkle',
    scale: 0.6,
    createGraphics: () => {
      const g = new Graphics();
      const colors = [0xFFFFFF, 0xFFE66D, 0xFFD700];
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      // 4-point star
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        g.moveTo(0, 0);
        g.lineTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
      }
      g.stroke({ color, width: 2 });
      
      // Center dot
      g.circle(0, 0, 2);
      g.fill(color);
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -20,
        randomX: 40,
        randomY: 40,
      },
      fadeOut: 0.5,
      scaleOverTime: {
        start: 0.2,
        end: 1.5,
      },
      rotationSpeed: {
        base: 2,
        random: 2,
      },
    },
  });
  
  // =============================================
  // MUSIC_NOTE - Musical note that floats up
  // =============================================
  props.set('music_note', {
    type: 'music_note',
    scale: 0.7,
    createGraphics: () => {
      const g = new Graphics();
      const noteType = Math.random() > 0.5;
      
      if (noteType) {
        // Eighth note ♪
        g.circle(-3, 6, 4);
        g.fill(0x333333);
        g.rect(1, -8, 2, 14);
        g.fill(0x333333);
        g.moveTo(3, -8);
        g.bezierCurveTo(8, -6, 10, -2, 8, 0);
        g.stroke({ color: 0x333333, width: 2 });
      } else {
        // Quarter note
        g.circle(0, 6, 4);
        g.fill(0x333333);
        g.rect(4, -8, 2, 14);
        g.fill(0x333333);
      }
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -50,
        randomX: 30,
        randomY: 10,
      },
      gravity: -5,
      fadeOut: 0.3,
      scaleOverTime: {
        start: 0.5,
        end: 1.0,
      },
      onUpdate: (prop, deltaMs, progress, state) => {
        // Gentle swaying
        const phase = (state.phase as number ?? 0) + deltaMs * 0.003;
        state.phase = phase;
        
        const vel = prop.getVelocity();
        vel.x = Math.sin(phase) * 20;
        prop.setVelocity(vel.x, vel.y);
      },
    },
  });
  
  // =============================================
  // ZZZ - Sleep particles
  // =============================================
  props.set('zzz', {
    type: 'zzz',
    scale: 0.6,
    createGraphics: () => {
      const g = new Graphics();
      
      // Draw "Z"
      g.moveTo(-4, -4);
      g.lineTo(4, -4);
      g.lineTo(-4, 4);
      g.lineTo(4, 4);
      g.stroke({ color: 0x6B7FD7, width: 2 });
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 15,
        y: -30,
        randomX: 10,
        randomY: 5,
      },
      drag: 0.5,
      fadeOut: 0.4,
      scaleOverTime: {
        start: 0.3,
        end: 1.2,
      },
      onUpdate: (prop, deltaMs, progress, state) => {
        // Gentle floating
        const phase = (state.phase as number ?? 0) + deltaMs * 0.002;
        state.phase = phase;
        
        const vel = prop.getVelocity();
        vel.y = -30 + Math.sin(phase) * 10;
        prop.setVelocity(vel.x, vel.y);
      },
    },
  });
  
  // =============================================
  // SWEAT - Stress/effort droplet
  // =============================================
  props.set('sweat', {
    type: 'sweat',
    scale: 0.8,
    createGraphics: () => {
      const g = new Graphics();
      
      // Teardrop shape
      g.moveTo(0, -6);
      g.bezierCurveTo(4, -2, 4, 4, 0, 6);
      g.bezierCurveTo(-4, 4, -4, -2, 0, -6);
      g.fill({ color: 0x87CEEB, alpha: 0.8 });
      
      // Highlight
      g.circle(-1, 0, 1.5);
      g.fill({ color: 0xFFFFFF, alpha: 0.9 });
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 20,
        y: -40,
        randomX: 15,
        randomY: 10,
      },
      gravity: 200,
      fadeOut: 0.2,
      scaleOverTime: {
        start: 0.5,
        end: 1.0,
      },
    },
  });
  
  // =============================================
  // EXCLAMATION - Alert/surprise marker
  // =============================================
  props.set('exclamation', {
    type: 'exclamation',
    scale: 0.8,
    createGraphics: () => {
      const g = new Graphics();
      
      // Exclamation mark
      g.roundRect(-2, -10, 4, 12, 1);
      g.fill(0xFF6B6B);
      g.circle(0, 6, 2);
      g.fill(0xFF6B6B);
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -80,
        randomX: 10,
        randomY: 10,
      },
      gravity: 50,
      fadeOut: 0.3,
      scaleOverTime: {
        start: 0.2,
        end: 1.2,
      },
    },
  });
  
  // =============================================
  // QUESTION - Confusion marker
  // =============================================
  props.set('question', {
    type: 'question',
    scale: 0.8,
    createGraphics: () => {
      const g = new Graphics();
      
      // Question mark (simplified)
      g.moveTo(-3, -8);
      g.bezierCurveTo(-3, -12, 3, -12, 3, -8);
      g.bezierCurveTo(3, -4, 0, -4, 0, 0);
      g.stroke({ color: 0x6B7FD7, width: 2 });
      g.circle(0, 5, 2);
      g.fill(0x6B7FD7);
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -60,
        randomX: 15,
        randomY: 10,
      },
      gravity: 30,
      fadeOut: 0.3,
      scaleOverTime: {
        start: 0.3,
        end: 1.0,
      },
    },
  });
  
  // =============================================
  // STAR - Shining star
  // =============================================
  props.set('star', {
    type: 'star',
    scale: 0.7,
    createGraphics: () => {
      const g = new Graphics();
      const points = 5;
      const outerRadius = 8;
      const innerRadius = 4;
      
      g.moveTo(0, -outerRadius);
      for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        g.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      g.closePath();
      g.fill(0xFFD700);
      
      return g;
    },
    behavior: {
      initialVelocity: {
        x: 0,
        y: -50,
        randomX: 40,
        randomY: 20,
      },
      gravity: -5,
      fadeOut: 0.3,
      scaleOverTime: {
        start: 0.2,
        end: 1.0,
      },
      rotationSpeed: {
        base: 1,
        random: 1,
      },
    },
  });
  
  return props;
}
