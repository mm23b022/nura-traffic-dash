/**
 * NURA Play Zone — Energy Coin Session Integration Interface & Mock Prototype Adapter.
 *
 * Design & Compliance Guarantees:
 * 1. Gameplay-only Energy Cells inside a game NEVER mint redeemable Energy Coins or modify cash value.
 * 2. Only active gameplay time is metered across all games in NURA Play Zone.
 * 3. Menus, loading screens, pause screens, and backgrounded states do NOT consume playtime or coins.
 * 4. Switching between games in NURA Play Zone preserves the active session timer.
 * 5. The coin deduction rate (`coinsPerMinute`) is strictly externally configurable (null until
 *    supplied by an approved server/backend configuration — no commercial rate is invented here).
 * 6. Real wallet deductions in production MUST be validated and executed server-side.
 */

export type EnergyCoinRateSource = 'unconfigured' | 'server_config' | 'prototype_override';

export interface EnergyCoinSessionConfig {
  /**
   * Approved time-based deduction rate in Energy Coins per minute of active gameplay.
   * Keep `null` when no server-approved rate has been configured yet (no deduction occurs,
   * while active playtime is still metered cleanly).
   */
  coinsPerMinute: number | null;
  rateSource: EnergyCoinRateSource;
}

export interface EnergyCoinSessionSnapshot {
  /** Current available Energy Coin balance (whole or fractional display-ready). */
  balance: number;
  /** Whether the customer has enough balance to continue playing. */
  hasBalance: boolean;
  /** Cumulative active gameplay seconds across NURA Play Zone in this session. */
  activePlaytimeSeconds: number;
  /** Current active game ID if a game is actively running (not paused/in menu). */
  activeGameId: string | null;
  /** Whether the session timer is currently ticking. */
  isMeteringActive: boolean;
  /** Configured consumption rate (null = unconfigured / server-managed). */
  config: EnergyCoinSessionConfig;
  /** Mode label so host apps clearly distinguish prototype mock vs backend API. */
  adapterMode: 'mock_prototype' | 'nura_backend';
}

export type EnergyCoinListener = (snapshot: EnergyCoinSessionSnapshot) => void;

export interface EnergyCoinSessionAdapter {
  /** Read current immutable session snapshot. */
  getSnapshot(): EnergyCoinSessionSnapshot;
  /** Subscribe to session state updates (balance, active playtime, depletion). */
  subscribe(listener: EnergyCoinListener): () => void;
  /**
   * Notify the service that a Play Zone game entered active gameplay.
   * Does NOT reset the cross-game Play Zone session timer when switching games.
   */
  beginActiveGameplay(gameId: string): void;
  /**
   * Notify the service that gameplay was paused, exited to menu, backgrounded, or ended.
   * Immediately halts active playtime metering and any time-based coin consumption.
   */
  pauseActiveGameplay(): void;
  /**
   * Advance active gameplay clock by `deltaSeconds` (called during active play frames or tick).
   * Ignored automatically if metering is paused or balance is exhausted.
   */
  recordActiveTime(deltaSeconds: number): void;
  /**
   * Update configuration from backend / host Play Zone settings.
   */
  configureRate(config: EnergyCoinSessionConfig): void;
  /**
   * Register callback invoked immediately if balance reaches zero during active play.
   */
  onBalanceExhausted(callback: () => void): () => void;
}

/**
 * Isolated Mock Wallet / Session Adapter for local prototype & integration testing.
 * Never touches real customer wallets or cash conversion values.
 */
export class MockEnergyCoinSessionAdapter implements EnergyCoinSessionAdapter {
  private balance: number;
  private activePlaytimeSeconds = 0;
  private activeGameId: string | null = null;
  private isMeteringActive = false;
  private config: EnergyCoinSessionConfig;
  private listeners = new Set<EnergyCoinListener>();
  private exhaustedCallbacks = new Set<() => void>();
  private lastNotifiedSecond = -1;
  private lastNotifiedWholeCoins = -1;

