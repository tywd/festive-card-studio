import type { HolidayType, ThemeId } from '../types/card';

export interface ParticleFormation {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

interface PaletteRGB {
  foliageA: [number, number, number];
  foliageB: [number, number, number];
  gold: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
}

const PALETTES: Record<ThemeId, PaletteRGB> = {
  'warm-gold': {
    foliageA: [0.16, 0.56, 0.36],
    foliageB: [0.88, 0.72, 0.36],
    gold: [1.0, 0.84, 0.44],
    accent: [1.0, 0.34, 0.28],
    highlight: [1.0, 0.96, 0.84],
  },
  'winter-pastel': {
    foliageA: [0.32, 0.74, 0.98],
    foliageB: [0.76, 0.91, 1.0],
    gold: [1.0, 0.89, 0.58],
    accent: [0.56, 0.78, 1.0],
    highlight: [0.97, 0.99, 1.0],
  },
  'midnight-glow': {
    foliageA: [0.68, 0.42, 0.96],
    foliageB: [0.98, 0.54, 0.72],
    gold: [1.0, 0.86, 0.5],
    accent: [1.0, 0.38, 0.56],
    highlight: [1.0, 0.94, 0.98],
  },
};

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function mixColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Generates an expansive swirling 3D cosmic nebula for idle / card-expanded mode.
 */
export function generateNebulaFormation(count: number, theme: ThemeId): ParticleFormation {
  const rand = seededRandom(20261224);
  const pal = PALETTES[theme];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const arm = i % 3;
    const radius = 1.6 + Math.pow(rand(), 0.65) * 6.2;
    const angle = arm * ((Math.PI * 2) / 3) + radius * 0.72 + (rand() - 0.5) * 1.4;
    const verticalSpread = (rand() - 0.5) * (3.2 + radius * 0.35);

    positions[i3] = Math.cos(angle) * radius;
    positions[i3 + 1] = verticalSpread;
    positions[i3 + 2] = Math.sin(angle) * radius - 0.6;

    const r = rand();
    const c =
      r < 0.45
        ? mixColor(pal.gold, pal.highlight, rand())
        : r < 0.78
          ? mixColor(pal.foliageB, pal.gold, rand())
          : mixColor(pal.accent, pal.highlight, rand() * 0.6);

    colors[i3] = c[0];
    colors[i3 + 1] = c[1];
    colors[i3 + 2] = c[2];
    sizes[i] = 0.06 + rand() * 0.14;
  }

  return { positions, colors, sizes };
}

/**
 * Generates a luminous layered 3D particle Christmas tree with spiral gold ribbon,
 * twinkling ornaments, base glow ring, and radiant crown star.
 */
