import { SoundEngine } from '../audio/soundEngine';
import {
  DifficultyStage,
  EngineCallbacks,
  GamePhase,
  GameSnapshot,
  LaneIndex,
  ObstacleKind,
} from '../types';
import { ObjectPool, Poolable } from './ObjectPool';
import { ObstacleSpawner } from './ObstacleSpawner';
import { PLAYER_Z, RoadRenderer, Z_MAX } from './RoadRenderer';
import { drawEnergyCell, drawNuraAuto, drawObstacle } from './SpriteRenderer';

const BEST_SCORE_KEY = 'nura_traffic_dash_best_score';
const TOUCH_PREF_KEY = 'nura_traffic_dash_touch_buttons';

interface ObstacleEntity extends Poolable {
  kind: ObstacleKind;
  lane: LaneIndex;
  z: number;
  halfZ: number;
  halfLaneWidth: number;
  ownSpeedFactor: number;
  variant: number;
  avoidedCounted: boolean;
  hitPlayer: boolean;
}

interface CollectibleEntity extends Poolable {
  lane: LaneIndex;
  z: number;
  collected: boolean;
}

interface ParticleEntity extends Poolable {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface FloatingTextEntity extends Poolable {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

/**
 * High-performance 60 FPS HTML5 Canvas Game Engine for NURA Traffic Dash.
 * Completely decoupled from React state: emits throttled snapshots only when HUD data changes.
 */
export class TrafficDashEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  readonly sound: SoundEngine;

  private roadRenderer = new RoadRenderer();
  private spawner = new ObstacleSpawner();

  private obstaclePool: ObjectPool<ObstacleEntity>;
  private collectiblePool: ObjectPool<CollectibleEntity>;
  private particlePool: ObjectPool<ParticleEntity>;
  private floatingTextPool: ObjectPool<FloatingTextEntity>;

  // Viewport logical dimensions
  private width = 390;
  private height = 760;

  // Game Loop
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  // Game State
  private phase: GamePhase = 'start';
  private targetLane: LaneIndex = 1;
  private playerLaneFloat = 1;
  private playerTilt = 0;

  private score = 0;
  private distanceMeters = 0;
  private energyCells = 0;
  private obstaclesAvoided = 0;
  private lives = 3;
  private readonly maxLives = 3;
  private bestScore = 0;
  private isNewBest = false;

  private stage: DifficultyStage = 1;
  private currentSpeed = 28;
  private spawnDistanceAccum = 0;
  private nextSpawnGap = 24;

  private invulnTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitFlashAlpha = 0;
  private stageBannerTimer = 0;

  private touchControlsEnabled = true;
  private lastHudEmitTime = 0;
  private lastEmittedScore = -1;
  private lastEmittedDist = -1;
  private lastEmittedLives = -1;
  private lastEmittedCells = -1;
  private lastEmittedStage: DifficultyStage = 1;
  private lastEmittedInvuln = false;

  // Reusable scratch list to avoid per-frame array allocations during render sorting
  private renderQueue: Array<
    | { type: 'obstacle'; z: number; obs: ObstacleEntity }
    | { type: 'cell'; z: number; cell: CollectibleEntity }
  > = [];

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    this.bestScore = this.loadBestScore();
    this.touchControlsEnabled = this.loadTouchPref();

    this.obstaclePool = new ObjectPool<ObstacleEntity>(32, () => ({
      active: false,
      kind: 'car',
      lane: 1,
      z: 0,
      halfZ: 2.5,
      halfLaneWidth: 0.32,
      ownSpeedFactor: 0,
      variant: 0,
      avoidedCounted: false,
      hitPlayer: false,
    }));

    this.collectiblePool = new ObjectPool<CollectibleEntity>(24, () => ({
      active: false,
      lane: 1,
      z: 0,
      collected: false,
    }));

