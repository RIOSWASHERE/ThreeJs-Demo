
export enum ShapeType {
  HEART = 'Heart',
  FLOWER = 'Flower',
  SATURN = 'Saturn',
  MEDITATE = 'Buddha',
  FIREWORKS = 'Fireworks',
  SPIRAL = 'Spiral',
  GRID = 'Grid',
  FLOCK = 'Flock'
}

export interface ParticleState {
  tension: number; // 0.0 to 1.0 (Open -> Closed/Tense)
  isConnected: boolean;
  isStreaming: boolean;
}

export interface ColorTheme {
  name: string;
  primary: string;
  secondary: string;
}

export interface HandToolResponse {
  tension: number;
}

export interface HandTrackingResult {
  tension: number;
  x: number; // -1 to 1
  y: number; // -1 to 1
}
