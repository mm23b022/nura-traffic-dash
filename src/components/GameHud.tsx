import React from 'react';
import { Coins, Heart, Pause, Volume2, VolumeX, Zap } from 'lucide-react';
import { GameSnapshot } from '../game/types';
import { EnergyCoinSessionSnapshot, formatPlaytime } from '../services/energyCoinService';

interface GameHudProps {
  snapshot: GameSnapshot;
  coinSession: EnergyCoinSessionSnapshot;
  onPause: () => void;
  onToggleSound: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  snapshot,
  coinSession,
  onPause,
  onToggleSound,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 20,
        padding: '10px 12px 6px',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Top Row: NURA Branding, Lives, Controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'rgba(6, 19, 14, 0.8)',
            border: '1px solid rgba(52, 211, 153, 0.25)',
            borderRadius: 12,
            padding: '5px 10px',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 8px #10b981',
            }}
          />
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: '#ecfdf5',
            }}
          >
            NURA TRAFFIC DASH
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
          {/* Lives */}
          <div
            aria-label={`Lives remaining: ${snapshot.lives}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              background: 'rgba(6, 19, 14, 0.8)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 12,
              padding: '5px 8px',
            }}
          >
            {Array.from({ length: snapshot.maxLives }).map((_, i) => {
              const alive = i < snapshot.lives;
              return (
                <Heart
                  key={i}
                  size={15}
                  fill={alive ? '#ef4444' : 'transparent'}
                  color={alive ? '#f87171' : '#475569'}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={snapshot.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(6, 19, 14, 0.85)',
              color: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {snapshot.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} color="#94a3b8" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              border: '1px solid rgba(52, 211, 153, 0.35)',
              background: 'rgba(6, 36, 25, 0.9)',
              color: '#6ee7b7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Pause size={16} />
          </button>
        </div>
      </div>

      {/* Second Row: Compact Metrics Pill */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 6,
          background: 'rgba(6, 19, 14, 0.78)',
          border: '1px solid rgba(52, 211, 153, 0.2)',
          borderRadius: 14,
          padding: '6px 10px',
        }}
      >
        <div>
          <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em' }}>
            SCORE
          </div>
          <div
            key={snapshot.score}
            className="score-bump"
            style={{ fontSize: 17, fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}
          >
            {snapshot.score}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em' }}>
            DISTANCE
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#e2e8f0', lineHeight: 1.1 }}>
            {snapshot.distanceMeters}m
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 9.5, color: '#6ee7b7', fontWeight: 700, letterSpacing: '0.06em' }}>
            CELLS
          </div>
          <div
            key={snapshot.energyCells}
            className="score-bump"
            style={{
              fontSize: 16,
              fontWeight: 900,
              color: '#34d399',
              lineHeight: 1.1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Zap size={13} fill="#34d399" color="#34d399" />
            {snapshot.energyCells}
          </div>
        </div>
      </div>

      {/* Third Row: Energy Coin Session Status + Stage Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(6, 19, 14, 0.72)',
            border: '1px solid rgba(251, 191, 36, 0.25)',
            borderRadius: 999,
            padding: '3px 9px',
            fontSize: 10.5,
            fontWeight: 700,
            color: '#fde68a',
          }}
        >
          <Coins size={11} color="#fbbf24" />
          <span>{Math.ceil(coinSession.balance)} Coins</span>
          <span style={{ color: '#64748b' }}>•</span>
          <span style={{ color: '#cbd5e1' }}>{formatPlaytime(coinSession.activePlaytimeSeconds)}</span>
        </div>

        <div
          style={{
            background:
              snapshot.stage === 3
                ? 'rgba(239, 68, 68, 0.22)'
                : snapshot.stage === 2
                  ? 'rgba(245, 158, 11, 0.22)'
                  : 'rgba(16, 185, 129, 0.2)',
            border:
              snapshot.stage === 3
                ? '1px solid rgba(248, 113, 113, 0.45)'
                : snapshot.stage === 2
                  ? '1px solid rgba(251, 191, 36, 0.45)'
                  : '1px solid rgba(52, 211, 153, 0.4)',
            borderRadius: 999,
            padding: '3px 9px',
            fontSize: 10.5,
            fontWeight: 700,
            color: '#f8fafc',
          }}
        >
          {snapshot.stageLabel}
        </div>
      </div>

      {/* Stage Banner Toast */}
      {snapshot.stageBannerTimer > 0 && (
        <div
          className="modal-enter"
          style={{
            alignSelf: 'center',
            marginTop: 8,
            padding: '6px 16px',
            borderRadius: 999,
            background: 'rgba(6, 78, 59, 0.92)',
            border: '1px solid #34d399',
            color: '#ecfdf5',
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: '0.04em',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          }}
        >
          {snapshot.stageLabel}
        </div>
      )}
    </div>
  );
};
