import { describe, expect, it } from 'vitest';
import { ObstacleSpawner } from '../engine/ObstacleSpawner';

describe('ObstacleSpawner', () => {
  it('never blocks all 3 lanes in a single wave across 2000 waves and all 3 stages', () => {
    const spawner = new ObstacleSpawner();

    for (let i = 0; i < 2000; i++) {
      const distance = (i % 1500) + 1;
      const speed = spawner.getTargetSpeed(distance);
      const wave = spawner.generateWave(distance, speed);

      const blockedLanes = new Set(wave.obstacles.map((o) => o.lane));
      expect(blockedLanes.size).toBeLessThanOrEqual(2);
      expect(blockedLanes.size).toBeGreaterThanOrEqual(1);
      expect(wave.nextDistanceGap).toBeGreaterThan(18);
    }
  });

  it('progresses cleanly across Stages 1, 2, and 3 with smooth monotonic speed', () => {
    const spawner = new ObstacleSpawner();
    expect(spawner.getStageForDistance(0)).toBe(1);
    expect(spawner.getStageForDistance(279)).toBe(1);
    expect(spawner.getStageForDistance(280)).toBe(2);
    expect(spawner.getStageForDistance(749)).toBe(2);
    expect(spawner.getStageForDistance(750)).toBe(3);

    let prevSpeed = spawner.getTargetSpeed(0);
    for (let d = 50; d <= 1600; d += 50) {
      const next = spawner.getTargetSpeed(d);
      expect(next).toBeGreaterThanOrEqual(prevSpeed);
      prevSpeed = next;
    }
  });
});
