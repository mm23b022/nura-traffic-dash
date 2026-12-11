export type GamePhase =
  | 'start'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'coins_exhausted';

export type DifficultyStage = 1 | 2 | 3;

export type LaneIndex = 0 | 1 | 2;

export type ObstacleKind =
  | 'bus'
  | 'car'
  | 'motorcycle'
  | 'barricade'
  | 'pothole'
  | 'road_repair'
  | 'parked_vehicle';

export interface GameSnapshot {
  phase: GamePhase;
  score: number;
  distanceMeters: number;
  energyCells: number;
  obstaclesAvoided: number;
  lives: number;
  maxLives: number;
  bestScore: number;
  isNewBest: boolean;
  stage: DifficultyStage;
  stageLabel: string;
  speedKmh: number;
  isInvulnerable: boolean;
  stageBannerTimer: number;
  soundEnabled: boolean;
  touchControlsEnabled: boolean;
}

export interface EngineCallbacks {
  onSnapshot: (snapshot: GameSnapshot) => void;
  onActiveTimeDelta: (deltaSeconds: number) => void;
  onPhaseChange?: (phase: GamePhase) => void;
}
