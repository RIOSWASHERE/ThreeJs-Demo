
import { ShapeType, ColorTheme } from './types';

export const PARTICLE_COUNT = 8000;

export const SHAPES = [
  { id: ShapeType.GRID, icon: '📺', label: 'View' },
  { id: ShapeType.FLOCK, icon: '🐦', label: 'Flock' },
  { id: ShapeType.HEART, icon: '❤️', label: 'Heart' },
  { id: ShapeType.FLOWER, icon: '🌸', label: 'Flower' },
  { id: ShapeType.SATURN, icon: '🪐', label: 'Saturn' },
  { id: ShapeType.MEDITATE, icon: '🧘', label: 'Buddha' },
  { id: ShapeType.FIREWORKS, icon: '🎆', label: 'Fireworks' },
  { id: ShapeType.SPIRAL, icon: '🌀', label: 'Spiral' },
];

export const THEMES: ColorTheme[] = [
  { name: 'Neon Blue', primary: '#00f2ff', secondary: '#0066ff' },
  { name: 'Love Red', primary: '#ff0055', secondary: '#ff6699' },
  { name: 'Nature Green', primary: '#00ff88', secondary: '#00cc66' },
  { name: 'Cosmic Purple', primary: '#aa00ff', secondary: '#6600cc' },
  { name: 'Solar Gold', primary: '#ffcc00', secondary: '#ff9900' },
  { name: 'Mystic White', primary: '#ffffff', secondary: '#aaffff' },
];

export const SYSTEM_INSTRUCTION = `You are an AI visual effects controller.
Your task is to analyze the video input stream and control a particle system.`;
