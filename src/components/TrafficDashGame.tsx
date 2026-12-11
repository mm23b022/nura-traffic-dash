import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Coins,
  HelpCircle,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TrafficDashEngine } from '../game/engine/TrafficDashEngine';
import { GamePhase, GameSnapshot } from '../game/types';
import {
  EnergyCoinSessionAdapter,
  EnergyCoinSessionSnapshot,
  formatPlaytime,
} from '../services/energyCoinService';
import { GameHud } from './GameHud';
import { GameOverOverlay } from './GameOverOverlay';
import { HowToPlayModal } from './HowToPlayModal';
import { NuraAutoPreview } from './NuraAutoPreview';
import { PauseOverlay } from './PauseOverlay';

export const NURA_TRAFFIC_DASH_GAME_ID = 'nura-traffic-dash';

export interface TrafficDashGameProps {
  coinService: EnergyCoinSessionAdapter;
  onExitToPlayZone: () => void;
}

const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: 'start',
  score: 0,
  distanceMeters: 0,
  energyCells: 0,
  obstaclesAvoided: 0,
  lives: 3,
  maxLives: 3,
  bestScore: 0,
  isNewBest: false,
  stage: 1,
  stageLabel: 'Stage 1 · Beginner',
  speedKmh: 38,
  isInvulnerable: false,
  stageBannerTimer: 0,
  soundEnabled: true,
  touchControlsEnabled: true,
};

