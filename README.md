# NURA Traffic Dash — NURA Play Zone

**Tagline:** *Dodge the traffic. Collect the energy. Keep moving!*

A polished, 60 FPS portrait mobile arcade game built for **NURA Electric Mobility** and designed as a self-contained, embeddable module inside **NURA Play Zone**.

---

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL (e.g. `http://localhost:5173`) in your browser or mobile device.

### Tests & Production Build

```bash
npm test       # Run Vitest unit tests (spawner fairness, engine lifecycle, Energy Coin metering)
npm run build  # Type-check with TypeScript and build production bundle
```

---

## Architecture & File Structure

```text
src/
├── App.tsx                         # Mobile portrait frame host
├── playzone/
│   └── NuraPlayZone.tsx            # NURA Play Zone hub & QA session controls
├── services/
│   ├── energyCoinService.ts        # EnergyCoinSessionAdapter interface + MockEnergyCoinSessionAdapter
│   └── __tests__/
│       └── energyCoinService.test.ts
├── components/
│   ├── TrafficDashGame.tsx         # Self-contained embeddable game module (controls, lifecycle, overlays)
│   ├── GameHud.tsx                 # Non-intrusive top HUD (Score, Distance, Cells, Lives, Pause, Session)
│   ├── NuraAutoPreview.tsx         # Animated canvas preview of the NURA electric auto
│   ├── HowToPlayModal.tsx          # Visual swipe-left / swipe-right tutorial modal
│   ├── PauseOverlay.tsx            # Pause screen (Resume, Restart, Sound, Touch Buttons, Exit)
│   └── GameOverOverlay.tsx         # Animated Game Over / Coins Exhausted summary
└── game/
    ├── types.ts                    # Shared immutable snapshots & game state types
    ├── audio/
    │   └── soundEngine.ts          # Procedural Web Audio synthesizer (no external audio assets)
    ├── engine/
    │   ├── ObjectPool.ts           # Zero-allocation object pools
    │   ├── RoadRenderer.ts         # Pseudo-3D Chennai road, skyline, shops, trees, MTC bus stops & signs
    │   ├── SpriteRenderer.ts       # NURA electric auto, 7 traffic/road obstacles & Energy Cells
    │   ├── ObstacleSpawner.ts      # 3-stage difficulty ramp & guaranteed-fair wave generator
    │   └── TrafficDashEngine.ts    # Decoupled requestAnimationFrame + delta-time game engine
    └── __tests__/
        ├── spawner.test.ts
        └── engine.test.ts
```

---

## Gameplay & Performance Highlights

- **Decoupled 60 FPS Canvas Engine:** `TrafficDashEngine` runs independently of React state via `requestAnimationFrame` and clamped `deltaTime`. React UI only updates when discrete HUD values change.
- **Zero-Allocation Object Pooling:** Obstacles, Energy Cells, particles, and floating `+1` score popups reuse pre-allocated pools to prevent GC stutters on mid/low-end Android devices.
- **Guaranteed Fair Spawner:** Across Stages 1–3, waves never block all three lanes simultaneously, and longitudinal separation invariants prevent moving vehicles and static hazards from merging into an unavoidable wall.
- **Responsive Mobile Controls:** Low-latency swipe left/right anywhere on the road (`touch-action: none` prevents page scrolling), optional bottom Left/Right accessibility touch buttons, and Arrow/A/D keyboard shortcuts.
- **Safe Background Handling:** Automatically pauses gameplay, audio, and session metering on `visibilitychange` or `window.blur`.

---

## Integrating the NURA Energy Coin Session Service

`TrafficDashGame` accepts any implementation of `EnergyCoinSessionAdapter` (defined in `src/services/energyCoinService.ts`):

```ts
export interface EnergyCoinSessionAdapter {
  getSnapshot(): EnergyCoinSessionSnapshot;
  subscribe(listener: EnergyCoinListener): () => void;
  beginActiveGameplay(gameId: string): void;
  pauseActiveGameplay(): void;
  recordActiveTime(deltaSeconds: number): void;
  configureRate(config: EnergyCoinSessionConfig): void;
  onBalanceExhausted(callback: () => void): () => void;
}
```

### Production Backend Integration Steps

1. **Replace `MockEnergyCoinSessionAdapter` with a `BackendEnergyCoinSessionAdapter`:**
   - Initialize the customer's available Energy Coin balance and approved `coinsPerMinute` rate from your authenticated NURA Play Zone session API.
   - Do **not** hardcode or invent a deduction rate in frontend code; read `coinsPerMinute` from the server session payload.
2. **Server-Side Metering & Wallet Validation:**
   - Have `beginActiveGameplay(gameId)`, periodic heartbeats inside `recordActiveTime(deltaSeconds)`, and `pauseActiveGameplay()` sync active gameplay heartbeats to the NURA backend.
   - Perform authoritative Energy Coin deductions server-side so client tampering cannot alter real customer wallet balances or cash-conversion values.
3. **Compliance Separation:**
   - In-game **Energy Cells** are strictly gameplay collectibles (`+1` arcade score) and must never mint redeemable NURA Energy Coins or modify wallet value.
   - When `onBalanceExhausted` fires, `TrafficDashGame` immediately halts active gameplay and displays the Play Zone return screen.