  constructor(initialBalance = 120, initialConfig?: Partial<EnergyCoinSessionConfig>) {
    this.balance = Math.max(0, initialBalance);
    this.config = {
      coinsPerMinute: initialConfig?.coinsPerMinute ?? null,
      rateSource: initialConfig?.rateSource ?? 'unconfigured',
    };
    this.lastNotifiedWholeCoins = Math.floor(this.balance * 10) / 10;
  }

  getSnapshot(): EnergyCoinSessionSnapshot {
    return {
      balance: this.balance,
      hasBalance: this.balance > 0,
      activePlaytimeSeconds: this.activePlaytimeSeconds,
      activeGameId: this.activeGameId,
      isMeteringActive: this.isMeteringActive,
      config: { ...this.config },
      adapterMode: 'mock_prototype',
    };
  }

  subscribe(listener: EnergyCoinListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  onBalanceExhausted(callback: () => void): () => void {
    this.exhaustedCallbacks.add(callback);
    return () => {
      this.exhaustedCallbacks.delete(callback);
    };
  }

  beginActiveGameplay(gameId: string): void {
    if (this.balance <= 0) {
      this.isMeteringActive = false;
      this.activeGameId = gameId;
      this.emit();
      this.notifyExhausted();
      return;
    }
    this.activeGameId = gameId;
    this.isMeteringActive = true;
    this.emit();
  }

  pauseActiveGameplay(): void {
    if (!this.isMeteringActive) return;
    this.isMeteringActive = false;
    this.emit();
  }

  recordActiveTime(deltaSeconds: number): void {
    if (!this.isMeteringActive || deltaSeconds <= 0 || this.balance <= 0) return;

    this.activePlaytimeSeconds += deltaSeconds;

    let exhaustedNow = false;
    if (this.config.coinsPerMinute !== null && this.config.coinsPerMinute > 0) {
      const deducted = (deltaSeconds / 60) * this.config.coinsPerMinute;
      this.balance = Math.max(0, this.balance - deducted);
      if (this.balance <= 0) {
        this.balance = 0;
        this.isMeteringActive = false;
        exhaustedNow = true;
      }
    }

    const currentSecond = Math.floor(this.activePlaytimeSeconds);
    const roundedCoins = Math.floor(this.balance * 10) / 10;

    if (
      exhaustedNow ||
      currentSecond !== this.lastNotifiedSecond ||
      roundedCoins !== this.lastNotifiedWholeCoins
    ) {
      this.lastNotifiedSecond = currentSecond;
      this.lastNotifiedWholeCoins = roundedCoins;
      this.emit();
    }

    if (exhaustedNow) {
      this.notifyExhausted();
    }
  }

  configureRate(config: EnergyCoinSessionConfig): void {
    this.config = {
      coinsPerMinute:
        config.coinsPerMinute !== null && config.coinsPerMinute >= 0
          ? config.coinsPerMinute
          : null,
      rateSource: config.rateSource,
    };
    this.emit();
  }

  /**
   * Prototype helper to simulate wallet top-up or depletion during QA testing.
   * Not present on the production read-only/session adapter interface.
   */
  setPrototypeBalance(amount: number): void {
    this.balance = Math.max(0, amount);
    if (this.balance <= 0 && this.isMeteringActive) {
      this.isMeteringActive = false;
      this.emit();
      this.notifyExhausted();
      return;
    }
    this.emit();
  }

  resetPrototypeSession(initialBalance = 120): void {
    this.balance = Math.max(0, initialBalance);
    this.activePlaytimeSeconds = 0;
    this.isMeteringActive = false;
    this.lastNotifiedSecond = -1;
    this.lastNotifiedWholeCoins = Math.floor(this.balance * 10) / 10;
    this.emit();
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private notifyExhausted(): void {
    for (const cb of this.exhaustedCallbacks) {
      cb();
    }
  }
}

export function formatPlaytime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
