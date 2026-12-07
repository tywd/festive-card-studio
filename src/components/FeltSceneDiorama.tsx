import { useState } from 'react';
import type { BuiltinSceneId, SceneItem, ThemeId } from '../types/card';

interface FeltSceneDioramaProps {
  scene: SceneItem;
  theme: ThemeId;
  active: boolean;
  rackFocus: boolean;
  parallaxX: number;
  parallaxY: number;
}

/**
 * Multi-layer 2.5D wool-felt & warm-glow Christmas diorama.
 * Automatically renders a custom 9:16 illustration (`scene.imageUrl`) when provided,
 * and falls back cleanly to our bespoke 3-depth-layer illustrated scenes (instant WeChat load).
 */
export function FeltSceneDiorama({
  scene,
  theme,
  active,
  rackFocus,
  parallaxX,
  parallaxY,
}: FeltSceneDioramaProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const useCustomImage = Boolean(scene.imageUrl && !imgFailed);

  const layerStyle = (depth: number) => ({
    transform: `translate3d(${(parallaxX * depth * 14).toFixed(2)}px, ${(
      parallaxY *
      depth *
      10
    ).toFixed(2)}px, 0)`,
  });

  return (
    <div
      className={`scene-layer ${active ? 'scene-layer--active' : ''} ${
        rackFocus ? 'scene-layer--rack-focus' : ''
      }`}
      aria-hidden={!active}
    >
      {useCustomImage ? (
        <div className="scene-photo-wrap" style={layerStyle(0.7)}>
          <img
            src={scene.imageUrl}
            alt={scene.label || 'Christmas scene'}
            className="scene-photo-img"
            onError={() => setImgFailed(true)}
          />
          <div className="scene-warm-bloom" />
        </div>
      ) : (
        <BuiltinFeltArtwork
          variant={scene.builtinScene}
          theme={theme}
          layerStyle={layerStyle}
        />
      )}
    </div>
  );
}

interface BuiltinArtworkProps {
  variant: BuiltinSceneId;
  theme: ThemeId;
  layerStyle: (depth: number) => { transform: string };
}

