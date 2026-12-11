import React from 'react';
import { ArrowLeft, ArrowRight, Heart, ShieldAlert, X, Zap } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to Play NURA Traffic Dash"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        background: 'rgba(4, 12, 9, 0.86)',
        backdropFilter: 'blur(6px)',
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
          maxWidth: 360,
          background: 'linear-gradient(165deg, #0d241b 0%, #07140f 100%)',
          border: '1px solid rgba(52, 211, 153, 0.28)',
          borderRadius: 24,
          padding: '22px 20px',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <span
            style={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.02em',
              color: '#ecfdf5',
            }}
          >
            How to Play
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.06)',
              color: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Visual Swipe Demonstration */}
        <div
          style={{
            background: '#05100c',
            borderRadius: 16,
            border: '1px solid rgba(16, 185, 129, 0.2)',
            padding: '16px 14px',
            marginBottom: 14,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#6ee7b7',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: 10,
            }}
          >
            Swipe Left or Right to Switch Lanes
          </div>

          {/* 3-lane track visual */}
          <div
            style={{
              position: 'relative',
              height: 74,
              borderRadius: 12,
              background: '#16202a',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              alignItems: 'center',
              overflow: 'hidden',
              border: '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            <div style={{ borderRight: '2px dashed rgba(226,232,240,0.3)', height: '100%' }} />
            <div style={{ borderRight: '2px dashed rgba(226,232,240,0.3)', height: '100%' }} />
            <div style={{ height: '100%' }} />

            {/* Animated Swipe Indicator */}
            <div
              className="swipe-hand-anim"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                pointerEvents: 'none',
              }}
            >
              <ArrowLeft size={18} color="#34d399" />
              <div
                style={{
                  width: 34,
                  height: 40,
                  borderRadius: 10,
                  background: 'linear-gradient(180deg, #10b981, #065f46)',
                  border: '2px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 9,
                  fontWeight: 900,
                  color: '#fff',
                  boxShadow: '0 6px 16px rgba(16, 185, 129, 0.4)',
                }}
              >
                NURA
              </div>
              <ArrowRight size={18} color="#34d399" />
            </div>
          </div>

          <p
            style={{
              margin: '10px 0 0',
              fontSize: 12.5,
              color: '#cbd5e1',
              lineHeight: 1.4,
            }}
          >
            Swipe anywhere on the road, or use the optional bottom Left/Right buttons (Arrow keys on desktop).
          </p>
        </div>

        {/* Simple 3-item rules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.22)',
            }}
          >
            <Zap size={20} color="#34d399" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.35 }}>
              <strong style={{ color: '#6ee7b7' }}>Collect Energy Cells:</strong> Move into their lane for <strong>+1</strong> bonus score.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.22)',
            }}
          >
            <ShieldAlert size={20} color="#fbbf24" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.35 }}>
              <strong style={{ color: '#fde68a' }}>Dodge Chennai Traffic:</strong> Buses, cars, bikes, potholes, barricades & roadworks.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.22)',
            }}
          >
            <Heart size={20} color="#f87171" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.35 }}>
              <strong style={{ color: '#fca5a5' }}>3 Lives:</strong> Survive collisions with brief shield protection. Speed rises across 3 stages!
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: 16,
            width: '100%',
            height: 46,
            borderRadius: 14,
            border: 'none',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#03150e',
            fontWeight: 800,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          Got It!
        </button>
      </div>
    </div>
  );
};
