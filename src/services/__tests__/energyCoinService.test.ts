import { describe, expect, it, vi } from 'vitest';
import { MockEnergyCoinSessionAdapter } from '../energyCoinService';

describe('MockEnergyCoinSessionAdapter', () => {
  it('meters active gameplay time only and pauses cleanly without deducting coins', () => {
    const adapter = new MockEnergyCoinSessionAdapter(100, {
      coinsPerMinute: 12,
      rateSource: 'prototype_override',
    });

    // Time recorded before active gameplay begins is ignored
    adapter.recordActiveTime(10);
    expect(adapter.getSnapshot().activePlaytimeSeconds).toBe(0);
    expect(adapter.getSnapshot().balance).toBe(100);

    // Begin gameplay and record 30 seconds -> 6 coins deducted at 12/min
    adapter.beginActiveGameplay('nura-traffic-dash');
    adapter.recordActiveTime(30);
    expect(adapter.getSnapshot().activePlaytimeSeconds).toBe(30);
    expect(adapter.getSnapshot().balance).toBeCloseTo(94, 5);

    // Pause gameplay -> time recorded while paused does not count
    adapter.pauseActiveGameplay();
    adapter.recordActiveTime(45);
    expect(adapter.getSnapshot().activePlaytimeSeconds).toBe(30);
    expect(adapter.getSnapshot().balance).toBeCloseTo(94, 5);

    // Switching games preserves cumulative Play Zone session timer
    adapter.beginActiveGameplay('another-playzone-game');
    adapter.recordActiveTime(15);
    expect(adapter.getSnapshot().activePlaytimeSeconds).toBe(45);
  });

  it('does not deduct coins when rate is unconfigured (null)', () => {
    const adapter = new MockEnergyCoinSessionAdapter(50);
    adapter.beginActiveGameplay('nura-traffic-dash');
    adapter.recordActiveTime(60);
    expect(adapter.getSnapshot().activePlaytimeSeconds).toBe(60);
    expect(adapter.getSnapshot().balance).toBe(50);
  });

  it('triggers exhausted callback and stops metering when balance reaches zero', () => {
    const adapter = new MockEnergyCoinSessionAdapter(3, {
      coinsPerMinute: 60,
      rateSource: 'prototype_override',
    });
    const onExhausted = vi.fn();
    adapter.onBalanceExhausted(onExhausted);

    adapter.beginActiveGameplay('nura-traffic-dash');
    adapter.recordActiveTime(5);

    expect(onExhausted).toHaveBeenCalledTimes(1);
    expect(adapter.getSnapshot().balance).toBe(0);
    expect(adapter.getSnapshot().hasBalance).toBe(false);
    expect(adapter.getSnapshot().isMeteringActive).toBe(false);
  });
});
