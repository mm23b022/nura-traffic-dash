import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Coins,
  Gamepad2,
  Play,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  EnergyCoinSessionSnapshot,
  MockEnergyCoinSessionAdapter,
  formatPlaytime,
} from '../services/energyCoinService';
import { TrafficDashGame } from '../components/TrafficDashGame';

interface NuraPlayZoneProps {
  coinService: MockEnergyCoinSessionAdapter;
}

const BEST_SCORE_KEY = 'nura_traffic_dash_best_score';

export const NuraPlayZone: React.FC<NuraPlayZoneProps> = ({ coinService }) => {
  const [activeGame, setActiveGame] = useState<'hub' | 'traffic-dash'>('hub');
  const [coinSession, setCoinSession] = useState<EnergyCoinSessionSnapshot>(() =>
    coinService.getSnapshot()
  );
  const [showPrototypePanel, setShowPrototypePanel] = useState(false);
  const [rateInput, setRateInput] = useState<string>('');
  const [bestScore, setBestScore] = useState<number>(0);

  useEffect(() => {
    return coinService.subscribe(setCoinSession);
  }, [coinService]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      setBestScore(saved ? parseInt(saved, 10) || 0 : 0);
    } catch {
      setBestScore(0);
    }
  }, [activeGame]);

  const applyPrototypeRate = () => {
    const trimmed = rateInput.trim();
    if (!trimmed) {
      coinService.configureRate({ coinsPerMinute: null, rateSource: 'unconfigured' });
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num) && num >= 0) {
      coinService.configureRate({ coinsPerMinute: num, rateSource: 'prototype_override' });
    }
  };

  if (activeGame === 'traffic-dash') {
    return (
      <TrafficDashGame
        coinService={coinService}
        onExitToPlayZone={() => setActiveGame('hub')}
      />
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: '20px 18px 28px',
        background:
          'linear-gradient(180deg, #061610 0%, #091e16 45%, #040d09 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* NURA App Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.1em',
              color: '#34d399',
              textTransform: 'uppercase',
            }}
          >
            NURA Customer App
          </div>
          <h1
            style={{
              margin: '2px 0 0',
              fontSize: 24,
              fontWeight: 900,
              color: '#ffffff',
              letterSpacing: '-0.01em',
            }}
          >
            NURA Play Zone
          </h1>
        </div>

        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 14,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(52, 211, 153, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#34d399',
          }}
        >
          <Gamepad2 size={20} />
        </div>
      </header>

      {/* Energy Coin Session Card */}
      <section
        aria-label="Energy Coin Session"
        style={{
          background:
            'linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(6, 78, 59, 0.35) 100%)',
          border: '1px solid rgba(52, 211, 153, 0.28)',
          borderRadius: 20,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Coins size={18} color="#fbbf24" />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>
              Energy Coin Balance
            </span>
          </div>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#6ee7b7',
              background: 'rgba(6, 19, 14, 0.6)',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            Mock Wallet Adapter
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#ffffff', lineHeight: 1 }}>
            {Math.ceil(coinSession.balance)}
            <span style={{ fontSize: 13, fontWeight: 600, color: '#fde68a', marginLeft: 6 }}>
              Coins
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              fontWeight: 700,
              color: '#cbd5e1',
            }}
          >
            <Clock size={14} color="#34d399" />
            <span>Active Playtime: {formatPlaytime(coinSession.activePlaytimeSeconds)}</span>
          </div>
        </div>

        <div
          style={{
            fontSize: 11.5,
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            lineHeight: 1.35,
          }}
        >
          <ShieldCheck size={14} color="#34d399" style={{ flexShrink: 0 }} />
          <span>
            {coinSession.config.coinsPerMinute === null
              ? 'Time-based rate: configured by NURA backend (prototype metering active).'
              : `Test deduction rate: ${coinSession.config.coinsPerMinute} coins/min (active gameplay only).`}
          </span>
        </div>
      </section>

      {/* Featured Arcade Game Card: NURA Traffic Dash */}
      <section
        style={{
          background: 'linear-gradient(160deg, #0e281e 0%, #071610 100%)',
          border: '1px solid rgba(52, 211, 153, 0.32)',
          borderRadius: 22,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          boxShadow: '0 14px 32px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10.5,
                fontWeight: 800,
                letterSpacing: '0.07em',
                color: '#34d399',
                textTransform: 'uppercase',
              }}
            >
              <Zap size={12} /> Chennai EV Arcade
            </span>
            <h2 style={{ margin: '4px 0 4px', fontSize: 22, fontWeight: 900, color: '#fff' }}>
              NURA Traffic Dash
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.4 }}>
              Dodge Chennai traffic in a NURA electric auto, collect Energy Cells, and chase a new high score!
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(4, 13, 9, 0.55)',
            borderRadius: 14,
            padding: '10px 12px',
            fontSize: 12.5,
          }}
        >
          <span style={{ color: '#94a3b8', fontWeight: 600 }}>Your Best Score</span>
          <span style={{ color: '#fbbf24', fontWeight: 800, fontSize: 15 }}>{bestScore}</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveGame('traffic-dash')}
          style={{
            width: '100%',
            height: 50,
            borderRadius: 16,
            border: 'none',
            background: 'linear-gradient(135deg, #34d399 0%, #10b981 100%)',
            color: '#03150e',
            fontSize: 15.5,
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer',
          }}
        >
          <Play size={18} fill="#03150e" />
          Open NURA Traffic Dash
          <ChevronRight size={18} />
        </button>
      </section>

      {/* Prototype Energy Coin Session Controls (for QA & Integration testing) */}
      <section
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.09)',
          borderRadius: 18,
          padding: '12px 14px',
        }}
      >
        <button
          type="button"
          onClick={() => setShowPrototypePanel((v) => !v)}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            color: '#cbd5e1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Settings2 size={15} color="#34d399" />
            Prototype Session Controls (QA)
          </span>
          <span style={{ fontSize: 11, color: '#64748b' }}>
            {showPrototypePanel ? 'Hide' : 'Show'}
          </span>
        </button>

        {showPrototypePanel && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11.5, color: '#94a3b8', lineHeight: 1.4 }}>
              Configure a temporary test deduction rate or mock balance to verify Play Zone session limits. Gameplay Energy Cells never add to this balance.
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                min={0}
                step={1}
                placeholder="Coins/min (blank = unconfigured)"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: '#06130e',
                  color: '#fff',
                  padding: '0 10px',
                  fontSize: 12.5,
                }}
              />
              <button
                type="button"
                onClick={applyPrototypeRate}
                style={{
                  height: 36,
                  padding: '0 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#10b981',
                  color: '#03150e',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                Apply
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => coinService.setPrototypeBalance(5)}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 10,
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  background: 'rgba(251, 191, 36, 0.1)',
                  color: '#fde68a',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Set 5 Coins
              </button>
              <button
                type="button"
                onClick={() => coinService.setPrototypeBalance(0)}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 10,
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: '#fca5a5',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Set 0 Coins
              </button>
              <button
                type="button"
                onClick={() => coinService.resetPrototypeSession(120)}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 10,
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  background: 'rgba(16, 185, 129, 0.1)',
                  color: '#6ee7b7',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={12} /> Reset
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