function generateChristmasTree(count: number, theme: ThemeId): ParticleFormation {
  const rand = seededRandom(12252026);
  const pal = PALETTES[theme];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const starCount = Math.floor(count * 0.055);
  const ribbonCount = Math.floor(count * 0.17);
  const ornamentCount = Math.floor(count * 0.11);
  const baseRingCount = Math.floor(count * 0.085);
  const treeHeight = 5.4;
  const baseY = -2.65;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;

    if (i < starCount) {
      // 3D 5-pointed glowing crown star at the apex
      const armIdx = Math.floor(rand() * 5);
      const t = Math.pow(rand(), 0.7);
      const baseAngle = (armIdx * Math.PI * 2) / 5 + Math.PI / 2;
      const spread = (rand() - 0.5) * 0.24 * (1 - t * 0.65);
      const r = t * 0.54;
      const angle = baseAngle + spread;
      positions[i3] = Math.cos(angle) * r;
      positions[i3 + 1] = baseY + treeHeight + 0.34 + Math.sin(angle) * r;
      positions[i3 + 2] = (rand() - 0.5) * 0.18 * (1 - t * 0.6);

      const c = mixColor(pal.gold, pal.highlight, 0.5 + rand() * 0.5);
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.11 + (1 - t) * 0.14;
    } else if (i < starCount + ribbonCount) {
      // Double-helix champagne-gold garland spiraling smoothly around the pine cone
      const idx = i - starCount;
      const u = idx / ribbonCount;
      const helix = idx % 2 === 0 ? 0 : Math.PI;
      const turns = 5.2;
      const theta = u * Math.PI * 2 * turns + helix;
      const y = baseY + 0.15 + u * (treeHeight - 0.25);
      const coneRadius = (1 - u) * 2.02 + 0.08;
      const jitter = (rand() - 0.5) * 0.09;

      positions[i3] = Math.cos(theta) * (coneRadius + 0.08 + jitter);
      positions[i3 + 1] = y + (rand() - 0.5) * 0.06;
      positions[i3 + 2] = Math.sin(theta) * (coneRadius + 0.08 + jitter);

      const c = mixColor(pal.gold, pal.highlight, rand() * 0.7);
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.1 + rand() * 0.11;
    } else if (i < starCount + ribbonCount + ornamentCount) {
      // Bright jewel-like ornaments perched along the outer branch tiers
      const u = Math.pow(rand(), 0.85) * 0.92;
      const theta = rand() * Math.PI * 2;
      const tierWave = 1 + 0.14 * Math.sin(u * Math.PI * 10);
      const radius = ((1 - u) * 1.98 + 0.06) * tierWave;
      const y = baseY + 0.2 + u * (treeHeight - 0.35);

      positions[i3] = Math.cos(theta) * radius;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(theta) * radius;

      const pick = rand();
      const c = pick < 0.52 ? pal.accent : pick < 0.84 ? pal.gold : pal.highlight;
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.15 + rand() * 0.11;
    } else if (i < starCount + ribbonCount + ornamentCount + baseRingCount) {
      // Shimmering snow/stardust magic floor ripple beneath the tree
      const theta = rand() * Math.PI * 2;
      const ringRadius = 0.65 + Math.pow(rand(), 0.7) * 2.55;
      positions[i3] = Math.cos(theta) * ringRadius;
      positions[i3 + 1] = baseY - 0.14 + Math.sin(ringRadius * 3) * 0.04 + (rand() - 0.5) * 0.08;
      positions[i3 + 2] = Math.sin(theta) * ringRadius;

      const c = mixColor(pal.gold, pal.highlight, 0.35 + rand() * 0.65);
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.06 + rand() * 0.09;
    } else {
      // Layered foliage pine cone body with tiered scallop branches
      const u = 1 - Math.pow(rand(), 0.62); // more particles near lush lower tiers
      const tierCount = 7;
      const tierFrac = (u * tierCount) % 1;
      const tierFlare = 0.72 + (1 - tierFrac) * 0.36;
      const maxR = (1 - u) * 2.02 * tierFlare + 0.05;
      // Concentrate toward outer luminous shell while keeping soft volumetric core
      const radialBias = 0.38 + 0.62 * Math.pow(rand(), 0.45);
      const radius = maxR * radialBias;
      const theta = rand() * Math.PI * 2;
      const y = baseY + u * treeHeight + (rand() - 0.5) * 0.12;

      positions[i3] = Math.cos(theta) * radius;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(theta) * radius;

      const c = mixColor(pal.foliageA, pal.foliageB, Math.min(1, u * 0.65 + radialBias * 0.55));
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.065 + rand() * 0.085;
    }
  }

  return { positions, colors, sizes };
}

/**
 * Generates a luminous 3D volumetric heart for Valentine / Anniversary orders.
 */
function generateHeart(count: number, theme: ThemeId): ParticleFormation {
  const rand = seededRandom(2142027);
  const pal = PALETTES[theme];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const t = rand() * Math.PI * 2;
    const shell = 0.45 + 0.55 * Math.pow(rand(), 0.4);
    const xBase = 16 * Math.pow(Math.sin(t), 3);
    const yBase =
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const depth = (rand() - 0.5) * 7.5 * Math.sin(Math.acos(Math.min(1, shell * 0.85)));

    positions[i3] = (xBase * shell) * 0.145;
    positions[i3 + 1] = (yBase * shell) * 0.145 + 0.25;
    positions[i3 + 2] = depth * 0.15;

    const c =
      rand() < 0.65
        ? mixColor(pal.accent, pal.highlight, rand() * 0.55)
        : mixColor(pal.gold, pal.highlight, rand() * 0.7);
    colors[i3] = c[0];
    colors[i3 + 1] = c[1];
    colors[i3 + 2] = c[2];
    sizes[i] = 0.08 + rand() * 0.11;
  }

  return { positions, colors, sizes };
}

/**
 * Generates a 3D multi-tier glowing birthday cake with flickering candles.
 */