    this.particlePool = new ObjectPool<ParticleEntity>(64, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      radius: 3,
      color: '#10b981',
    }));

    this.floatingTextPool = new ObjectPool<FloatingTextEntity>(12, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      life: 0,
      maxLife: 0.85,
      text: '+1',
      color: '#34d399',
    }));

    this.roadRenderer.reset();
    this.emitSnapshot(true);
  }

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(BEST_SCORE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
      // Ignore storage failures
    }
  }

  private loadTouchPref(): boolean {
    try {
      const raw = localStorage.getItem(TOUCH_PREF_KEY);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  }

  setTouchControlsEnabled(enabled: boolean): void {
    this.touchControlsEnabled = enabled;
    try {
      localStorage.setItem(TOUCH_PREF_KEY, String(enabled));
    } catch {
      // Ignore
    }
    this.emitSnapshot(true);
  }

  toggleSound(): boolean {
    const next = !this.sound.isEnabled();
    this.sound.setEnabled(next);
    if (next && this.phase === 'playing') {
      this.sound.startEngineHum();
    }
    this.emitSnapshot(true);
    return next;
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  startNewGame(): void {
    this.sound.unlock();
    this.sound.playTap();

    this.resetWorldState();
    this.setPhase('playing');
    this.sound.startEngineHum();
    this.startLoop();
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.sound.stopEngineHum();
    this.setPhase('paused');
    this.stopLoop();
    this.render();
  }

  resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.sound.unlock();
    this.sound.playTap();
    this.setPhase('playing');
    this.sound.startEngineHum();
    this.lastTimestamp = 0;
    this.startLoop();
  }

  handleBalanceExhausted(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.sound.stopEngineHum();
    this.setPhase('coins_exhausted');
    this.stopLoop();
    this.render();
  }

  returnToStart(): void {
    this.sound.stopEngineHum();
    this.stopLoop();
    this.resetWorldState();
    this.setPhase('start');
    this.render();
  }

  moveLeft(): void {
    if (this.phase !== 'playing') return;
    if (this.targetLane > 0) {
      this.targetLane = (this.targetLane - 1) as LaneIndex;
      this.playerTilt = -0.22;
      this.sound.playSwipe();
    }
  }

  moveRight(): void {
    if (this.phase !== 'playing') return;
    if (this.targetLane < 2) {
      this.targetLane = (this.targetLane + 1) as LaneIndex;
      this.playerTilt = 0.22;
      this.sound.playSwipe();
    }
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  /**
   * Deterministic step method exposed for unit testing game physics & collisions.
   */
  stepForTest(dt: number): void {
    this.update(dt);
  }

  /**
   * Expose snapshot for inspection/testing without needing DOM events.
   */
  getSnapshot(): GameSnapshot {
    return {
      phase: this.phase,
      score: Math.floor(this.score),
      distanceMeters: Math.floor(this.distanceMeters),
      energyCells: this.energyCells,
      obstaclesAvoided: this.obstaclesAvoided,
      lives: this.lives,
      maxLives: this.maxLives,
      bestScore: this.bestScore,
      isNewBest: this.isNewBest,
      stage: this.stage,
      stageLabel: this.spawner.getStageLabel(this.stage),
      speedKmh: Math.round(this.currentSpeed * 1.35),
      isInvulnerable: this.invulnTimer > 0,
      stageBannerTimer: this.stageBannerTimer,
      soundEnabled: this.sound.isEnabled(),
      touchControlsEnabled: this.touchControlsEnabled,
    };
  }

  private resetWorldState(): void {
    this.obstaclePool.releaseAll();
    this.collectiblePool.releaseAll();
    this.particlePool.releaseAll();
    this.floatingTextPool.releaseAll();
    this.roadRenderer.reset();
    this.spawner.reset();

    this.targetLane = 1;
    this.playerLaneFloat = 1;
    this.playerTilt = 0;

    this.score = 0;
    this.distanceMeters = 0;
    this.energyCells = 0;
    this.obstaclesAvoided = 0;
    this.lives = this.maxLives;
    this.isNewBest = false;

    this.stage = 1;
    this.currentSpeed = 28;
    this.spawnDistanceAccum = 0;
    this.nextSpawnGap = 22;

    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitFlashAlpha = 0;
    this.stageBannerTimer = 2.0;

    this.lastTimestamp = 0;
    this.lastEmittedScore = -1;
    this.emitSnapshot(true);
  }

  private setPhase(next: GamePhase): void {
    this.phase = next;
    this.callbacks.onPhaseChange?.(next);
    this.emitSnapshot(true);
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = (timestamp: number) => {
      if (this.phase !== 'playing') {
        this.rafId = null;
        return;
      }

      if (this.lastTimestamp === 0) {
        this.lastTimestamp = timestamp;
      }
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;

      // Clamp delta-time so background tab switches or GC spikes never cause teleporting
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();

      if (this.phase === 'playing') {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTimestamp = 0;
  }

  private update(dt: number): void {
    if (this.phase !== 'playing') return;
    this.elapsedTime += dt;

    // Report active gameplay delta to Energy Coin session service ONLY while playing
    this.callbacks.onActiveTimeDelta(dt);
    if (this.phase !== 'playing') return;

    // Gradual speed progression
    const targetSpeed = this.spawner.getTargetSpeed(this.distanceMeters);
    this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(1, dt * 1.8);
    this.sound.updateEngineHum((this.currentSpeed - 28) / 30);

    // Distance & score accumulation (1 distance point per 8 meters + 1 per Energy Cell)
    const distDelta = this.currentSpeed * dt * 0.72;
    this.distanceMeters += distDelta;
    this.score = Math.floor(this.distanceMeters / 8) + this.energyCells;

    // Stage transition check
    const nextStage = this.spawner.getStageForDistance(this.distanceMeters);
    if (nextStage !== this.stage) {
      this.stage = nextStage;
      this.stageBannerTimer = 2.4;
      this.sound.playStageUp();
    }

    if (this.stageBannerTimer > 0) {
      this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
    }

    // Smooth responsive lane transition (exponential interpolation)
    const laneDiff = this.targetLane - this.playerLaneFloat;
    this.playerLaneFloat += laneDiff * Math.min(1, dt * 15);
    if (Math.abs(laneDiff) < 0.004) {
      this.playerLaneFloat = this.targetLane;
    }
    const desiredTilt = Math.max(-0.24, Math.min(0.24, laneDiff * 0.34));
    this.playerTilt += (desiredTilt - this.playerTilt) * Math.min(1, dt * 14);

    // Invulnerability & hit feedback timers
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.hitFlashAlpha > 0) {
      this.hitFlashAlpha = Math.max(0, this.hitFlashAlpha - dt * 2.5);
    }

    // Road & roadside props
    this.roadRenderer.update(dt, this.currentSpeed);

    // Spawn waves
    this.spawnDistanceAccum += this.currentSpeed * dt;
    if (this.spawnDistanceAccum >= this.nextSpawnGap) {
      this.spawnDistanceAccum = 0;
      const wave = this.spawner.generateWave(this.distanceMeters, this.currentSpeed);
      this.nextSpawnGap = wave.nextDistanceGap;

      for (const obsSpec of wave.obstacles) {
        const obs = this.obstaclePool.acquire();
        if (obs) {
          obs.kind = obsSpec.spec.kind;
          obs.lane = obsSpec.lane;
          obs.z = Z_MAX - 1;
          obs.halfZ = obsSpec.spec.halfZ;
          obs.halfLaneWidth = obsSpec.spec.halfLaneWidth;
          obs.ownSpeedFactor = obsSpec.spec.ownSpeedFactor;
          obs.variant = obsSpec.variant;
          obs.avoidedCounted = false;
          obs.hitPlayer = false;
        }
      }

      for (const cellLane of wave.energyCellLanes) {
        const cell = this.collectiblePool.acquire();
        if (cell) {
          cell.lane = cellLane;
          cell.z = Z_MAX - 1;
          cell.collected = false;
        }
      }
    }

    // Update obstacles
    const obsItems = this.obstaclePool.items;
    for (let i = 0; i < obsItems.length; i++) {
      const obs = obsItems[i];
      if (!obs.active) continue;

      const relSpeed = this.currentSpeed * (1 - obs.ownSpeedFactor);
      obs.z -= relSpeed * dt;

      if (obs.z < -6) {
        obs.active = false;
      }
    }

    // Enforce fairness invariants:
    // 1) No same-lane clipping
    // 2) Never allow obstacles in all 3 lanes to occupy the same longitudinal window
    this.enforceFairSpacing();

    // Collision detection for obstacles & avoidance tracking
    const playerHalfZ = 1.9;
    const playerHalfLane = 0.25;

    for (let i = 0; i < obsItems.length; i++) {
      const obs = obsItems[i];
      if (!obs.active) continue;

      if (!obs.avoidedCounted && obs.z < PLAYER_Z - obs.halfZ - playerHalfZ) {
        obs.avoidedCounted = true;
        if (!obs.hitPlayer) {
          this.obstaclesAvoided++;
        }
      }

      if (
        !obs.hitPlayer &&
        this.invulnTimer <= 0 &&
        Math.abs(obs.z - PLAYER_Z) < playerHalfZ + obs.halfZ &&
        Math.abs(this.playerLaneFloat - obs.lane) < playerHalfLane + obs.halfLaneWidth
      ) {
        obs.hitPlayer = true;
        this.handleObstacleCollision(obs);
        if (this.phase !== 'playing') return;
      }
    }

    // Update & collect Energy Cells
    const cellItems = this.collectiblePool.items;
    for (let i = 0; i < cellItems.length; i++) {
      const cell = cellItems[i];
      if (!cell.active) continue;

      cell.z -= this.currentSpeed * dt;
      if (cell.z < -5) {
        cell.active = false;
        continue;
      }

      if (
        !cell.collected &&
        Math.abs(cell.z - PLAYER_Z) < 3.2 &&
        Math.abs(this.playerLaneFloat - cell.lane) < 0.44
      ) {
        cell.collected = true;
        cell.active = false;
        this.handleCollectEnergyCell(cell);
      }
    }

    // Update particles
    const particles = this.particlePool.items;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }

    // Update floating +1 texts
    const texts = this.floatingTextPool.items;
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }

    this.emitSnapshot(false);
  }

  private enforceFairSpacing(): void {
    const items = this.obstaclePool.items;
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      if (!a.active) continue;
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j];
        if (!b.active) continue;
        if (a.lane === b.lane) {
          const minSep = a.halfZ + b.halfZ + 4;
          if (Math.abs(a.z - b.z) < minSep) {
            if (a.z >= b.z) {
              a.z = b.z + minSep;
            } else {
              b.z = a.z + minSep;
            }
          }
        }
      }
    }

    // Check if any obstacle in lane 0, 1, 2 form a 3-lane wall within an 11-unit window
    for (let i = 0; i < items.length; i++) {
      const lead = items[i];
      if (!lead.active) continue;

      let seenLane0 = lead.lane === 0 ? lead : null;
      let seenLane1 = lead.lane === 1 ? lead : null;
      let seenLane2 = lead.lane === 2 ? lead : null;

      for (let j = 0; j < items.length; j++) {
        const other = items[j];
        if (!other.active || other === lead) continue;
        if (Math.abs(other.z - lead.z) < 11) {
          if (other.lane === 0 && !seenLane0) seenLane0 = other;
          if (other.lane === 1 && !seenLane1) seenLane1 = other;
          if (other.lane === 2 && !seenLane2) seenLane2 = other;
        }
      }

      if (seenLane0 && seenLane1 && seenLane2) {
        // Push the furthest-back obstacle back by 13 units so a clear path opens
        let back = seenLane0;
        if (seenLane1.z > back.z) back = seenLane1;
        if (seenLane2.z > back.z) back = seenLane2;
        back.z += 13;
      }
    }
  }

  private handleObstacleCollision(obs: ObstacleEntity): void {
    this.lives = Math.max(0, this.lives - 1);
    this.invulnTimer = 1.65;
    this.shakeTimer = 0.32;
    this.shakeIntensity = 9;
    this.hitFlashAlpha = 0.42;

    const pt = this.roadRenderer.project(PLAYER_Z, this.width, this.height, 0);
    const sx = this.roadRenderer.laneToX(obs.lane, pt);
    this.spawnBurst(sx, pt.y - 24 * pt.scale, '#ef4444', '#fbbf24', 16);
    this.spawnFloatingText(sx, pt.y - 46 * pt.scale, '-1 LIFE', '#f87171');

    this.sound.playCollision();

    if (this.lives <= 0) {
      this.score = Math.floor(this.distanceMeters / 8) + this.energyCells;
      if (this.score > this.bestScore) {
        this.bestScore = Math.floor(this.score);
        this.isNewBest = true;
        this.saveBestScore(this.bestScore);
      }
      this.sound.playGameOver();
      this.setPhase('gameover');
      this.stopLoop();
      this.render();
    } else {
      this.emitSnapshot(true);
    }
  }

  private handleCollectEnergyCell(cell: CollectibleEntity): void {
    this.energyCells += 1;
    this.score = Math.floor(this.distanceMeters / 8) + this.energyCells;

    const pt = this.roadRenderer.project(cell.z, this.width, this.height, 0);
    const sx = this.roadRenderer.laneToX(cell.lane, pt);
    this.spawnBurst(sx, pt.y - 18 * pt.scale, '#10b981', '#a7f3d0', 12);
    this.spawnFloatingText(sx, pt.y - 42 * pt.scale, '+1', '#34d399');

    this.sound.playCollect();
    this.emitSnapshot(true);
  }

  private spawnBurst(
    x: number,
    y: number,
    primaryColor: string,
    secondaryColor: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particlePool.acquire();
      if (!p) break;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 130;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 50;
      p.maxLife = 0.35 + Math.random() * 0.2;
      p.life = p.maxLife;
      p.radius = 2.5 + Math.random() * 3;
      p.color = i % 2 === 0 ? primaryColor : secondaryColor;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const ft = this.floatingTextPool.acquire();
    if (!ft) return;
    ft.x = x;
    ft.y = y;
    ft.vy = -58;
    ft.maxLife = 0.85;
    ft.life = ft.maxLife;
    ft.text = text;
    ft.color = color;
  }

  private emitSnapshot(force: boolean): void {
    const intScore = Math.floor(this.score);
    const intDist = Math.floor(this.distanceMeters);
    const isInvuln = this.invulnTimer > 0;

    if (!force) {
      const now = this.elapsedTime;
      const discreteChanged =
        intScore !== this.lastEmittedScore ||
        this.lives !== this.lastEmittedLives ||
        this.energyCells !== this.lastEmittedCells ||
        this.stage !== this.lastEmittedStage ||
        isInvuln !== this.lastEmittedInvuln;

      if (!discreteChanged && now - this.lastHudEmitTime < 0.1 && intDist === this.lastEmittedDist) {
        return;
      }
      if (!discreteChanged && now - this.lastHudEmitTime < 0.1) {
        return;
      }
    }

    this.lastHudEmitTime = this.elapsedTime;
    this.lastEmittedScore = intScore;
    this.lastEmittedDist = intDist;
    this.lastEmittedLives = this.lives;
    this.lastEmittedCells = this.energyCells;
    this.lastEmittedStage = this.stage;
    this.lastEmittedInvuln = isInvuln;

    this.callbacks.onSnapshot(this.getSnapshot());
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;

    const shakeFactor = this.shakeTimer > 0 ? this.shakeTimer / 0.32 : 0;
    const shakeX = shakeFactor > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity * shakeFactor : 0;
    const shakeY = shakeFactor > 0 ? (Math.random() - 0.5) * 1.4 * this.shakeIntensity * shakeFactor : 0;

    // 1. Chennai Road & Skyline
    this.roadRenderer.renderBackground(ctx, w, h, shakeX, shakeY);

    // 2. Roadside props (trees, streetlights, Chennai shops, bus stops, signboards)
    this.roadRenderer.renderProps(ctx, w, h, shakeX);

    // 3. Collect & sort obstacles + energy cells far-to-near for crisp perspective depth
    this.renderQueue.length = 0;

    const obsItems = this.obstaclePool.items;
    for (let i = 0; i < obsItems.length; i++) {
      const obs = obsItems[i];
      if (obs.active && obs.z <= Z_MAX) {
        this.renderQueue.push({ type: 'obstacle', z: obs.z, obs });
      }
    }

    const cellItems = this.collectiblePool.items;
    for (let i = 0; i < cellItems.length; i++) {
      const cell = cellItems[i];
      if (cell.active && cell.z <= Z_MAX) {
        this.renderQueue.push({ type: 'cell', z: cell.z, cell });
      }
    }

    this.renderQueue.sort((a, b) => b.z - a.z);

    // Draw entities behind the player first, then player, then anything nearer than PLAYER_Z
    let playerDrawn = false;
    for (let i = 0; i < this.renderQueue.length; i++) {
      const item = this.renderQueue[i];
      if (!playerDrawn && item.z < PLAYER_Z) {
        this.renderPlayer(ctx, w, h, shakeX);
        playerDrawn = true;
      }

      const pt = this.roadRenderer.project(item.z, w, h, shakeX);
      if (item.type === 'obstacle') {
        const sx = this.roadRenderer.laneToX(item.obs.lane, pt);
        drawObstacle(ctx, item.obs.kind, sx, pt.y, pt.scale, item.obs.variant, this.elapsedTime);
      } else {
        const sx = this.roadRenderer.laneToX(item.cell.lane, pt);
        drawEnergyCell(ctx, sx, pt.y, pt.scale, this.elapsedTime);
      }
    }

    if (!playerDrawn) {
      this.renderPlayer(ctx, w, h, shakeX);
    }

    // 4. Subtle speed lines in Stage 2 / 3
    if (this.stage >= 2 && this.phase === 'playing') {
      this.renderSpeedLines(ctx, w, h);
    }

    // 5. Particles
    const particles = this.particlePool.items;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. Floating +1 / feedback popups
    const texts = this.floatingTextPool.items;
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i];
      if (!t.active) continue;
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 20px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#04120d';
      ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // 7. Collision impact flash
    if (this.hitFlashAlpha > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${this.hitFlashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private renderPlayer(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    shakeX: number
  ): void {
    const pt = this.roadRenderer.project(PLAYER_Z, w, h, shakeX);
    const px = this.roadRenderer.laneToX(this.playerLaneFloat, pt);
    const bobOffset =
      this.phase === 'playing' ? Math.sin(this.elapsedTime * 18) * 1.4 : 0;

    drawNuraAuto(ctx, {
      x: px,
      y: pt.y,
      scale: pt.scale,
      tiltRad: this.playerTilt,
      bobOffset,
      invulnTimer: this.invulnTimer,
      time: this.elapsedTime,
    });
  }

  private renderSpeedLines(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const count = this.stage === 3 ? 6 : 3;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side === -1 ? 14 + (i * 11) % 35 : w - 14 - ((i * 13) % 35);
      const yOffset = ((this.elapsedTime * 680 + i * 137) % (h * 0.65)) + h * 0.26;
      ctx.beginPath();
      ctx.moveTo(x, yOffset);
      ctx.lineTo(x, yOffset + 32);
      ctx.stroke();
    }
  }

  dispose(): void {
    this.stopLoop();
    this.sound.dispose();
  }
}
