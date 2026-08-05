export type Point = {
  x: number;
  y: number;
};

export type PinchMarkers = {
  left: Point;
  right: Point;
} | null;

export type EffectMode = 'particle' | 'xray';

export type HandLandmark = {
  x: number;
  y: number;
  z: number;
};

export type HandData = {
  landmarks: HandLandmark[];
  handedness: 'Left' | 'Right';
};

export interface UIControlsState {
  showSkeleton: boolean;
  showLandmarkPoints: boolean;
  manualModeOverride: boolean;
  forcedMode: EffectMode;
  pinchSensitivity: number; // threshold 0.10 - 0.30
  simulationMode: boolean;
  soundEnabled: boolean;
}