function generateBirthdayCake(count: number, theme: ThemeId): ParticleFormation {
  const rand = seededRandom(88882026);
  const pal = PALETTES[theme];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const flameCount = Math.floor(count * 0.12);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i < flameCount) {
      // 5 glowing candles & flames on top tier
      const candleIdx = i % 5;
      const angle = (candleIdx / 5) * Math.PI * 2;
      const cx = Math.cos(angle) * 0.72;
      const cz = Math.sin(angle) * 0.72;
      const isFlame = rand() > 0.45;
      if (isFlame) {
        const fy = rand() * 0.48;
        const fr = (1 - fy / 0.48) * 0.12;
        const fa = rand() * Math.PI * 2;
        positions[i3] = cx + Math.cos(fa) * fr;
        positions[i3 + 1] = 1.65 + fy;
        positions[i3 + 2] = cz + Math.sin(fa) * fr;
        const c = mixColor(pal.gold, pal.highlight, 0.5 + rand() * 0.5);
        colors[i3] = c[0];
        colors[i3 + 1] = c[1];
        colors[i3 + 2] = c[2];
        sizes[i] = 0.12 + rand() * 0.1;
      } else {
        positions[i3] = cx + (rand() - 0.5) * 0.08;
        positions[i3 + 1] = 0.95 + rand() * 0.68;
        positions[i3 + 2] = cz + (rand() - 0.5) * 0.08;
        colors[i3] = pal.highlight[0];
        colors[i3 + 1] = pal.highlight[1];
        colors[i3 + 2] = pal.highlight[2];
        sizes[i] = 0.08;
      }
    } else {
      const upper = rand() > 0.58;
      const theta = rand() * Math.PI * 2;
      const maxR = upper ? 1.22 : 1.92;
      const onRim = rand() > 0.28;
      const r = onRim ? maxR * (0.88 + rand() * 0.12) : maxR * Math.sqrt(rand());
      const y = upper ? -0.15 + rand() * 1.1 : -1.55 + rand() * 1.35;
      positions[i3] = Math.cos(theta) * r;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(theta) * r;

      const c =
        rand() < 0.4
          ? pal.gold
          : rand() < 0.72
            ? mixColor(pal.accent, pal.highlight, rand() * 0.5)
            : pal.highlight;
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.075 + rand() * 0.09;
    }
  }

  return { positions, colors, sizes };
}

/**
 * Generates a festive 3D glowing palace lantern for New Year / Spring Festival.
 */
function generateLantern(count: number, theme: ThemeId): ParticleFormation {
  const rand = seededRandom(20270101);
  const pal = PALETTES[theme];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const tasselCount = Math.floor(count * 0.14);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i < tasselCount) {
      // Hanging golden silk tassel underneath
      const y = -1.65 - rand() * 1.45;
      const spread = 0.12 + ((-1.65 - y) / 1.45) * 0.28;
      const theta = rand() * Math.PI * 2;
      positions[i3] = Math.cos(theta) * spread * rand();
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(theta) * spread * rand();
      const c = mixColor(pal.gold, pal.highlight, rand() * 0.5);
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = 0.08 + rand() * 0.08;
    } else {
      // Ribbed oblate lantern sphere + golden top/bottom rims
      const phi = (rand() - 0.5) * Math.PI * 0.88;
      const theta = rand() * Math.PI * 2;
      const rib = 1 + 0.08 * Math.cos(theta * 12);
      const r = 1.95 * Math.cos(phi) * rib;
      const y = 0.25 + 1.72 * Math.sin(phi);
      positions[i3] = Math.cos(theta) * r;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(theta) * r;

      const isRim = Math.abs(phi) > 1.1;
      const c = isRim
        ? mixColor(pal.gold, pal.highlight, 0.5)
        : mixColor(pal.accent, pal.gold, 0.18 + rand() * 0.38);
      colors[i3] = c[0];
      colors[i3 + 1] = c[1];
      colors[i3 + 2] = c[2];
      sizes[i] = isRim ? 0.12 : 0.08 + rand() * 0.085;
    }
  }

  return { positions, colors, sizes };
}

export function generateHolidayFormation(
  holiday: HolidayType,
  count: number,
  theme: ThemeId
): ParticleFormation {
  switch (holiday) {
    case 'valentine':
      return generateHeart(count, theme);
    case 'birthday':
      return generateBirthdayCake(count, theme);
    case 'newyear':
    case 'spring':
      return generateLantern(count, theme);
    case 'christmas':
    default:
      return generateChristmasTree(count, theme);
  }
}

export function getSculptureLabel(holiday: HolidayType): { icon: string; name: string } {
  switch (holiday) {
    case 'valentine':
      return { icon: '💖', name: '粒子爱心' };
    case 'birthday':
      return { icon: '🎂', name: '星光蛋糕' };
    case 'newyear':
    case 'spring':
      return { icon: '🏮', name: '祈福花灯' };
    case 'christmas':
    default:
      return { icon: '🎄', name: '粒子圣诞树' };
  }
}
