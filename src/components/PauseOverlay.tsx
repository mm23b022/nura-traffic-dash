import React from 'react';
import { Gamepad, LogOut, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { EnergyCoinSessionSnapshot, formatPlaytime } from '../services/energyCoinService';

interface PauseOverlayProps {
  soundEnabled: boolean;
  touchControlsEnabled: boolean;
  coinSession: EnergyCoinSessionSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onToggleTouchControls: () => void;
  onExitToPlayZone: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  soundEnabled,
  touchControlsEnabled,
  coinSession,
  onResume,
  onRestart,
  onToggleSound,
  onToggleTouchControls,
  onExitToPlayZone,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 35,
        background: 'rgba(4, 12, 9, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="modal-enter"
        style={{
          width: '100%',
          maxWidth: 330,
          background: 'linear-gradient(165deg, #0d261d 0%, #07140f 100%)',
          border: '1px solid rgba(52, 211, 153, 0.3)',
          borderRadius: 24,
          padding: '24px 20px',
          textAlign: 'center',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1px solid rgba(52, 211, 153, 0.3)',
            color: '#6ee7b7',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.08em',
            marginBottom: 10,
          }}
        >
          GAME PAUSED
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 900, color: '#fff' }}>
          Take a Breather
        </h2>

        <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#94a3b8', lineHeight: 1.4 }}>
          Timer &amp; Energy Coin metering are paused ({formatPlaytime(coinSession.activePlaytimeSeconds)} active · {Math.ceil(coinSession.balance)} coins left).
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            onClick={onResume}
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
            <Play size={18} fill="#03150e" />
            Resume
          </button>

          <button
            type="button"
            onClick={onRestart}
            style={{
              height: 44,
              borderRadius: 14,
              border: '1px solid rgba(52, 211, 153, 0.28)',
              background: 'rgba(16, 185, 129, 0.1)',
              color: '#ecfdf5',
              fontWeight: 700,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={16} />
            Restart Run
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            style={{
              height: 42,
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.05)',
              color: '#e2e8f0',
              fontWeight: 600,
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            Sound: {soundEnabled ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleTouchControls}
            style={{
              height: 42,
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.05)',
              color: '#e2e8f0',
              fontWeight: 600,
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <Gamepad size={16} />
            Touch Buttons: {touchControlsEnabled ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onExitToPlayZone}
            style={{
              height: 42,
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'transparent',
              color: '#94a3b8',
              fontWeight: 600,
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <LogOut size={15} />
            Back to NURA Play Zone
          </button>
        </div>
      </div>
    </div>
  );
};
