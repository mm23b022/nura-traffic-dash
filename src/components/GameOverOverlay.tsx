import React from 'react';
import { Award, Home, RotateCcw, ShieldCheck, Trophy, Zap } from 'lucide-react';
import { GameSnapshot } from '../game/types';

interface GameOverOverlayProps {
  snapshot: GameSnapshot;
  coinsExhausted?: boolean;
  onPlayAgain: () => void;
  onBackToPlayZone: () => void;
}

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  snapshot,
  coinsExhausted = false,
  onPlayAgain,
  onBackToPlayZone,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={coinsExhausted ? 'Energy Coins Exhausted' : 'Game Over'}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 35,
        background: 'rgba(4, 11, 8, 0.86)',
        backdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        className="modal-enter"
        style={{
          width: '100%',
          maxWidth: 350,
          background: 'linear-gradient(170deg, #0e291f 0%, #06130e 100%)',
          border: '1px solid rgba(52, 211, 153, 0.3)',
          borderRadius: 24,
          padding: '22px 20px',
          textAlign: 'center',
          boxShadow: '0 24px 54px rgba(0, 0, 0, 0.72)',
        }}
      >
        {snapshot.isNewBest && !coinsExhausted && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              background: 'rgba(251, 191, 36, 0.2)',
              border: '1px solid rgba(251, 191, 36, 0.5)',
              color: '#fde68a',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.07em',
              marginBottom: 8,
            }}
          >
            <Trophy size={13} color="#fbbf24" />
            NEW HIGH SCORE!
          </div>
        )}

        <h2
          style={{
            margin: '0 0 4px',
            fontSize: 26,
            fontWeight: 900,
            color: coinsExhausted ? '#fde68a' : '#ffffff',
          }}
        >
          {coinsExhausted ? 'Energy Coins Exhausted' : 'Ride Complete!'}
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#94a3b8' }}>
          {coinsExhausted
            ? 'Your NURA Energy Coin balance reached 0. Top up via NURA rides in Play Zone to continue.'
            : 'Great run through Chennai traffic!'}
        </p>

        {/* Final Score Hero */}
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(52, 211, 153, 0.28)',
            borderRadius: 18,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#6ee7b7',
              textTransform: 'uppercase',
            }}
          >
            Final Score
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>
            {snapshot.score}
          </div>
        </div>

        {/* Metrics Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 14,
              padding: '10px 10px',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>Distance</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#f8fafc', marginTop: 2 }}>
              {snapshot.distanceMeters} m
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 14,
              padding: '10px 10px',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: '#6ee7b7',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Zap size={11} /> Energy Cells
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#34d399', marginTop: 2 }}>
              {snapshot.energyCells}
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 14,
              padding: '10px 10px',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: '#94a3b8',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <ShieldCheck size={11} /> Avoided
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#f8fafc', marginTop: 2 }}>
              {snapshot.obstaclesAvoided}
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 14,
              padding: '10px 10px',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: '#fde68a',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Award size={11} /> Best Score
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fbbf24', marginTop: 2 }}>
              {snapshot.bestScore}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!coinsExhausted && (
            <button
              type="button"
              onClick={onPlayAgain}
              style={{
                height: 48,
                borderRadius: 14,
                border: 'none',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#03150e',
                fontWeight: 800,
                fontSize: 15,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={17} />
              Play Again
            </button>
          )}

          <button
            type="button"
            onClick={onBackToPlayZone}
            style={{
              height: 46,
              borderRadius: 14,
              border: coinsExhausted ? 'none' : '1px solid rgba(255,255,255,0.16)',
              background: coinsExhausted
                ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                : 'rgba(255,255,255,0.06)',
              color: coinsExhausted ? '#03150e' : '#e2e8f0',
              fontWeight: 700,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <Home size={16} />
            Back to NURA Play Zone
          </button>
        </div>
      </div>
    </div>
  );
};