function BuiltinFeltArtwork({ variant, theme, layerStyle }: BuiltinArtworkProps) {
  const isBlue = variant === 'winter-sleigh' || theme === 'winter-pastel';
  const isMidnight = theme === 'midnight-glow';

  const skyTop = isMidnight
    ? '#231934'
    : isBlue
      ? '#8cc7eb'
      : variant === 'golden-finale'
        ? '#f3b784'
        : '#f6cca3';
  const skyMid = isMidnight
    ? '#42284e'
    : isBlue
      ? '#c8e6f8'
      : variant === 'golden-finale'
        ? '#ffd9a8'
        : '#ffe5c4';
  const skyBottom = isMidnight
    ? '#6c3e5a'
    : isBlue
      ? '#f3f8fc'
      : '#fff1db';

  return (
    <div className="diorama-root">
      {/* Shared SVG filters for soft wool-felt glow & plush shading */}
      <svg className="diorama-defs" width="0" height="0" aria-hidden="true">
        <defs>
          <radialGradient id={`sky-grad-${variant}`} cx="50%" cy="28%" r="78%">
            <stop offset="0%" stopColor={skyMid} />
            <stop offset="55%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBottom} />
          </radialGradient>
          <radialGradient id="sun-bloom" cx="50%" cy="40%" r="50%">
            <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#ffcf82" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ffcf82" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="santa-skin" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffe4cf" />
            <stop offset="100%" stopColor="#f5be9f" />
          </radialGradient>
          <radialGradient id="wool-cream" cx="42%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#fdf3e5" />
            <stop offset="100%" stopColor="#eddac2" />
          </radialGradient>
          <linearGradient id="santa-red" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f05a4f" />
            <stop offset="55%" stopColor="#d93b37" />
            <stop offset="100%" stopColor="#a72628" />
          </linearGradient>
          <linearGradient id="tree-green" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#72a878" />
            <stop offset="55%" stopColor="#467a57" />
            <stop offset="100%" stopColor="#2c533c" />
          </linearGradient>
          <linearGradient id="sleigh-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffe190" />
            <stop offset="50%" stopColor="#e6a84c" />
            <stop offset="100%" stopColor="#b06d24" />
          </linearGradient>
          <linearGradient id="snow-hill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f7efe7" />
            <stop offset="100%" stopColor="#e5d7cb" />
          </linearGradient>
          <filter id="felt-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#5a2e16" floodOpacity="0.22" />
          </filter>
          <filter id="warm-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* LAYER 1: BACKDROP SKY + SUNLIGHT + ARCHITECTURE (0.3x parallax) */}
      <svg
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid slice"
        className="diorama-svg diorama-svg--back"
        style={layerStyle(0.35)}
      >
        <rect width="360" height="640" fill={`url(#sky-grad-${variant})`} />
        <circle cx="185" cy="195" r="195" fill="url(#sun-bloom)" />

        {/* Distant dreamy bokeh circles baked into sky */}
        <circle cx="62" cy="128" r="24" fill="#fff6d6" opacity="0.34" />
        <circle cx="298" cy="154" r="32" fill="#ffe1a8" opacity="0.28" />
        <circle cx="315" cy="272" r="18" fill="#ffffff" opacity="0.28" />
        <circle cx="48" cy="248" r="16" fill="#ffdfba" opacity="0.32" />

        {variant === 'golden-finale' && (
          <g opacity="0.52">
            {/* Warm European arched cottage windows */}
            <path d="M210 280 V180 A38 38 0 0 1 286 180 V280 Z" fill="#ffe7ad" />
            <path d="M210 280 V180 A38 38 0 0 1 286 180 V280 Z" fill="none" stroke="#f2b872" strokeWidth="6" />
            <line x1="248" y1="142" x2="248" y2="280" stroke="#f2b872" strokeWidth="4" />
            <line x1="210" y1="215" x2="286" y2="215" stroke="#f2b872" strokeWidth="4" />

            <path d="M296 290 V198 A32 32 0 0 1 360 198 V290 Z" fill="#ffdf9b" />
            <path d="M296 290 V198 A32 32 0 0 1 360 198 V290 Z" fill="none" stroke="#eba960" strokeWidth="5" />
          </g>
        )}

        {variant === 'winter-sleigh' && (
          <g opacity="0.88">
            {/* Pastel pom-pom Christmas trees in background */}
            <g transform="translate(238, 175)">
              <path d="M40 0 L82 145 H-2 Z" fill="url(#tree-green)" />
              <path d="M40 0 L62 46 Q40 58 18 46 Z" fill="#ffffff" opacity="0.88" />
              <circle cx="28" cy="74" r="10" fill="#ff9e9e" />
              <circle cx="52" cy="88" r="11" fill="#ffe184" />
              <circle cx="24" cy="116" r="12" fill="#9fd8f5" />
              <circle cx="56" cy="122" r="10" fill="#ffb8c6" />
              <path
                d="M40 -14 L44 -3 L55 -3 L46 4 L49 15 L40 8 L31 15 L34 4 L25 -3 L36 -3 Z"
                fill="#ffe37a"
                filter="url(#warm-glow)"
              />
            </g>
            <g transform="translate(14, 210) scale(0.75)">
              <path d="M40 0 L82 145 H-2 Z" fill="url(#tree-green)" />
              <circle cx="32" cy="78" r="10" fill="#ffd97d" />
              <circle cx="52" cy="106" r="11" fill="#ff8f8f" />
            </g>
          </g>
        )}

        {/* Fluffy distant snow hills */}
        <path d="M-20 470 Q95 420 195 458 T380 448 V660 H-20 Z" fill="#fff8f0" opacity="0.72" />
      </svg>

      {/* LAYER 2: HERO PLUSH SANTA + CHRISTMAS TREE (0.8x parallax) */}
      <svg
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid slice"
        className="diorama-svg diorama-svg--mid"
        style={layerStyle(0.8)}
      >
        {variant === 'golden-finale' && (
          /* Giant glowing snow-flocked Christmas tree on the left */
          <g transform="translate(-14, 155)" filter="url(#felt-shadow)">
            <path d="M90 12 L162 285 H18 Z" fill="url(#tree-green)" />
            <path d="M62 84 Q90 100 118 82" stroke="#fff9f0" strokeWidth="15" strokeLinecap="round" fill="none" />
            <path d="M42 156 Q90 178 138 152" stroke="#fff9f0" strokeWidth="17" strokeLinecap="round" fill="none" />
            <path d="M26 232 Q90 256 154 228" stroke="#fff9f0" strokeWidth="18" strokeLinecap="round" fill="none" />
            <circle cx="64" cy="122" r="11" fill="#ff8ba7" />
            <circle cx="114" cy="134" r="9" fill="#ffe184" />
            <circle cx="78" cy="198" r="12" fill="#fff8ef" />
            <circle cx="122" cy="204" r="10" fill="#ff7d95" />
            <circle cx="54" cy="252" r="9" fill="#ffe082" filter="url(#warm-glow)" />
            <circle cx="102" cy="166" r="6" fill="#fff7b8" filter="url(#warm-glow)" />
            <circle cx="84" cy="96" r="5" fill="#fff7b8" filter="url(#warm-glow)" />
          </g>
        )}

        {/* HERO SMILING WOOL-FELT SANTA (consistent cute character across all 3 scenes) */}
        <g
          transform={
            variant === 'santa-tree'
              ? 'translate(180, 272) scale(1.06)'
              : variant === 'winter-sleigh'
                ? 'translate(182, 294) scale(0.92)'
                : 'translate(212, 298) scale(0.88)'
          }
          filter="url(#felt-shadow)"
        >
          {/* Floating golden stars flanking Santa */}
          <g className="float-star-slow">
            <path
              d="M-126 -112 L-121 -100 L-108 -100 L-118 -92 L-114 -80 L-126 -88 L-138 -80 L-134 -92 L-144 -100 L-131 -100 Z"
              fill="#ffe066"
              filter="url(#warm-glow)"
            />
          </g>
          <g className="float-star-alt">
            <path
              d="M118 -38 L122 -29 L132 -29 L124 -23 L127 -14 L118 -20 L109 -14 L112 -23 L104 -29 L114 -29 Z"
              fill="#ffe47a"
              filter="url(#warm-glow)"
            />
          </g>

          {/* Santa red knitted coat & shoulders */}
          <ellipse cx="0" cy="96" rx="92" ry="74" fill="url(#santa-red)" />
          <rect x="-15" y="45" width="30" height="115" rx="14" fill="url(#wool-cream)" />

          {/* Raised cheerful arms in finale / holding stance */}
          {variant === 'golden-finale' ? (
            <g>
              <path
                d="M-76 68 Q-112 34 -96 4"
                stroke="url(#santa-red)"
                strokeWidth="30"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="-94" cy="0" r="17" fill="#6b3d2e" />
              <circle cx="-95" cy="-16" r="14" fill="url(#wool-cream)" />
              <path
                d="M76 68 Q114 34 98 4"
                stroke="url(#santa-red)"
                strokeWidth="30"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="96" cy="0" r="17" fill="#6b3d2e" />
            </g>
          ) : (
            <g>
              <ellipse cx="-80" cy="86" rx="24" ry="32" transform="rotate(20 -80 86)" fill="url(#santa-red)" />
              <ellipse cx="80" cy="86" rx="24" ry="32" transform="rotate(-20 80 86)" fill="url(#santa-red)" />
            </g>
          )}

          {/* Santa hat (knitted dome + hanging pom-pom) */}
          <path
            d="M-72 -44 C-66 -124 44 -138 78 -72 C98 -34 106 -6 96 8 C84 12 72 -8 66 -32 Z"
            fill="url(#santa-red)"
          />
          <circle cx="94" cy="6" r="18" fill="url(#wool-cream)" />
          {/* Chunky knit hat brim */}
          <rect x="-78" y="-58" width="156" height="32" rx="16" fill="url(#wool-cream)" />

          {/* Round plush face */}
          <ellipse cx="0" cy="-4" rx="64" ry="52" fill="url(#santa-skin)" />

          {/* Rosy felt cheeks */}
          <ellipse cx="-34" cy="6" rx="14" ry="9" fill="#ff968a" opacity="0.65" />
          <ellipse cx="34" cy="6" rx="14" ry="9" fill="#ff968a" opacity="0.65" />

          {/* Happy curved smiling eyes (^ ^) or button eyes */}
          {variant === 'golden-finale' ? (
            <g>
              <circle cx="-24" cy="-10" r="5.5" fill="#593327" />
              <circle cx="-22" cy="-12" r="2" fill="#ffffff" />
              <circle cx="24" cy="-10" r="5.5" fill="#593327" />
              <circle cx="26" cy="-12" r="2" fill="#ffffff" />
            </g>
          ) : (
            <g stroke="#6a3a2a" strokeWidth="4.2" strokeLinecap="round" fill="none">
              <path d="M-34 -10 Q-24 -22 -14 -10" />
              <path d="M14 -10 Q24 -22 34 -10" />
            </g>
          )}

          {/* Fluffy cloud beard */}
          <g fill="url(#wool-cream)">
            <circle cx="-44" cy="36" r="32" />
            <circle cx="44" cy="36" r="32" />
            <circle cx="-24" cy="60" r="34" />
            <circle cx="24" cy="60" r="34" />
            <circle cx="0" cy="68" r="36" />
          </g>

          {/* Cute plush mustache + red button nose + warm smile */}
          <ellipse cx="-20" cy="18" rx="22" ry="12" transform="rotate(-10 -20 18)" fill="#ffffff" />
          <ellipse cx="20" cy="18" rx="22" ry="12" transform="rotate(10 20 18)" fill="#ffffff" />
          <path d="M-9 26 Q0 35 9 26" stroke="#c8594e" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <ellipse cx="0" cy="7" rx="11" ry="8.5" fill="#f2796b" />
          <ellipse cx="-3" cy="4.5" rx="3.5" ry="2" fill="#ffc6be" opacity="0.8" />
        </g>

        {/* Mini glowing tabletop Christmas tree in front of Santa for Scene 1 */}
        {variant === 'santa-tree' && (
          <g transform="translate(128, 326)" filter="url(#felt-shadow)">
            <path d="M52 0 L98 118 H6 Z" fill="url(#tree-green)" />
            <path d="M36 40 Q52 50 68 40" stroke="#fff8ee" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M22 76 Q52 88 82 76" stroke="#fff8ee" strokeWidth="8" strokeLinecap="round" fill="none" />
            <circle cx="44" cy="54" r="6" fill="#ff6b6b" />
            <circle cx="64" cy="64" r="6.5" fill="#ffd966" />
            <circle cx="34" cy="92" r="7" fill="#9bd6f0" />
            <circle cx="62" cy="96" r="6.5" fill="#ff8fab" />
            <circle cx="48" cy="30" r="3.5" fill="#fff7b0" filter="url(#warm-glow)" />
            <circle cx="72" cy="84" r="3.5" fill="#fff7b0" filter="url(#warm-glow)" />
            <path
              d="M52 -13 L55 -3 L65 -3 L57 3 L60 13 L52 7 L44 13 L47 3 L39 -3 L49 -3 Z"
              fill="#ffe066"
              filter="url(#warm-glow)"
            />
          </g>
        )}
      </svg>

      {/* LAYER 3: FOREGROUND SLEIGH, SNOWMEN, GIFTS & SNOW DRIFT (1.25x parallax) */}
      <svg
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid slice"
        className="diorama-svg diorama-svg--front"
        style={layerStyle(1.25)}
      >
        {/* Foreground snowy ridge */}
        <path d="M-24 508 Q90 472 190 498 T384 486 V660 H-24 Z" fill="url(#snow-hill)" />

        {/* Ornate Christmas Sleigh (Scenes 1 & 2) */}
        {(variant === 'santa-tree' || variant === 'winter-sleigh') && (
          <g
            transform={
              variant === 'winter-sleigh'
                ? 'translate(76, 364) scale(1.04)'
                : 'translate(92, 412) scale(0.92)'
            }
            filter="url(#felt-shadow)"
          >
            {/* Runners */}
            <path
              d="M8 94 H168 C186 94 196 80 186 68"
              stroke="url(#sleigh-gold)"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="42" y1="74" x2="42" y2="94" stroke="#b9752a" strokeWidth="5" />
            <line x1="138" y1="74" x2="138" y2="94" stroke="#b9752a" strokeWidth="5" />
            {/* Sleigh body */}
            <path
              d="M14 26 C14 70 36 78 96 78 H156 C172 78 178 60 166 44 C150 48 134 50 112 46 C78 40 54 14 24 14 C16 14 14 20 14 26 Z"
              fill={variant === 'winter-sleigh' ? '#d94841' : '#c95c3f'}
              stroke="url(#sleigh-gold)"
              strokeWidth="5"
            />
            {/* Wrapped gift boxes inside sleigh */}
            <rect x="34" y="14" width="28" height="28" rx="5" fill="#ff9e8a" />
            <rect x="45" y="14" width="6" height="28" fill="#fff2cc" />
            <rect x="66" y="20" width="26" height="24" rx="5" fill="#7ec8e3" />
            <rect x="76" y="20" width="6" height="24" fill="#ff6b6b" />
          </g>
        )}

        {/* Cute foreground wool-felt Snowman (left) */}
        <g transform="translate(56, 446)" filter="url(#felt-shadow)">
          <circle cx="0" cy="40" r="28" fill="url(#wool-cream)" />
          <circle cx="0" cy="4" r="21" fill="url(#wool-cream)" />
          {/* Scarf */}
          <rect x="-19" y="18" width="38" height="9" rx="4.5" fill="#e8534a" />
          <path d="M8 22 L18 42" stroke="#e8534a" strokeWidth="8" strokeLinecap="round" />
          {/* Face */}
          <circle cx="-7" cy="0" r="2.6" fill="#4a2c22" />
          <circle cx="7" cy="0" r="2.6" fill="#4a2c22" />
          <ellipse cx="0" cy="5" rx="5" ry="3" fill="#ff8f3f" />
          <path d="M-6 10 Q0 15 6 10" stroke="#4a2c22" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Buttons */}
          <circle cx="0" cy="36" r="2.6" fill="#4a2c22" />
          <circle cx="0" cy="46" r="2.6" fill="#4a2c22" />
          {/* Little knitted beanie */}
          <path d="M-16 -10 C-14 -26 14 -26 16 -10 Z" fill="#63b49d" />
          <circle cx="0" cy="-24" r="5" fill="#fff9ef" />
        </g>

        {/* Cute foreground wool-felt Snowman / Reindeer friend (right) */}
        <g transform="translate(302, 456)" filter="url(#felt-shadow)">
          <circle cx="0" cy="36" r="25" fill={variant === 'golden-finale' ? '#d49d72' : 'url(#wool-cream)'} />
          <circle cx="0" cy="4" r="19" fill={variant === 'golden-finale' ? '#e3b087' : 'url(#wool-cream)'} />
          {variant === 'golden-finale' ? (
            /* Reindeer antlers */
            <g stroke="#8c5838" strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path d="M-9 -12 L-16 -26 M-13 -20 L-20 -18" />
              <path d="M9 -12 L16 -26 M13 -20 L20 -18" />
            </g>
          ) : (
            <path d="M-14 -10 C-12 -24 12 -24 14 -10 Z" fill="#f06558" />
          )}
          <rect x="-17" y="16" width="34" height="8" rx="4" fill="#5da98e" />
          <circle cx="-6" cy="1" r="2.4" fill="#4a2c22" />
          <circle cx="6" cy="1" r="2.4" fill="#4a2c22" />
          <circle cx="0" cy="6" r="3.4" fill="#f05a4f" />
        </g>

        {/* Wrapped festive gift boxes at bottom corners */}
        <g transform="translate(242, 492)" filter="url(#felt-shadow)">
          <rect x="0" y="0" width="30" height="28" rx="5" fill="#f4b956" />
          <rect x="12" y="0" width="6" height="28" fill="#e24b47" />
          <rect x="0" y="11" width="30" height="6" fill="#e24b47" />
        </g>
      </svg>

      {/* Subtle warm golden glow + cinematic bottom vignette for crisp text readability */}
      <div className="diorama-vignette" />
    </div>
  );
}
