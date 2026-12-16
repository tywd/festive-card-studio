import { useEffect, useRef, useState } from 'react';
import { Fireworks } from 'fireworks-js';
import type { FireworksOptions } from 'fireworks-js';
import { PolaroidCard } from '../components/PolaroidCard';
import { HOLIDAY_PRESETS } from '../config/defaultOrder';
import type { CardOrderConfig, ThemeId } from '../types/card';
import { fireCelebrationBurst, fireOpeningConfetti } from '../utils/confetti';

export interface FireworksCinemaTemplateProps {
  order: CardOrderConfig;
  isOpened: boolean;
  autoplayMode: boolean;
  replayKey: number;
}

function getFireworksOptions(theme: ThemeId): FireworksOptions {
  const hueByTheme: Record<ThemeId, { min: number; max: number }> = {
    'warm-gold': { min: 14, max: 54 },
    'winter-pastel': { min: 182, max: 235 },
    'midnight-glow': { min: 310, max: 360 },
  };

  return {
    hue: hueByTheme[theme],
    delay: { min: 26, max: 52 },
    rocketsPoint: { min: 25, max: 75 },
    opacity: 0.45,
    acceleration: 1.03,
    friction: 0.97,
    gravity: 1.38,
    particles: 68,
    traceLength: 3,
    traceSpeed: 9,
    explosion: 6,
    intensity: 22,
    flickering: 52,
    lineStyle: 'round',
    lineWidth: {
      explosion: { min: 1.4, max: 3.4 },
      trace: { min: 0.8, max: 1.8 },
    },
    brightness: { min: 56, max: 88 },
    decay: { min: 0.014, max: 0.028 },
    mouse: { click: false, move: false, max: 2 },
    autoresize: true,
  };
}

/**
 * Template 3: Cinematic Fireworks Night Sky + Frosted Glass Greeting Letter
 * - Powered by fireworks-js real particle bursts + canvas-confetti finale.
 * - Universal across Christmas Eve, New Year, Spring Festival, and Birthday.
 * - Tap anywhere in the night sky to launch a live firework!
 */