export const TrafficDashGame: React.FC<TrafficDashGameProps> = ({
  coinService,
  onExitToPlayZone,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TrafficDashEngine | null>(null);

  // Swipe tracking refs (zero React state churn during touch gestures)
  const swipeStartXRef = useRef<number | null>(null);
  const swipeStartYRef = useRef<number | null>(null);
  const swipeConsumedRef = useRef<boolean>(false);

  const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [coinSession, setCoinSession] = useState<EnergyCoinSessionSnapshot>(() =>
    coinService.getSnapshot()
  );
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // Subscribe to Energy Coin session service
  useEffect(() => {
    const unsubSnapshot = coinService.subscribe(setCoinSession);
    const unsubExhausted = coinService.onBalanceExhausted(() => {
      engineRef.current?.handleBalanceExhausted();
    });
    return () => {
      unsubSnapshot();
      unsubExhausted();
    };
  }, [coinService]);

  // Initialize decoupled Canvas game engine & lifecycle listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new TrafficDashEngine(canvas, {
      onSnapshot: (next) => setSnapshot(next),
      onActiveTimeDelta: (dt) => coinService.recordActiveTime(dt),
      onPhaseChange: (phase: GamePhase) => {
        if (phase === 'playing') {
          coinService.beginActiveGameplay(NURA_TRAFFIC_DASH_GAME_ID);
        } else {
          coinService.pauseActiveGameplay();
        }
      },
    });
    engineRef.current = engine;
    setSnapshot(engine.getSnapshot());

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      engine.resize(rect.width, rect.height);
    };
    syncSize();

    const resizeObserver = new ResizeObserver(() => syncSize());
    resizeObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden && engine.getPhase() === 'playing') {
        engine.pauseGame();
      }
    };

    const handleWindowBlur = () => {
      if (engine.getPhase() === 'playing') {
        engine.pauseGame();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const phase = engine.getPhase();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (phase === 'playing') {
          e.preventDefault();
          engine.moveLeft();
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (phase === 'playing') {
          e.preventDefault();
          engine.moveRight();
        }
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (phase === 'playing') {
          e.preventDefault();
          engine.pauseGame();
        } else if (phase === 'paused') {
          e.preventDefault();
          engine.resumeGame();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleKeyDown);
      coinService.pauseActiveGameplay();
      engine.dispose();
      engineRef.current = null;
    };
  }, [coinService]);

  const handleStartPlay = useCallback(() => {
    const snap = coinService.getSnapshot();
    if (!snap.hasBalance) {
      engineRef.current?.handleBalanceExhausted();
      return;
    }
    engineRef.current?.startNewGame();
  }, [coinService]);

  const handlePause = useCallback(() => {
    engineRef.current?.sound.playTap();
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    const snap = coinService.getSnapshot();
    if (!snap.hasBalance) {
      engineRef.current?.handleBalanceExhausted();
      return;
    }
    engineRef.current?.resumeGame();
  }, [coinService]);

  const handleRestart = useCallback(() => {
    const snap = coinService.getSnapshot();
    if (!snap.hasBalance) {
      engineRef.current?.handleBalanceExhausted();
      return;
    }
    engineRef.current?.startNewGame();
  }, [coinService]);

  const handleToggleSound = useCallback(() => {
    engineRef.current?.toggleSound();
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.sound.playTap();
    engineRef.current.setTouchControlsEnabled(!engineRef.current.getSnapshot().touchControlsEnabled);
  }, []);

  const handleExit = useCallback(() => {
    engineRef.current?.sound.playTap();
    coinService.pauseActiveGameplay();
    engineRef.current?.returnToStart();
    onExitToPlayZone();
  }, [coinService, onExitToPlayZone]);

  // Low-latency swipe gesture handlers on the game canvas
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (engineRef.current?.getPhase() !== 'playing') return;
    swipeStartXRef.current = e.clientX;
    swipeStartYRef.current = e.clientY;
    swipeConsumedRef.current = false;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      engineRef.current?.getPhase() !== 'playing' ||
      swipeStartXRef.current === null ||
      swipeStartYRef.current === null ||
      swipeConsumedRef.current
    ) {
      return;
    }

    const dx = e.clientX - swipeStartXRef.current;
    const dy = e.clientY - swipeStartYRef.current;
    const threshold = 24;

    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 0.85) {
      if (dx < 0) {
        engineRef.current.moveLeft();
      } else {
        engineRef.current.moveRight();
      }
      swipeConsumedRef.current = true;
    }
  }, []);

  const handlePointerUp = useCallback(() => {
    swipeStartXRef.current = null;
    swipeStartYRef.current = null;
    swipeConsumedRef.current = false;
  }, []);

  const showStartScreen = snapshot.phase === 'start';
  const showGameplayHud =
    snapshot.phase === 'playing' ||
    snapshot.phase === 'paused' ||
    snapshot.phase === 'gameover' ||
    snapshot.phase === 'coins_exhausted';

  return (
    <div
      ref={containerRef}
      className="game-surface"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#06130e',
      }}
    >
      {/* Main 60 FPS Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          touchAction: 'none',
        }}
      />

      {/* Active Gameplay HUD */}
      {showGameplayHud && (
        <GameHud
          snapshot={snapshot}
          coinSession={coinSession}
          onPause={handlePause}
          onToggleSound={handleToggleSound}
        />
      )}

      {/* Optional Left & Right Accessibility Touch Controls */}
      {snapshot.phase === 'playing' && snapshot.touchControlsEnabled && (
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            left: 14,
            right: 14,
            zIndex: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={(e) => {
              e.stopPropagation();
              engineRef.current?.moveLeft();
            }}
            style={{
              pointerEvents: 'auto',
              width: 62,
              height: 62,
              borderRadius: 20,
              border: '1px solid rgba(52, 211, 153, 0.38)',
              background: 'rgba(6, 26, 19, 0.68)',
              color: '#a7f3d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
            }}
          >
            <ChevronLeft size={30} />
          </button>

          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={(e) => {
              e.stopPropagation();
              engineRef.current?.moveRight();
            }}
            style={{
              pointerEvents: 'auto',
              width: 62,
              height: 62,
              borderRadius: 20,
              border: '1px solid rgba(52, 211, 153, 0.38)',
              background: 'rgba(6, 26, 19, 0.68)',
              color: '#a7f3d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
            }}
          >
            <ChevronRight size={30} />
          </button>
        </div>
      )}

      {/* Start Screen Overlay */}
      {showStartScreen && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 25,
            background:
              'linear-gradient(180deg, rgba(4, 15, 11, 0.88) 0%, rgba(7, 27, 19, 0.92) 55%, rgba(4, 13, 9, 0.96) 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '16px 20px 26px',
          }}
        >
          {/* Top Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              onClick={handleExit}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.14)',
                background: 'rgba(255,255,255,0.06)',
                color: '#e2e8f0',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={15} />
              Play Zone
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={snapshot.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                border: '1px solid rgba(52, 211, 153, 0.28)',
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#6ee7b7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {snapshot.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>

          {/* Center Hero */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              marginTop: 6,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(52, 211, 153, 0.3)',
                color: '#6ee7b7',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.09em',
                marginBottom: 12,
              }}
            >
              NURA ELECTRIC MOBILITY
            </div>

            <h1
              style={{
                margin: 0,
                fontFamily: "'Space Grotesk', 'Outfit', sans-serif",
                fontSize: 34,
                fontWeight: 800,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                color: '#ffffff',
                textShadow: '0 4px 20px rgba(16, 185, 129, 0.3)',
              }}
            >
              NURA
              <span style={{ display: 'block', color: '#34d399' }}>TRAFFIC DASH</span>
            </h1>

            <p
              style={{
                margin: '10px 0 14px',
                fontSize: 14,
                fontWeight: 500,
                color: '#cbd5e1',
                maxWidth: 280,
                lineHeight: 1.4,
              }}
            >
              Dodge the traffic. Collect the energy. Keep moving!
            </p>

            {/* Animated Preview of NURA Auto */}
            <div className="float-slow" style={{ margin: '4px 0 8px' }}>
              <NuraAutoPreview />
            </div>

            {/* Concise Session Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                fontSize: 12,
                color: '#e2e8f0',
                fontWeight: 600,
              }}
            >
              <Coins size={14} color="#fbbf24" />
              <span>{Math.ceil(coinSession.balance)} Energy Coins</span>
              <span style={{ color: '#64748b' }}>|</span>
              <span>Session {formatPlaytime(coinSession.activePlaytimeSeconds)}</span>
              {snapshot.bestScore > 0 && (
                <>
                  <span style={{ color: '#64748b' }}>|</span>
                  <span style={{ color: '#6ee7b7' }}>Best {snapshot.bestScore}</span>
                </>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              onClick={handleStartPlay}
              disabled={!coinSession.hasBalance}
              className={coinSession.hasBalance ? 'btn-play-pulse' : undefined}
              style={{
                width: '100%',
                height: 56,
                borderRadius: 18,
                border: 'none',
                background: coinSession.hasBalance
                  ? 'linear-gradient(135deg, #34d399 0%, #10b981 55%, #059669 100%)'
                  : '#334155',
                color: coinSession.hasBalance ? '#03150e' : '#94a3b8',
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: '0.06em',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                cursor: coinSession.hasBalance ? 'pointer' : 'not-allowed',
              }}
            >
              <Play size={22} fill={coinSession.hasBalance ? '#03150e' : '#94a3b8'} />
              {coinSession.hasBalance ? 'PLAY' : 'NO ENERGY COINS'}
            </button>

            <button
              type="button"
              onClick={() => {
                engineRef.current?.sound.playTap();
                setShowHowToPlay(true);
              }}
              style={{
                alignSelf: 'center',
                padding: '9px 18px',
                borderRadius: 12,
                border: '1px solid rgba(52, 211, 153, 0.25)',
                background: 'rgba(16, 185, 129, 0.08)',
                color: '#a7f3d0',
                fontSize: 13.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <HelpCircle size={15} />
              How to Play
            </button>
          </div>
        </div>
      )}

      {/* How To Play Visual Modal */}
      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {/* Pause Screen */}
      {snapshot.phase === 'paused' && (
        <PauseOverlay
          soundEnabled={snapshot.soundEnabled}
          touchControlsEnabled={snapshot.touchControlsEnabled}
          coinSession={coinSession}
          onResume={handleResume}
          onRestart={handleRestart}
          onToggleSound={handleToggleSound}
          onToggleTouchControls={handleToggleTouchControls}
          onExitToPlayZone={handleExit}
        />
      )}

      {/* Game Over / Coins Exhausted Screen */}
      {(snapshot.phase === 'gameover' || snapshot.phase === 'coins_exhausted') && (
        <GameOverOverlay
          snapshot={snapshot}
          coinsExhausted={snapshot.phase === 'coins_exhausted'}
          onPlayAgain={handleRestart}
          onBackToPlayZone={handleExit}
        />
      )}
    </div>
  );
};
