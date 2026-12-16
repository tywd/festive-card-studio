import { useEffect, useRef, useState } from 'react';
import { PolaroidCard } from '../components/PolaroidCard';
import { HOLIDAY_PRESETS } from '../config/defaultOrder';
import type { CardOrderConfig, HolidayType } from '../types/card';
import {
  fireCardFlipSparkle,
  fireCelebrationBurst,
  fireOpeningConfetti,
} from '../utils/confetti';

export interface HoloCollectibleTemplateProps {
  order: CardOrderConfig;
  isOpened: boolean;
  autoplayMode: boolean;
  replayKey: number;
  parallax: { x: number; y: number };
}

type FoilStyle = 'prism' | 'galaxy' | 'gold-etch';

const FOIL_STYLES: { id: FoilStyle; label: string }[] = [
  { id: 'prism', label: '全息彩虹' },
  { id: 'galaxy', label: '星河碎钻' },
  { id: 'gold-etch', label: '鎏金蚀刻' },
];

function HolidayCrestSvg({ holiday }: { holiday: HolidayType }) {
  if (holiday === 'valentine') {
    return (
      <svg viewBox="0 0 180 180" className="holo-crest-svg" aria-hidden="true">
        <defs>
          <linearGradient id="foilGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff7d6" />
            <stop offset="45%" stopColor="#ffd275" />
            <stop offset="100%" stopColor="#ff7b9c" />
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r="76" fill="none" stroke="url(#foilGold)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.65" />
        <path
          d="M90 136 C60 112 36 92 36 68 C36 51 49 38 66 38 C76 38 85 44 90 52 C95 44 104 38 114 38 C131 38 144 51 144 68 C144 92 120 112 90 136 Z"
          fill="url(#foilGold)"
          fillOpacity="0.22"
          stroke="url(#foilGold)"
          strokeWidth="3"
        />
        <path d="M90 66 L94 78 L106 82 L94 86 L90 98 L86 86 L74 82 L86 78 Z" fill="#fff7d6" />
      </svg>
    );
  }

  if (holiday === 'birthday') {
    return (
      <svg viewBox="0 0 180 180" className="holo-crest-svg" aria-hidden="true">
        <defs>
          <linearGradient id="foilCake" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff9de" />
            <stop offset="50%" stopColor="#ffd478" />
            <stop offset="100%" stopColor="#ff8870" />
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r="76" fill="none" stroke="url(#foilCake)" strokeWidth="1.5" strokeDasharray="3 5" opacity="0.6" />
        <rect x="46" y="102" width="88" height="32" rx="8" fill="url(#foilCake)" fillOpacity="0.2" stroke="url(#foilCake)" strokeWidth="2.5" />
        <rect x="58" y="74" width="64" height="28" rx="7" fill="url(#foilCake)" fillOpacity="0.26" stroke="url(#foilCake)" strokeWidth="2.5" />
        <line x1="74" y1="54" x2="74" y2="74" stroke="#ffe5a3" strokeWidth="3" strokeLinecap="round" />
        <line x1="90" y1="48" x2="90" y2="74" stroke="#ffe5a3" strokeWidth="3" strokeLinecap="round" />
        <line x1="106" y1="54" x2="106" y2="74" stroke="#ffe5a3" strokeWidth="3" strokeLinecap="round" />
        <circle cx="74" cy="46" r="5" fill="#fff5c4" />
        <circle cx="90" cy="40" r="6" fill="#fff5c4" />
        <circle cx="106" cy="46" r="5" fill="#fff5c4" />
      </svg>
    );
  }

  if (holiday === 'newyear' || holiday === 'spring') {
    return (
      <svg viewBox="0 0 180 180" className="holo-crest-svg" aria-hidden="true">
        <defs>
          <linearGradient id="foilLantern" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff6d1" />
            <stop offset="55%" stopColor="#ffc964" />
            <stop offset="100%" stopColor="#ff6854" />
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r="76" fill="none" stroke="url(#foilLantern)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.65" />
        <ellipse cx="90" cy="86" rx="44" ry="38" fill="url(#foilLantern)" fillOpacity="0.22" stroke="url(#foilLantern)" strokeWidth="2.8" />
        <ellipse cx="90" cy="86" rx="22" ry="38" fill="none" stroke="url(#foilLantern)" strokeWidth="1.8" opacity="0.85" />
        <rect x="74" y="42" width="32" height="8" rx="3" fill="url(#foilLantern)" />
        <rect x="74" y="122" width="32" height="8" rx="3" fill="url(#foilLantern)" />
        <line x1="90" y1="130" x2="90" y2="152" stroke="#ffd87a" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="82" y1="130" x2="78" y2="148" stroke="#ffd87a" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="98" y1="130" x2="102" y2="148" stroke="#ffd87a" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // Default: radiant luxury Christmas pine crest with shooting stars
  return (
    <svg viewBox="0 0 180 180" className="holo-crest-svg" aria-hidden="true">
      <defs>
        <linearGradient id="foilTree" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff9e0" />
          <stop offset="48%" stopColor="#ffd77d" />
          <stop offset="100%" stopColor="#8ef0d8" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="90" r="76" fill="none" stroke="url(#foilTree)" strokeWidth="1.5" strokeDasharray="3 5" opacity="0.65" />
      <circle cx="90" cy="90" r="64" fill="none" stroke="url(#foilTree)" strokeWidth="0.9" opacity="0.35" />
      {/* Crown Star */}
      <path
        d="M90 28 L94 40 L106 44 L94 48 L90 60 L86 48 L74 44 L86 40 Z"
        fill="#fff8d6"
      />
      {/* Layered geometric gilded pine */}
      <polygon points="90,52 58,92 122,92" fill="url(#foilTree)" fillOpacity="0.2" stroke="url(#foilTree)" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="90,74 50,118 130,118" fill="url(#foilTree)" fillOpacity="0.22" stroke="url(#foilTree)" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="90,96 42,142 138,142" fill="url(#foilTree)" fillOpacity="0.24" stroke="url(#foilTree)" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="83" y="142" width="14" height="14" rx="3" fill="url(#foilTree)" fillOpacity="0.65" />
      {/* Sparkling ornament dots */}
      <circle cx="76" cy="84" r="3.2" fill="#fff7d6" />
      <circle cx="104" cy="108" r="3.5" fill="#ff8f7a" />
      <circle cx="70" cy="128" r="3.5" fill="#ffd97d" />
      <circle cx="110" cy="130" r="3" fill="#9de8ff" />
    </svg>
  );
}

/**
 * Template 2: 3D Holographic Foil Collectible Card (inspired by pokemon-cards-css)
 * - Zero WebGL overhead, buttery 60fps in WeChat in-app browser & iOS Safari.
 * - Real-time pointer & gyroscope 3D tilt with iridescent rainbow foil + sparkle glare.
 * - Tap card to perform a tactile 3D flip revealing the luxury stationery blessing letter!
 */
export default function HoloCollectibleTemplate({
  order,
  isOpened,
  autoplayMode,
  replayKey,
  parallax,
}: HoloCollectibleTemplateProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [foilStyle, setFoilStyle] = useState<FoilStyle>('prism');
  const [localTilt, setLocalTilt] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const holidayMeta = HOLIDAY_PRESETS[order.holiday];

  // Opening burst + autoplay choreography
  useEffect(() => {
    if (!isOpened) {
      setFlipped(false);
      return;
    }

    setFlipped(false);
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        fireOpeningConfetti(order.theme);
      }, 240)
    );

    if (autoplayMode) {
      timers.push(
        window.setTimeout(() => {
          setFlipped(true);
          fireCardFlipSparkle(order.theme);
        }, 3600)
      );
      timers.push(
        window.setTimeout(() => {
          setFlipped(false);
        }, 8000)
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isOpened, autoplayMode, replayKey, order.theme]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setLocalTilt({
      x: Math.max(-1, Math.min(1, px)),
      y: Math.max(-1, Math.min(1, py)),
      active: true,
    });
  };

  const handleCardPointerLeave = () => {
    setLocalTilt({ x: 0, y: 0, active: false });
  };

  const handleFlip = () => {
    setFlipped((prev) => !prev);
    fireCardFlipSparkle(order.theme);
  };

  const handleCycleFoil = (e: React.MouseEvent) => {
    e.stopPropagation();
    const idx = FOIL_STYLES.findIndex((f) => f.id === foilStyle);
    setFoilStyle(FOIL_STYLES[(idx + 1) % FOIL_STYLES.length].id);
  };

  // Combine pointer tilt with ambient parallax/gyroscope
  const tiltX = localTilt.active ? localTilt.x : parallax.x * 0.72;
  const tiltY = localTilt.active ? localTilt.y : parallax.y * 0.72;
  const pointerPctX = 50 + tiltX * 42;
  const pointerPctY = 50 + tiltY * 42;
  const rotY = tiltX * 15;
  const rotX = -tiltY * 13;

  const activeFoilMeta = FOIL_STYLES.find((f) => f.id === foilStyle) || FOIL_STYLES[0];

  return (
    <div className={`tpl-holo-root tpl-holo-root--${order.theme}`}>
      {/* Ambient shimmering aurora stage backdrop */}
      <div className="tpl-holo-backdrop" aria-hidden="true">
        <div className="holo-orb holo-orb--1" />
        <div className="holo-orb holo-orb--2" />
        <div className="holo-starfield" />
      </div>

      <div className="tpl-overlay-safe tpl-holo-layout">
        <header className={`tpl-holo-header ${isOpened ? 'tpl-holo-header--visible' : ''}`}>
          <span className="holo-kicker">
            {holidayMeta.icon} COLLECTOR&apos;S WISH CARD · {order.dateStamp || '2026'}
          </span>
          <p className="holo-sub-hint">移动手机或手指欣赏全息光泽 · 轻触卡片翻面</p>
        </header>

        {/* Interactive 3D Collectible Card */}
        <div
          ref={cardRef}
          className={`holo-perspective ${isOpened ? 'holo-perspective--entered' : ''}`}
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          onClick={handleFlip}
          role="button"
          tabIndex={0}
          aria-label={flipped ? '翻转回正面全息卡片' : '翻转查看背面专属祝福信'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleFlip();
            }
          }}
        >
          <div
            className={`holo-card-3d ${flipped ? 'holo-card-3d--flipped' : ''} holo-foil--${foilStyle}`}
            style={
              {
                '--rx': `${rotX.toFixed(2)}deg`,
                '--ry': `${rotY.toFixed(2)}deg`,
                '--px': `${pointerPctX.toFixed(1)}%`,
                '--py': `${pointerPctY.toFixed(1)}%`,
                '--bg-x': `${(50 + tiltX * 32).toFixed(1)}%`,
                '--bg-y': `${(50 + tiltY * 32).toFixed(1)}%`,
              } as React.CSSProperties
            }
          >
            {/* FRONT FACE: Iridescent holographic collectible card */}
            <div className="holo-face holo-face--front">
              <div className="holo-foil-sheen" aria-hidden="true" />
              <div className="holo-foil-glitter" aria-hidden="true" />
              <div className="holo-foil-glare" aria-hidden="true" />

              <div className="holo-front-inner">
                <div className="holo-card-topbar">
                  <span className="holo-rarity-chip">★ LIMITED EDITION</span>
                  <span className="holo-serial">NO.{order.id.slice(-4).toUpperCase()}</span>
                </div>

                <div className="holo-artwork-frame">
                  {order.photo?.url ? (
                    <img
                      src={order.photo.url}
                      alt={order.photo.caption || '专属定制纪念照'}
                      className="holo-custom-photo"
                    />
                  ) : (
                    <HolidayCrestSvg holiday={order.holiday} />
                  )}
                  <span className="holo-artwork-tag">
                    {order.photo?.caption || `${order.titleTop} ${order.titleBottom}`}
                  </span>
                </div>

                <div className="holo-title-block">
                  <h1 className="holo-card-title">
                    <span>{order.titleTop}</span>
                    <em>{order.titleBottom}</em>
                  </h1>
                  <p className="holo-card-blessing">{order.blessing}</p>
                </div>

                <div className="holo-card-footer">
                  <div className="holo-meta-col">
                    <span className="holo-meta-label">RECIPIENT</span>
                    <strong className="holo-meta-val">{order.to}</strong>
                  </div>
                  <div className="holo-meta-col holo-meta-col--right">
                    <span className="holo-meta-label">FROM</span>
                    <strong className="holo-meta-val">{order.from}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* BACK FACE: Luxury letterpress greeting stationery */}
            <div className="holo-face holo-face--back">
              <div className="holo-foil-glare holo-foil-glare--soft" aria-hidden="true" />
              <div className="holo-back-inner">
                <div className="holo-back-head">
                  <span className="holo-back-seal">{holidayMeta.icon}</span>
                  <div>
                    <span className="holo-back-to">Dear {order.to},</span>
                    <span className="holo-back-date">{order.dateStamp || '2026 · 12 · 24'}</span>
                  </div>
                </div>

                {order.photo?.url && (
                  <div
                    className="holo-back-polaroid"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <PolaroidCard photo={order.photo} visible={isOpened && flipped} />
                  </div>
                )}

                <p className="holo-back-quote">“{order.blessing}”</p>
                <p className="holo-back-note">{order.note}</p>

                <div className="holo-back-sign">
                  <span>With warmest wishes,</span>
                  <strong>{order.from}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom quick interaction pills */}
        {!autoplayMode && (
          <footer className={`tpl-bottom-bar ${isOpened ? 'tpl-bottom-bar--visible' : ''}`}>
            <div className="tpl-action-row">
              <button type="button" className="tpl-primary-pill" onClick={handleFlip}>
                {flipped ? '💎 翻回正面镭射卡' : '✉️ 翻转查看手写祝福'}
              </button>
              <button
                type="button"
                className="tpl-ghost-pill"
                onClick={handleCycleFoil}
                title="切换全息镀层风格"
              >
                ✨ {activeFoilMeta.label}
              </button>
              <button
                type="button"
                className="tpl-ghost-pill"
                onClick={(e) => {
                  e.stopPropagation();
                  fireCelebrationBurst(order.theme);
                }}
                aria-label="撒礼花"
              >
                🎉
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