export default function FireworksCinemaTemplate({
  order,
  isOpened,
  autoplayMode,
  replayKey,
}: FireworksCinemaTemplateProps) {
  const skyRef = useRef<HTMLDivElement | null>(null);
  const fwRef = useRef<Fireworks | null>(null);
  const [showLetter, setShowLetter] = useState(true);
  const [letterEntered, setLetterEntered] = useState(false);

  const holidayMeta = HOLIDAY_PRESETS[order.holiday];

  // Mount fireworks-js instance
  useEffect(() => {
    const container = skyRef.current;
    if (!container) return;

    const fw = new Fireworks(container, getFireworksOptions(order.theme));
    fwRef.current = fw;

    if (isOpened) {
      fw.start();
    }

    return () => {
      fw.stop(true);
      fwRef.current = null;
    };
  }, [order.theme, isOpened]);

  // Choreograph opening volley + frosted glass letter reveal
  useEffect(() => {
    if (!isOpened) {
      setLetterEntered(false);
      setShowLetter(true);
      return;
    }

    setLetterEntered(false);
    setShowLetter(true);

    const timers: number[] = [];
    const fw = fwRef.current;

    if (fw) {
      fw.start();
      timers.push(
        window.setTimeout(() => {
          fw.launch(3);
          fireOpeningConfetti(order.theme);
        }, 180)
      );
      timers.push(
        window.setTimeout(() => {
          fw.launch(2);
        }, 950)
      );
    }

    timers.push(
      window.setTimeout(() => {
        setLetterEntered(true);
      }, 1150)
    );

    if (autoplayMode) {
      timers.push(
        window.setTimeout(() => {
          fwRef.current?.launch(4);
          fireCelebrationBurst(order.theme, { x: 0.5, y: 0.48 });
        }, 5600)
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isOpened, autoplayMode, replayKey, order.theme]);

  const handleSkyTap = () => {
    if (!isOpened) return;
    fwRef.current?.launch(2);
  };

  const handleSalvo = (e: React.MouseEvent) => {
    e.stopPropagation();
    fwRef.current?.launch(4);
    fireCelebrationBurst(order.theme, { x: 0.5, y: 0.56 });
  };

  return (
    <div
      className={`tpl-fireworks-root tpl-fireworks-root--${order.theme}`}
      onClick={handleSkyTap}
    >
      {/* Starlit gradient night sky */}
      <div className="fw-sky-gradient" aria-hidden="true" />
      <div className="fw-stars-layer" aria-hidden="true" />

      {/* Live fireworks-js canvas mount */}
      <div ref={skyRef} className="fw-canvas-layer" />

      {/* Winter village & pine silhouette horizon */}
      <svg
        className="fw-horizon-svg"
        viewBox="0 0 430 170"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="horizonGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 198, 122, 0.22)" />
            <stop offset="100%" stopColor="rgba(9, 10, 20, 0)" />
          </linearGradient>
        </defs>
        <rect x="0" y="30" width="430" height="140" fill="url(#horizonGlow)" />
        {/* Rolling snow hill silhouettes */}
        <path
          d="M0 132 Q115 96 225 124 T430 112 L430 170 L0 170 Z"
          fill="rgba(12, 13, 24, 0.72)"
        />
        <path
          d="M0 144 Q90 120 198 142 T430 134 L430 170 L0 170 Z"
          fill="#090a14"
        />
        {/* Pine tree silhouettes */}
        <g fill="#0c0e1b">
          <polygon points="36,138 22,158 50,158" />
          <polygon points="36,125 25,144 47,144" />
          <polygon points="74,142 62,160 86,160" />
          <polygon points="354,132 338,156 370,156" />
          <polygon points="354,118 342,139 366,139" />
          <polygon points="396,138 382,160 410,160" />
        </g>
        {/* Cozy warm glowing cabin windows */}
        <g fill="#ffd98a" opacity="0.88">
          <rect x="118" y="139" width="24" height="18" fill="#101222" />
          <polygon points="114,139 130,127 146,139" fill="#141628" />
          <rect x="123" y="143" width="5" height="6" rx="1" />
          <rect x="131" y="143" width="5" height="6" rx="1" />

          <rect x="292" y="136" width="28" height="20" fill="#101222" />
          <polygon points="288,136 306,122 324,136" fill="#141628" />
          <rect x="298" y="141" width="6" height="6" rx="1" />
          <rect x="308" y="141" width="6" height="6" rx="1" />
        </g>
      </svg>

      {/* Safe-zone framed cinematic title + translucent blessing glass card */}
      <div className="tpl-overlay-safe">
        <header className={`tpl-hero-title ${isOpened ? 'tpl-hero-title--visible' : ''}`}>
          <span className="tpl-hero-eyebrow">
            {holidayMeta.icon} {order.dateStamp || '2026 · 12 · 24'}
          </span>
          <h1 className="tpl-hero-heading tpl-hero-heading--cinema">
            <span>{order.titleTop}</span>
            <em>{order.titleBottom}</em>
          </h1>
        </header>

        <div className="tpl-center-stage">
          {showLetter && (
            <article
              className={`fw-glass-letter ${
                isOpened && letterEntered ? 'fw-glass-letter--visible' : ''
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="fw-letter-top">
                <span className="fw-letter-to">To {order.to}</span>
                <span className="fw-letter-tag">烟花映星夜</span>
              </div>

              {order.photo?.url && (
                <div className="fw-photo-slot">
                  <PolaroidCard photo={order.photo} visible={isOpened && letterEntered} />
                </div>
              )}

              <p className="fw-letter-blessing">{order.blessing}</p>
              <p className="fw-letter-note">{order.note}</p>

              <div className="fw-letter-bottom">
                <span className="fw-letter-from">— {order.from}</span>
                <span className="fw-tap-hint">点夜空放烟花</span>
              </div>
            </article>
          )}
        </div>

        {!autoplayMode && (
          <footer className={`tpl-bottom-bar ${isOpened ? 'tpl-bottom-bar--visible' : ''}`}>
            <div className="tpl-action-row">
              <button type="button" className="tpl-primary-pill" onClick={handleSalvo}>
                🎆 连放璀璨烟花
              </button>
              <button
                type="button"
                className="tpl-ghost-pill"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLetter((v) => !v);
                }}
              >
                {showLetter ? '🌌 纯赏烟花' : '💌 显示祝福'}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
