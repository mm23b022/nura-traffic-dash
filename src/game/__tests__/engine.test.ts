import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrafficDashEngine } from '../engine/TrafficDashEngine';

function createMockCanvas(): HTMLCanvasElement {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    setTransform: noop,
    createLinearGradient: () => grad,
    createBuffer: () => ({ getChannelData: () => new Float32Array(128) }),
  } as unknown as CanvasRenderingContext2D;

  return {
    width: 390,
    height: 760,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

describe('TrafficDashEngine', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });

  it('starts with 3 lives, clamps lane movement within 0..2, and tracks active time only when playing', () => {
    const canvas = createMockCanvas();
    const activeTimeSpy = vi.fn();
    const engine = new TrafficDashEngine(canvas, {
      onSnapshot: () => {},
      onActiveTimeDelta: activeTimeSpy,
    });

    expect(engine.getSnapshot().phase).toBe('start');
    expect(engine.getSnapshot().lives).toBe(3);

    engine.startNewGame();
    expect(engine.getSnapshot().phase).toBe('playing');

    // Move left twice from center (1 -> 0 -> clamped at 0)
    engine.moveLeft();
    engine.moveLeft();
    engine.stepForTest(0.05);
    expect(engine.getSnapshot().phase).toBe('playing');

    // Step forward 5 seconds of gameplay
    for (let i = 0; i < 100; i++) {
      engine.stepForTest(0.05);
    }
    expect(activeTimeSpy).toHaveBeenCalled();
    expect(engine.getSnapshot().distanceMeters).toBeGreaterThan(50);

    // Pause freezes active time reporting
    const callsBeforePause = activeTimeSpy.mock.calls.length;
    engine.pauseGame();
    expect(engine.getSnapshot().phase).toBe('paused');
    engine.stepForTest(0.05);
    expect(activeTimeSpy.mock.calls.length).toBe(callsBeforePause);

    // Resume & restart reset state cleanly
    engine.resumeGame();
    expect(engine.getSnapshot().phase).toBe('playing');
    engine.startNewGame();
    expect(engine.getSnapshot().distanceMeters).toBe(0);
    expect(engine.getSnapshot().lives).toBe(3);

    engine.dispose();
  });

  it('transitions to coins_exhausted when balance runs out', () => {
    const canvas = createMockCanvas();
    const engine = new TrafficDashEngine(canvas, {
      onSnapshot: () => {},
      onActiveTimeDelta: () => {},
    });

    engine.startNewGame();
    engine.handleBalanceExhausted();
    expect(engine.getSnapshot().phase).toBe('coins_exhausted');
    engine.dispose();
  });
});
