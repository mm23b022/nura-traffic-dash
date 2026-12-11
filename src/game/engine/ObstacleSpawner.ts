import { DifficultyStage, LaneIndex, ObstacleKind } from '../types';

export interface ObstacleTemplate {
  kind: ObstacleKind;
  halfZ: number;
  halfLaneWidth: number;
  ownSpeedFactor: number; // fraction of player speed (0 = static)
}

const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleTemplate> = {
  bus: { kind: 'bus', halfZ: 3.4, halfLaneWidth: 0.34, ownSpeedFactor: 0.14 },
  car: { kind: 'car', halfZ: 2.5, halfLaneWidth: 0.32, ownSpeedFactor: 0.18 },
  motorcycle: { kind: 'motorcycle', halfZ: 1.9, halfLaneWidth: 0.22, ownSpeedFactor: 0.22 },
  barricade: { kind: 'barricade', halfZ: 1.2, halfLaneWidth: 0.32, ownSpeedFactor: 0 },
  pothole: { kind: 'pothole', halfZ: 1.3, halfLaneWidth: 0.26, ownSpeedFactor: 0 },
  road_repair: { kind: 'road_repair', halfZ: 1.7, halfLaneWidth: 0.32, ownSpeedFactor: 0 },
  parked_vehicle: { kind: 'parked_vehicle', halfZ: 2.5, halfLaneWidth: 0.33, ownSpeedFactor: 0 },
};

export interface SpawnDirective {
  obstacles: Array<{ lane: LaneIndex; spec: ObstacleTemplate; variant: number }>;
  energyCellLanes: LaneIndex[];
  nextDistanceGap: number;
}

const STAGE_1_KINDS: ObstacleKind[] = ['car', 'pothole', 'barricade', 'motorcycle', 'parked_vehicle'];
const STAGE_2_KINDS: ObstacleKind[] = [
  'bus',
  'car',
  'motorcycle',
  'barricade',
  'pothole',
  'road_repair',
  'parked_vehicle',
];
const STAGE_3_KINDS: ObstacleKind[] = [
  'bus',
  'car',
  'motorcycle',
  'barricade',
  'pothole',
  'road_repair',
  'parked_vehicle',
];

/**
 * Fair procedural wave spawner across 3 difficulty stages.
 * Guarantee: Every generated wave leaves at least 1 safe unobstructed lane
 * AND provides sufficient longitudinal reaction gap when shifting safe lanes.
 */
export class ObstacleSpawner {
  private lastSafeLane: LaneIndex = 1;
  private waveCount = 0;

  reset(): void {
    this.lastSafeLane = 1;
    this.waveCount = 0;
  }

  getStageForDistance(distanceMeters: number): DifficultyStage {
    if (distanceMeters < 280) return 1;
    if (distanceMeters < 750) return 2;
    return 3;
  }

  getStageLabel(stage: DifficultyStage): string {
    switch (stage) {
      case 1:
        return 'Stage 1 · Beginner';
      case 2:
        return 'Stage 2 · Intermediate';
      case 3:
        return 'Stage 3 · Advanced';
    }
  }

  /**
   * Computes continuous smooth speed (m/s in world depth units) without sudden jumps.
   */
  getTargetSpeed(distanceMeters: number): number {
    // Starts at 28, ramps smoothly toward 58 over ~1500m
    const progress = Math.min(1, distanceMeters / 1500);
    // Ease-out curve so early game feels welcoming and late game ramps briskly
    const eased = 1 - Math.pow(1 - progress, 1.45);
    return 28 + eased * 30;
  }

  generateWave(distanceMeters: number, currentSpeed: number): SpawnDirective {
    this.waveCount++;
    const stage = this.getStageForDistance(distanceMeters);

    // Choose next safe lane reachable from lastSafeLane (never teleporting across 2 blocked lanes unfairly)
    const candidateSafeLanes: LaneIndex[] =
      this.lastSafeLane === 0
        ? [0, 1]
        : this.lastSafeLane === 2
          ? [1, 2]
          : [0, 1, 2];

    // Occasionally allow any lane if gap is extra wide, otherwise adjacent/same lane
    const safeLane =
      candidateSafeLanes[Math.floor(Math.random() * candidateSafeLanes.length)];

    const otherLanes = ([0, 1, 2] as LaneIndex[]).filter((l) => l !== safeLane);

    let blockCount = 1;
    if (stage === 1) {
      // Stage 1: mostly 1-lane obstacles, generous spacing
      blockCount = 1;
    } else if (stage === 2) {
      // Stage 2: occasional 2-lane combinations (~40%)
      blockCount = Math.random() < 0.42 ? 2 : 1;
    } else {
      // Stage 3: frequent 2-lane combinations (~65%), never 3!
      blockCount = Math.random() < 0.65 ? 2 : 1;
    }

    const chosenLanes: LaneIndex[] = [];
    if (blockCount === 1) {
      chosenLanes.push(otherLanes[Math.floor(Math.random() * otherLanes.length)]);
    } else {
      chosenLanes.push(otherLanes[0], otherLanes[1]);
    }

    const kindPool =
      stage === 1 ? STAGE_1_KINDS : stage === 2 ? STAGE_2_KINDS : STAGE_3_KINDS;

    const obstacles = chosenLanes.map((lane) => {
      let kind = kindPool[Math.floor(Math.random() * kindPool.length)];
      // Parked vehicles belong naturally on outer lanes (0 or 2)
      if (kind === 'parked_vehicle' && lane === 1) {
        kind = 'car';
      }
      return {
        lane,
        spec: OBSTACLE_SPECS[kind],
        variant: Math.floor(Math.random() * 4),
      };
    });

    // Place Energy Cells fairly in safe or open lanes
    const energyCellLanes: LaneIndex[] = [];
    const cellChance = stage === 1 ? 0.78 : stage === 2 ? 0.65 : 0.58;
    if (Math.random() < cellChance) {
      if (stage === 3 && blockCount === 1 && Math.random() < 0.45) {
        // Challenging placement: put energy cell in the other open lane rather than just safeLane
        const openLanes = ([0, 1, 2] as LaneIndex[]).filter(
          (l) => !chosenLanes.includes(l)
        );
        energyCellLanes.push(openLanes[Math.floor(Math.random() * openLanes.length)]);
      } else {
        energyCellLanes.push(safeLane);
      }
    }

    // Distance gap between waves scales with speed and shrinks gracefully per stage
    const speedFactor = currentSpeed / 28;
    let baseGap = 38;
    if (stage === 1) baseGap = 40;
    else if (stage === 2) baseGap = 31;
    else baseGap = 24.5;

    // Extra breathing room when changing safe lanes or after a 2-lane wall
    const laneShiftExtra = safeLane !== this.lastSafeLane ? 4 : 0;
    const wallExtra = blockCount === 2 ? 5 : 0;
    const jitter = Math.random() * 5;

    this.lastSafeLane = safeLane;

    return {
      obstacles,
      energyCellLanes,
      nextDistanceGap: (baseGap + laneShiftExtra + wallExtra) * (0.75 + speedFactor * 0.25) + jitter,
    };
  }
}
