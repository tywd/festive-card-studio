import { useCallback, useEffect, useRef, useState } from 'react';
import type { CardOrderConfig } from '../types/card';

export interface AuroraLakeChristmasProps {
  order: CardOrderConfig;
  isOpened: boolean;
  autoplayMode: boolean;
  replayKey: number;
  parallax: { x: number; y: number };
  onOpen: () => void;
  onUpdateRecipient?: (name: string) => void;
}

interface TreeParticle {
  u: number; // 0 (top) .. 1 (bottom)
  angle: number;
  coneFactor: number; // precomputed (0.03 + 0.97*u^0.88) * scallop * radialScale
  droopFactor: number; // precomputed radialScale^1.5 * 0.025
  size: number;
  kind: 'frost' | 'diamond' | 'gold' | 'deep';
  twinkleSpeed: number;
  twinklePhase: number;
}

interface VortexParticle {
  arm: number;
  t: number; // 0..1 radius along spiral
  angleOffset: number;
  size: number;
  isGold: boolean;
  twinklePhase: number;
  burstVx: number;
  burstVy: number;
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayPhase: number;
  alpha: number;
}

interface SkyStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  tint: string;
}

interface ChaletInfo {
  x: number; // normalized 0..1
  w: number; // normalized
  h: number;
  glow: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  history: Array<{ x: number; y: number }>;
}

interface FireworkBurst {
  sparks: FireworkSpark[];
  age: number;
}

interface CometDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
}

interface OffscreenScenery {
  width: number;
  height: number;
  dpr: number;
  horizonY: number;
  canvas: HTMLCanvasElement;
  lakeReflection: HTMLCanvasElement;
  baubleBranches: HTMLCanvasElement;
  chalets: ChaletInfo[];
}

// Deterministic PRNG so mountains, village, and tree geometry are always balanced
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const k = 1 - clamp01(t);
  return 1 - k * k * k * k;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Draw a 4-pointed diamond star sparkle with optional horizontal anamorphic streak
function drawStarFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  color = '#fff4cc',
  anamorphicLen = 0
) {
  if (alpha <= 0.01 || radius <= 0.3) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.globalCompositeOperation = 'lighter';

  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.28, color);
  glow.addColorStop(1, 'rgba(255, 215, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  if (anamorphicLen > 1) {
    const streak = ctx.createLinearGradient(x - anamorphicLen, y, x + anamorphicLen, y);
    streak.addColorStop(0, 'rgba(255, 240, 195, 0)');
    streak.addColorStop(0.42, 'rgba(255, 236, 185, 0.32)');
    streak.addColorStop(0.5, 'rgba(255, 252, 238, 0.92)');
    streak.addColorStop(0.58, 'rgba(255, 236, 185, 0.32)');
    streak.addColorStop(1, 'rgba(255, 240, 195, 0)');
    ctx.fillStyle = streak;
    ctx.fillRect(x - anamorphicLen, y - 1.2, anamorphicLen * 2, 2.4);
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  const s = radius * 1.45;
  const w = Math.max(0.8, radius * 0.16);
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + w, y - w);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + w, y + w);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - w, y + w);
  ctx.lineTo(x - s, y);
  ctx.lineTo(x - w, y - w);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draw the crisp 6-pointed geometric crystal snowflake from Act 0 (k1_intro.jpg)
function drawCrystalSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(alpha);
  ctx.globalCompositeOperation = 'lighter';

  // Soft icy-blue radial aura + wide horizontal flare
  const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.2);
  aura.addColorStop(0, 'rgba(215, 238, 255, 0.45)');
  aura.addColorStop(0.4, 'rgba(130, 185, 245, 0.16)');
  aura.addColorStop(1, 'rgba(70, 130, 210, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const flareW = radius * 3.8;
  const flareGrad = ctx.createLinearGradient(-flareW, 0, flareW, 0);
  flareGrad.addColorStop(0, 'rgba(200, 232, 255, 0)');
  flareGrad.addColorStop(0.45, 'rgba(220, 240, 255, 0.28)');
  flareGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.72)');
  flareGrad.addColorStop(0.55, 'rgba(220, 240, 255, 0.28)');
  flareGrad.addColorStop(1, 'rgba(200, 232, 255, 0)');
  ctx.fillStyle = flareGrad;
  ctx.fillRect(-flareW, -1.1, flareW * 2, 2.2);

  ctx.rotate(rotation);
  ctx.strokeStyle = 'rgba(232, 244, 255, 0.92)';
  ctx.lineCap = 'round';

  // Inner crystalline hexagonal web
  for (const hexR of [radius * 0.22, radius * 0.4]) {
    ctx.lineWidth = hexR === radius * 0.22 ? 1.15 : 0.9;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * hexR;
      const py = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 6 symmetric dendritic crystal arms
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    // Branch chevrons at 3 heights
    const branches = [
      { y: -radius * 0.45, len: radius * 0.22, w: 1.05 },
      { y: -radius * 0.68, len: radius * 0.28, w: 1.0 },
      { y: -radius * 0.86, len: radius * 0.16, w: 0.85 },
    ];
    for (const b of branches) {
      ctx.lineWidth = b.w;
      ctx.beginPath();
      ctx.moveTo(0, b.y);
      ctx.lineTo(-b.len * 0.72, b.y - b.len * 0.65);
      ctx.moveTo(0, b.y);
      ctx.lineTo(b.len * 0.72, b.y - b.len * 0.65);
      ctx.stroke();
    }

    // Tiny crystal diamond tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -radius, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// Draw the hollow 5-pointed wireframe golden star on the tree summit (k3, k5, k6)
function drawWireframeCrownStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  alpha: number,
  flareScale = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(alpha);
  ctx.globalCompositeOperation = 'lighter';

  // Warm radiant halo
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR * 3.4);
  halo.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
  halo.addColorStop(0.22, 'rgba(255, 222, 132, 0.55)');
  halo.addColorStop(0.55, 'rgba(244, 178, 72, 0.16)');
  halo.addColorStop(1, 'rgba(244, 178, 72, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Wide horizontal anamorphic lens flare streak
  const flareW = outerR * 9.5 * flareScale;
  const streak = ctx.createLinearGradient(-flareW, 0, flareW, 0);
  streak.addColorStop(0, 'rgba(255, 232, 165, 0)');
  streak.addColorStop(0.35, 'rgba(255, 224, 150, 0.16)');
  streak.addColorStop(0.5, 'rgba(255, 250, 230, 0.82)');
  streak.addColorStop(0.65, 'rgba(255, 224, 150, 0.16)');
  streak.addColorStop(1, 'rgba(255, 232, 165, 0)');
  ctx.fillStyle = streak;
  ctx.fillRect(-flareW, -1.2, flareW * 2, 2.4);

  // Outer 5-point star outline + inner star geometry (double-pass glow, zero shadowBlur overhead)
  const innerR = outerR * 0.4;
  ctx.lineJoin = 'miter';

  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 213, 115, 0.42)';
  ctx.lineWidth = Math.max(4.5, outerR * 0.28);
  ctx.stroke();
  ctx.strokeStyle = '#fff1be';
  ctx.lineWidth = Math.max(1.25, outerR * 0.085);
  ctx.stroke();

  // Inner radial spokes from center to the 5 star points for faceted hollow look
  ctx.lineWidth = Math.max(0.85, outerR * 0.045);
  ctx.strokeStyle = 'rgba(255, 242, 198, 0.78)';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
  }
  ctx.stroke();

  ctx.restore();
}

// Create a cached tiny radial glow sprite for silky diamond-stardust particles (zero hard circle edges!)
function createGlowSprite(
  coreColor: string,
  midColor: string,
  edgeColor: string,
  size = 24
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d')!;
  const grad = gctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.65, edgeColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

// Pre-bake a horizontal gradient strip sprite (eliminates hundreds of per-frame createLinearGradient calls!)
function createHorizontalStripSprite(stops: Array<[number, string]>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 2;
  const gctx = c.getContext('2d')!;
  const grad = gctx.createLinearGradient(0, 0, 64, 0);
  for (const [pos, col] of stops) grad.addColorStop(pos, col);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 64, 2);
  return c;
}

// Pre-bake a vertical aurora curtain gradient strip (eliminates 176 per-frame createLinearGradient calls!)
function createVerticalStripSprite(stops: Array<[number, string]>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 128;
  const gctx = c.getContext('2d')!;
  const grad = gctx.createLinearGradient(0, 128, 0, 0);
  for (const [pos, col] of stops) grad.addColorStop(pos, col);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 2, 128);
  return c;
}

// Midpoint-displacement fractal ridge generator for natural craggy Alpine mountain peaks
function generateAlpineRidge(
  anchors: Array<{ x: number; y: number }>,
  horizonY: number,
  subdivisions: number,
  roughness: number,
  rng: () => number
): Array<{ x: number; y: number }> {
  let pts = anchors.map((p) => ({ ...p }));
  let disp = roughness;
  for (let step = 0; step < subdivisions; step++) {
    const next: Array<{ x: number; y: number }> = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const baseH = Math.max(0, horizonY - (a.y + b.y) * 0.5);
      const jitter = (rng() - 0.48) * disp * Math.min(1, baseH / 85 + 0.15);
      const my = Math.min(horizonY - 2, (a.y + b.y) * 0.5 + jitter);
      next.push({ x: mx, y: my }, b);
    }
    pts = next;
    disp *= 0.54;
  }
  return pts;
}

// Draw a miniature snow-dusted evergreen tree silhouette on the offscreen scenery
function drawShorePine(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  w: number,
  snowTint = 0.75
) {
  ctx.save();
  // Dark evergreen body
  ctx.fillStyle = '#0c1c34';
  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const ty0 = baseY - h + (t * h * 0.22);
    const ty1 = baseY - h * (0.62 - t * 0.19);
    const tw = w * (0.38 + t * 0.24);
    ctx.beginPath();
    ctx.moveTo(x, ty0);
    ctx.lineTo(x + tw * 0.5, ty1);
    ctx.lineTo(x - tw * 0.5, ty1);
    ctx.closePath();
    ctx.fill();

    // Moonlit snow cap on top edge of each bough
    ctx.fillStyle = `rgba(182, 212, 245, ${0.28 * snowTint})`;
    ctx.beginPath();
    ctx.moveTo(x, ty0);
    ctx.lineTo(x + tw * 0.34, ty0 + (ty1 - ty0) * 0.45);
    ctx.lineTo(x - tw * 0.24, ty0 + (ty1 - ty0) * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0c1c34';
  }
  ctx.restore();
}

// Draw a warm-lit snowy alpine wooden chalet
function drawAlpineChalet(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  rng: () => number
) {
  ctx.save();
  // Warm snow-spill halo on ground around cabin
  const spill = ctx.createRadialGradient(x, baseY - h * 0.2, 2, x, baseY, w * 1.45);
  spill.addColorStop(0, 'rgba(255, 192, 92, 0.36)');
  spill.addColorStop(0.5, 'rgba(255, 152, 58, 0.12)');
  spill.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.ellipse(x, baseY + h * 0.06, w * 1.45, h * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark timber cabin body
  ctx.fillStyle = '#1d1616';
  ctx.fillRect(x - w * 0.46, baseY - h * 0.62, w * 0.92, h * 0.62);

  // Gable triangle
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, baseY - h * 0.6);
  ctx.lineTo(x, baseY - h * 1.06);
  ctx.lineTo(x + w * 0.5, baseY - h * 0.6);
  ctx.closePath();
  ctx.fill();

  // Thick snow-covered roof overhang
  const roofGrad = ctx.createLinearGradient(x, baseY - h * 1.12, x, baseY - h * 0.56);
  roofGrad.addColorStop(0, '#e5f1ff');
  roofGrad.addColorStop(1, '#8caad1');
  ctx.strokeStyle = roofGrad;
  ctx.lineWidth = Math.max(2.2, h * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.56, baseY - h * 0.57);
  ctx.lineTo(x, baseY - h * 1.08);
  ctx.lineTo(x + w * 0.56, baseY - h * 0.57);
  ctx.stroke();

  // Warm glowing grid-paned windows
  const cols = w > 28 ? 3 : 2;
  const rows = h > 22 ? 2 : 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rng() < 0.14) continue;
      const wx = x - w * 0.32 + (c + 0.5) * ((w * 0.64) / cols);
      const wy = baseY - h * (0.18 + r * 0.26);
      const ww = Math.max(2.6, (w * 0.46) / cols);
      const wh = Math.max(2.8, h * 0.18);

      ctx.shadowColor = '#ffae38';
      ctx.shadowBlur = 8;
      ctx.fillStyle = r === 0 && c === 1 ? '#fff4be' : '#ffc55a';
      ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
    }
  }
  ctx.restore();
}

// Draw intricate snow-frosted macro pine branches for Act 2 (k4_bauble.jpg)
function buildFrostedBranchesCanvas(w: number, h: number, dpr: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(dpr, dpr);

  const rng = mulberry32(20261224);

  const drawFrostedBough = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    needleLen: number,
    density: number,
    curve: number
  ) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const baseAngle = Math.atan2(dy, dx);

    // Subtle dark-blue branch core
    ctx.strokeStyle = 'rgba(18, 32, 54, 0.85)';
    ctx.lineWidth = Math.max(2, needleLen * 0.14);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(
      (x0 + x1) * 0.5,
      (y0 + y1) * 0.5 + curve,
      x1,
      y1
    );
    ctx.stroke();

    for (let i = 0; i < density; i++) {
      const t = i / density;
      const omt = 1 - t;
      const bx = omt * omt * x0 + 2 * omt * t * ((x0 + x1) * 0.5) + t * t * x1;
      const by = omt * omt * y0 + 2 * omt * t * ((y0 + y1) * 0.5 + curve) + t * t * y1;
      const taper = 0.45 + 0.55 * Math.sin(t * Math.PI * 0.88 + 0.18);

      for (const side of [-1, 1]) {
        const spread = side * (0.42 + rng() * 0.72);
        const ang = baseAngle + spread;
        const len = needleLen * taper * (0.65 + rng() * 0.55);
        const nx = bx + Math.cos(ang) * len;
        const ny = by + Math.sin(ang) * len;

        const frost = rng();
        if (frost > 0.45) {
          ctx.strokeStyle =
            frost > 0.82
              ? `rgba(240, 248, 255, ${0.55 + rng() * 0.4})`
              : `rgba(176, 206, 236, ${0.35 + rng() * 0.4})`;
          ctx.lineWidth = 0.75 + rng() * 0.9;
        } else {
          ctx.strokeStyle = `rgba(54, 82, 118, ${0.42 + rng() * 0.35})`;
          ctx.lineWidth = 1.0 + rng() * 0.8;
        }
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Occasional crystalline snow tip glint
        if (frost > 0.91) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(nx, ny, 0.9 + rng() * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  };

  const scale = Math.min(w, h);
  // Sweeping upper-left main bough (holding the hanging ornament)
  drawFrostedBough(-w * 0.05, h * 0.14, w * 0.76, -h * 0.01, scale * 0.085, 260, h * 0.08);
  drawFrostedBough(-w * 0.04, h * 0.05, w * 0.52, h * 0.17, scale * 0.075, 200, h * 0.05);
  // Mid-left dramatic foreground frosted pine frond (where the golden comet emerges!)
  drawFrostedBough(-w * 0.06, h * 0.25, w * 0.26, h * 0.66, scale * 0.088, 210, h * 0.06);
  drawFrostedBough(-w * 0.05, h * 0.46, w * 0.2, h * 0.92, scale * 0.078, 170, h * 0.04);
  // Subtle lower-left & bottom-right framing frosted twigs
  drawFrostedBough(w * 0.08, h * 0.78, w * 0.36, h * 1.04, scale * 0.065, 130, -h * 0.04);
  drawFrostedBough(w * 1.04, h * 0.8, w * 0.8, h * 1.02, scale * 0.07, 130, -h * 0.04);

  return canvas;
}

// Pre-render the detailed snow-capped Alpine mountains, Milky Way sky, shore pines & cozy village
function buildAlpineScenery(w: number, h: number, dpr: number): OffscreenScenery {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // Separate mask canvas (mountains + village only, transparent sky) for crisp lake reflection
  const mountainMask = document.createElement('canvas');
  mountainMask.width = canvas.width;
  mountainMask.height = canvas.height;
  const mctx = mountainMask.getContext('2d')!;
  mctx.scale(dpr, dpr);

  const horizonY = h * 0.79;
  const isPortrait = w < h * 0.82;
  const rng = mulberry32(12252026);

  // 1. Deep Midnight Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#020612');
  skyGrad.addColorStop(0.38, '#051025');
  skyGrad.addColorStop(0.76, '#0c2040');
  skyGrad.addColorStop(1, '#19355c');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 4);

  // 2. Diagonal Milky Way Nebula Band (upper-left sloping down toward center-top, k2/k3/k5)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const mwSteps = 22;
  for (let i = 0; i < mwSteps; i++) {
    const t = i / (mwSteps - 1);
    const mx = lerp(w * 0.06, w * 0.36, t) + (rng() - 0.5) * w * 0.06;
    const my = lerp(h * 0.44, -h * 0.02, t) + (rng() - 0.5) * h * 0.05;
    const mr = Math.max(w, h) * (0.06 + rng() * 0.075);
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(132, 162, 245, 0.14)' : 'rgba(148, 128, 232, 0.11)');
    g.addColorStop(0.55, 'rgba(65, 96, 178, 0.05)');
    g.addColorStop(1, 'rgba(20, 35, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine Milky Way star clusters
  for (let i = 0; i < 240; i++) {
    const t = rng();
    const spread = (rng() - 0.5) * 0.14;
    const sx = lerp(w * 0.02, w * 0.38, t) + spread * w;
    const sy = lerp(h * 0.48, -h * 0.02, t) + (rng() - 0.5) * 0.14 * h;
    if (sy < 0 || sy > horizonY * 0.92) continue;
    ctx.fillStyle =
      rng() > 0.35
        ? `rgba(215, 230, 255, ${0.22 + rng() * 0.65})`
        : `rgba(182, 198, 255, ${0.2 + rng() * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.45 + rng() * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Helper to paint an organic craggy snow-capped Alpine range onto BOTH sky canvas and reflection mask canvas
  const paintAlpineRange = (
    target: CanvasRenderingContext2D,
    anchors: Array<{ x: number; y: number }>,
    baseColorTop: string,
    baseColorBot: string,
    drawSnowFacets: boolean,
    seed: number
  ) => {
    const rRng = mulberry32(seed);
    const pts = generateAlpineRidge(anchors, horizonY, 5, drawSnowFacets ? h * 0.055 : h * 0.032, rRng);
    target.save();

    // 1. Main craggy mountain silhouette
    const mGrad = target.createLinearGradient(0, horizonY * 0.34, 0, horizonY);
    mGrad.addColorStop(0, baseColorTop);
    mGrad.addColorStop(0.55, '#0f223d');
    mGrad.addColorStop(1, baseColorBot);
    target.fillStyle = mGrad;
    target.beginPath();
    target.moveTo(pts[0].x, horizonY);
    for (const p of pts) {
      target.lineTo(p.x, p.y);
    }
    target.lineTo(pts[pts.length - 1].x, horizonY);
    target.closePath();
    target.fill();

    if (drawSnowFacets) {
      // Clip inside mountain silhouette to paint organic moonlit snow ridges, gullies & crag striations
      target.save();
      target.clip();

      // Moonlit upper snow cap glow along the jagged crest
      target.strokeStyle = 'rgba(214, 234, 255, 0.72)';
      target.lineWidth = 2.2;
      target.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) target.moveTo(pts[i].x, pts[i].y);
        else target.lineTo(pts[i].x, pts[i].y);
      }
      target.stroke();

      // Paint organic sunlit/moonlit alpine snow-faces descending from local ridges
      for (let i = 2; i < pts.length - 2; i += 3) {
        const p = pts[i];
        const peakH = horizonY - p.y;
        if (peakH < h * 0.045) continue;

        const isLeftSlope = i < pts.length - 3 && pts[i + 2].y > p.y;
        const slopeDir = isLeftSlope ? 1 : -1;
        const spanX = (18 + rRng() * 44) * slopeDir;
        const spanY = peakH * (0.48 + rRng() * 0.42);

        const sGrad = target.createLinearGradient(p.x, p.y, p.x + spanX, p.y + spanY);
        if (slopeDir > 0) {
          sGrad.addColorStop(0, 'rgba(218, 236, 255, 0.54)');
          sGrad.addColorStop(0.38, 'rgba(136, 174, 218, 0.28)');
          sGrad.addColorStop(1, 'rgba(20, 42, 74, 0)');
        } else {
          sGrad.addColorStop(0, 'rgba(165, 200, 238, 0.24)');
          sGrad.addColorStop(0.45, 'rgba(22, 46, 82, 0.22)');
          sGrad.addColorStop(1, 'rgba(8, 18, 36, 0)');
        }

        target.fillStyle = sGrad;
        target.beginPath();
        target.moveTo(p.x, p.y);
        target.lineTo(p.x + spanX * 0.65, p.y + spanY * 0.36);
        target.lineTo(p.x + spanX * 1.15, p.y + spanY);
        target.lineTo(p.x + spanX * 0.12, p.y + spanY * 0.82);
        target.closePath();
        target.fill();
      }

      // Subtle atmospheric alpine valley mist near the mountain base
      const mist = target.createLinearGradient(0, horizonY - h * 0.09, 0, horizonY);
      mist.addColorStop(0, 'rgba(125, 168, 218, 0)');
      mist.addColorStop(1, 'rgba(155, 196, 238, 0.28)');
      target.fillStyle = mist;
      target.fillRect(0, horizonY - h * 0.09, w, h * 0.09);

      target.restore();
    }
    target.restore();
  };

  // Build distant misty mountain range anchors
  const farPeaks: Array<{ x: number; y: number }> = [
    { x: -w * 0.02, y: horizonY - h * (isPortrait ? 0.16 : 0.22) },
    { x: w * 0.12, y: horizonY - h * (isPortrait ? 0.2 : 0.27) },
    { x: w * 0.25, y: horizonY - h * (isPortrait ? 0.12 : 0.16) },
    { x: w * 0.4, y: horizonY - h * 0.05 },
    { x: w * 0.5, y: horizonY - h * 0.032 },
    { x: w * 0.62, y: horizonY - h * 0.06 },
    { x: w * 0.77, y: horizonY - h * (isPortrait ? 0.14 : 0.18) },
    { x: w * 0.9, y: horizonY - h * (isPortrait ? 0.21 : 0.28) },
    { x: w * 1.02, y: horizonY - h * (isPortrait ? 0.17 : 0.23) },
  ];

  // Build foreground dramatic snow-capped Alpine peaks (Left & Right framing valley)
  const leftPeaks: Array<{ x: number; y: number }> = [
    { x: -w * 0.02, y: horizonY - h * (isPortrait ? 0.21 : 0.29) },
    { x: w * 0.06, y: horizonY - h * (isPortrait ? 0.27 : 0.36) },
    { x: w * 0.12, y: horizonY - h * (isPortrait ? 0.21 : 0.27) },
    { x: w * 0.17, y: horizonY - h * (isPortrait ? 0.23 : 0.3) },
    { x: w * 0.24, y: horizonY - h * (isPortrait ? 0.14 : 0.18) },
    { x: w * 0.31, y: horizonY - h * (isPortrait ? 0.11 : 0.14) },
    { x: w * 0.38, y: horizonY - h * 0.055 },
    { x: w * 0.46, y: horizonY - h * 0.018 },
  ];

  const rightPeaks: Array<{ x: number; y: number }> = [
    { x: w * 0.54, y: horizonY - h * 0.018 },
    { x: w * 0.64, y: horizonY - h * 0.065 },
    { x: w * 0.72, y: horizonY - h * (isPortrait ? 0.13 : 0.17) },
    { x: w * 0.8, y: horizonY - h * (isPortrait ? 0.16 : 0.2) },
    { x: w * 0.87, y: horizonY - h * (isPortrait ? 0.21 : 0.27) },
    { x: w * 0.94, y: horizonY - h * (isPortrait ? 0.26 : 0.34) },
    { x: w * 1.02, y: horizonY - h * (isPortrait ? 0.22 : 0.28) },
  ];

  for (const target of [ctx, mctx]) {
    paintAlpineRange(target, farPeaks, '#234069', '#0d1d36', false, 101);
    paintAlpineRange(target, leftPeaks, '#1e3a62', '#09162b', true, 202);
    paintAlpineRange(target, rightPeaks, '#1f3b64', '#09162b', true, 303);

    // 3. Snowy Valley Bank along the shoreline
    const bankGrad = target.createLinearGradient(0, horizonY - h * 0.055, 0, horizonY + 4);
    bankGrad.addColorStop(0, '#c6ddf5');
    bankGrad.addColorStop(0.55, '#89acd4');
    bankGrad.addColorStop(1, '#5579a4');
    target.fillStyle = bankGrad;
    target.beginPath();
    target.moveTo(0, horizonY + 2);
    target.lineTo(0, horizonY - h * 0.028);
    target.bezierCurveTo(
      w * 0.22,
      horizonY - h * 0.052,
      w * 0.36,
      horizonY - h * 0.028,
      w * 0.5,
      horizonY - h * 0.036
    );
    target.bezierCurveTo(
      w * 0.66,
      horizonY - h * 0.046,
      w * 0.84,
      horizonY - h * 0.064,
      w,
      horizonY - h * 0.04
    );
    target.lineTo(w, horizonY + 2);
    target.closePath();
    target.fill();
  }

  // 4. Shore Pine Forest Silhouettes (Left & Right banks)
  const pineRng = mulberry32(8848);
  const drawPinesOn = (target: CanvasRenderingContext2D) => {
    // Left pines
    for (let i = 0; i < 24; i++) {
      const px = (i / 24) * w * 0.37 + (pineRng() - 0.5) * w * 0.018;
      const py = horizonY - h * (0.012 + pineRng() * 0.024);
      const ph = h * (0.022 + pineRng() * 0.038) * (px < w * 0.24 ? 1.15 : 0.72);
      drawShorePine(target, px, py, ph, ph * 0.54, 0.85);
    }
    // Right pines behind & around village
    for (let i = 0; i < 28; i++) {
      const px = w * 0.63 + (i / 28) * w * 0.38 + (pineRng() - 0.5) * w * 0.015;
      const py = horizonY - h * (0.016 + pineRng() * 0.032);
      const ph = h * (0.024 + pineRng() * 0.044);
      drawShorePine(target, px, py, ph, ph * 0.52, 0.8);
    }
  };
  drawPinesOn(ctx);
  // Reset seed so reflection mask has identical pines
  const mPineRng = mulberry32(8848);
  for (let i = 0; i < 24; i++) {
    const px = (i / 24) * w * 0.37 + (mPineRng() - 0.5) * w * 0.018;
    const py = horizonY - h * (0.012 + mPineRng() * 0.024);
    const ph = h * (0.022 + mPineRng() * 0.038) * (px < w * 0.24 ? 1.15 : 0.72);
    drawShorePine(mctx, px, py, ph, ph * 0.54, 0.7);
  }
  for (let i = 0; i < 28; i++) {
    const px = w * 0.63 + (i / 28) * w * 0.38 + (mPineRng() - 0.5) * w * 0.015;
    const py = horizonY - h * (0.016 + mPineRng() * 0.032);
    const ph = h * (0.024 + mPineRng() * 0.044);
    drawShorePine(mctx, px, py, ph, ph * 0.52, 0.7);
  }

  // 5. Cozy Warm-Lit Alpine Chalet Village (Right shore + tiny distant Left cabins)
  const chalets: ChaletInfo[] = [
    { x: 0.035, w: 0.024, h: 0.02, glow: 0.65 },
    { x: 0.072, w: 0.018, h: 0.015, glow: 0.5 },
    { x: 0.715, w: 0.028, h: 0.024, glow: 0.72 },
    { x: 0.755, w: 0.036, h: 0.032, glow: 0.88 },
    { x: 0.8, w: 0.03, h: 0.026, glow: 0.78 },
    { x: 0.845, w: 0.044, h: 0.038, glow: 0.96 },
    { x: 0.915, w: 0.06, h: 0.052, glow: 1.0 },
    { x: 0.968, w: 0.038, h: 0.034, glow: 0.84 },
  ];

  const chaletRngA = mulberry32(4242);
  const chaletRngB = mulberry32(4242);
  for (const ch of chalets) {
    const cw = Math.max(14, ch.w * w * (isPortrait ? 1.45 : 1));
    const cH = Math.max(12, ch.h * h * (isPortrait ? 0.95 : 1));
    const cx = ch.x * w;
    const cy = horizonY - h * (ch.x > 0.86 ? 0.026 : 0.018);
    drawAlpineChalet(ctx, cx, cy, cw, cH, chaletRngA);
    drawAlpineChalet(mctx, cx, cy, cw, cH, chaletRngB);
  }

  // Subtle icy shoreline rim glow
  ctx.fillStyle = 'rgba(210, 232, 255, 0.42)';
  ctx.fillRect(0, horizonY - 1, w, 2);

  // Subtle extreme-edge foreground frosted spruce needle twigs (organic framing!)
  const edgeRng = mulberry32(7711);
  const drawEdgeBoughs = (side: -1 | 1) => {
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const y0 = h * (0.12 + i * 0.11);
      const reach = w * (isPortrait ? 0.05 : 0.028) * (0.7 + edgeRng() * 0.65);
      const startX = side === -1 ? -4 : w + 4;
      const tipX = side === -1 ? reach : w - reach;
      const tipY = y0 + 10 + edgeRng() * 12;

      for (let n = 0; n < 36; n++) {
        const t = n / 35;
        const bx = lerp(startX, tipX, t);
        const by = lerp(y0, tipY, t);
        const nLen = (1 - t * 0.5) * 14;
        const ang = (side === -1 ? 0 : Math.PI) + (edgeRng() - 0.5) * 1.8;
        ctx.strokeStyle =
          edgeRng() > 0.45
            ? `rgba(182, 212, 244, ${0.28 + edgeRng() * 0.35})`
            : `rgba(14, 30, 52, ${0.65 + edgeRng() * 0.3})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang) * nLen, by + Math.sin(ang) * nLen);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
  drawEdgeBoughs(-1);
  drawEdgeBoughs(1);

  // Pre-flip mountainMask once into lakeReflection so drawMirrorLake needs zero per-frame scale(1,-1) transforms!
  const lakeReflection = document.createElement('canvas');
  lakeReflection.width = canvas.width;
  lakeReflection.height = Math.max(1, Math.floor((h - horizonY + h * 0.36) * dpr));
  const lrCtx = lakeReflection.getContext('2d')!;
  lrCtx.save();
  lrCtx.translate(0, 0);
  lrCtx.scale(1, -1);
  lrCtx.drawImage(
    mountainMask,
    0,
    0,
    mountainMask.width,
    horizonY * dpr,
    0,
    -horizonY * dpr,
    mountainMask.width,
    horizonY * dpr
  );
  lrCtx.restore();

  return {
    width: w,
    height: h,
    dpr,
    horizonY,
    canvas,
    lakeReflection,
    baubleBranches: buildFrostedBranchesCanvas(w, h, dpr),
    chalets,
  };
}

export default function AuroraLakeChristmasTemplate({
  order,
  isOpened,
  autoplayMode,
  replayKey,
  parallax,
  onOpen,
  onUpdateRecipient,
}: AuroraLakeChristmasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneryRef = useRef<OffscreenScenery | null>(null);
  const parallaxRef = useRef(parallax);
  const startedAtRef = useRef<number | null>(null);
  const fireworksRef = useRef<FireworkBurst[]>([]);
  const nextAutoFireworkRef = useRef<number>(13.9);
  const cometDustRef = useRef<CometDust[]>([]);

  // Reactive UI state for overlays (Intro CTA, Calligraphy reveal, Bottom-right Share Pill)
  const [introHidden, setIntroHidden] = useState(false);
  const [calligraphyState, setCalligraphyState] = useState({
    line1Progress: 0,
    line2Progress: 0,
    visible: false,
    showSharePill: false,
  });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [friendNameInput, setFriendNameInput] = useState(order.to || 'Yuki');
  const [copiedLink, setCopiedLink] = useState(false);

  parallaxRef.current = parallax;

  // Reset timeline on replayKey or opening state change
  useEffect(() => {
    fireworksRef.current = [];
    cometDustRef.current = [];
    nextAutoFireworkRef.current = 13.8;
    if (isOpened) {
      startedAtRef.current = performance.now();
      setIntroHidden(true);
      setCalligraphyState({
        line1Progress: 0,
        line2Progress: 0,
        visible: false,
        showSharePill: false,
      });
    } else {
      startedAtRef.current = null;
      setIntroHidden(false);
      setCalligraphyState({
        line1Progress: 0,
        line2Progress: 0,
        visible: false,
        showSharePill: false,
      });
    }
  }, [isOpened, replayKey]);

  // In autoplay recording mode (?autoplay=1), show the iconic Act 0 intro for 1.6s then auto-open
  useEffect(() => {
    if (!autoplayMode || isOpened) return;
    const timer = window.setTimeout(() => {
      onOpen();
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [autoplayMode, isOpened, onOpen]);

  // Spawn a golden chrysanthemum aerial firework burst
  const spawnFirework = useCallback((nx: number, ny: number, scale = 1) => {
    const sparks: FireworkSpark[] = [];
    const count = Math.round(58 + Math.random() * 28);
    const palette = ['#fff8dc', '#ffe394', '#ffca5c', '#f5a742', '#ffefd1'];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const ringFactor = i % 3 === 0 ? 0.52 + Math.random() * 0.25 : 0.78 + Math.random() * 0.32;
      const speed = (0.065 + Math.random() * 0.055) * ringFactor * scale;
      sparks.push({
        x: nx,
        y: ny,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 1.18 - 0.012,
        life: 0,
        maxLife: 1.55 + Math.random() * 0.9,
        color: palette[i % palette.length],
        size: 1.15 + Math.random() * 1.45,
        history: [{ x: nx, y: ny }],
      });
    }
    fireworksRef.current.push({ sparks, age: 0 });
    if (fireworksRef.current.length > 7) {
      fireworksRef.current.shift();
    }
  }, []);

  // Main 60fps Cinema Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rng = mulberry32(20261225);

    // Pre-generate 2,600 silky diamond-snow & warm-gold tree particles + pre-baked GPU sprites (zero per-frame gradient allocs!)
    const glowSprites = {
      frost: createGlowSprite('rgba(255,255,255,1)', 'rgba(225,242,255,0.75)', 'rgba(155,205,255,0.18)'),
      diamond: createGlowSprite('rgba(245,250,255,0.98)', 'rgba(170,214,255,0.68)', 'rgba(105,165,245,0.16)'),
      gold: createGlowSprite('rgba(255,252,235,1)', 'rgba(255,216,122,0.75)', 'rgba(245,168,58,0.18)'),
      deep: createGlowSprite('rgba(210,232,255,0.82)', 'rgba(120,168,225,0.48)', 'rgba(65,112,185,0.1)'),
      bokehGold: createGlowSprite('rgba(255,244,205,0.95)', 'rgba(255,207,120,0.78)', 'rgba(255,190,90,0.18)', 48),
      bokehAmber: createGlowSprite('rgba(255,210,135,0.85)', 'rgba(230,157,69,0.6)', 'rgba(210,120,40,0.12)', 48),
      bokehBlue: createGlowSprite('rgba(160,210,255,0.8)', 'rgba(88,137,196,0.55)', 'rgba(55,95,165,0.1)', 48),
      waterGold: createHorizontalStripSprite([
        [0, 'rgba(255, 190, 88, 0)'],
        [0.5, 'rgba(255, 214, 122, 1)'],
        [1, 'rgba(255, 190, 88, 0)'],
      ]),
      waterAmber: createHorizontalStripSprite([
        [0, 'rgba(255, 168, 66, 0)'],
        [0.5, 'rgba(255, 174, 72, 1)'],
        [1, 'rgba(255, 168, 66, 0)'],
      ]),
      waterTree: createHorizontalStripSprite([
        [0, 'rgba(180, 212, 255, 0)'],
        [0.28, 'rgba(195, 224, 255, 0.8)'],
        [0.5, 'rgba(255, 232, 168, 1)'],
        [0.72, 'rgba(195, 224, 255, 0.8)'],
        [1, 'rgba(180, 212, 255, 0)'],
      ]),
      auroraTeal: createVerticalStripSprite([
        [0, 'rgba(24, 224, 190, 0)'],
        [0.18, 'rgba(24, 224, 190, 1)'],
        [0.58, 'rgba(18, 128, 178, 0.58)'],
        [1, 'rgba(18, 128, 178, 0)'],
      ]),
      auroraViolet: createVerticalStripSprite([
        [0, 'rgba(168, 92, 248, 0)'],
        [0.18, 'rgba(168, 92, 248, 1)'],
        [0.58, 'rgba(110, 48, 206, 0.58)'],
        [1, 'rgba(110, 48, 206, 0)'],
      ]),
    };
    const treeParticles: TreeParticle[] = [];
    const PARTICLE_COUNT = 2100;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Bias density slightly toward lower wider boughs for rich natural evergreen volume
      const u = Math.pow(rng(), 0.72);
      const angle = rng() * Math.PI * 2;
      const shellBias = rng() > 0.26 ? 0.7 + rng() * 0.36 : 0.16 + rng() * 0.58;
      const boughScallop = 0.84 + 0.16 * Math.sin(u * 12.0 * Math.PI * 2);
      const coneFactor = (0.03 + 0.97 * Math.pow(u, 0.88)) * boughScallop * shellBias;
      const droopFactor = Math.pow(shellBias, 1.5) * 0.025;
      const colorRoll = rng();
      const kind: TreeParticle['kind'] =
        colorRoll < 0.48
          ? 'frost'
          : colorRoll < 0.76
            ? 'diamond'
            : colorRoll < 0.93
              ? 'gold'
              : 'deep';
      treeParticles.push({
        u,
        angle,
        coneFactor,
        droopFactor,
        size: 0.72 + rng() * 1.52,
        kind,
        twinkleSpeed: 1.8 + rng() * 4.4,
        twinklePhase: rng() * Math.PI * 2,
      });
    }

    // Pre-generate 2,200 golden lake spiral vortex particles (Act 0 + Act 1 implosion/fountain)
    const vortexParticles: VortexParticle[] = [];
    const VORTEX_COUNT = 2200;
    for (let i = 0; i < VORTEX_COUNT; i++) {
      const arm = i % 5;
      const t = Math.pow(rng(), 0.82);
      const spread = (rng() - 0.5) * (0.28 + t * 0.48);
      const burstAng = -Math.PI / 2 + (rng() - 0.5) * 1.45;
      const burstSpd = 0.25 + rng() * 0.85;
      vortexParticles.push({
        arm,
        t,
        angleOffset: spread,
        size: 0.7 + rng() * 1.65,
        isGold: rng() > 0.24,
        twinklePhase: rng() * Math.PI * 2,
        burstVx: Math.cos(burstAng) * burstSpd,
        burstVy: Math.sin(burstAng) * burstSpd,
      });
    }

    // Pre-generate sky stars
    const skyStars: SkyStar[] = [];
    for (let i = 0; i < 230; i++) {
      const tintRoll = rng();
      skyStars.push({
        x: rng(),
        y: rng() * 0.76,
        r: 0.5 + rng() * 1.45,
        phase: rng() * Math.PI * 2,
        speed: 1.1 + rng() * 2.8,
        tint: tintRoll > 0.75 ? '#ffe7b3' : tintRoll > 0.4 ? '#d4e8ff' : '#ffffff',
      });
    }

    // Pre-generate gentle falling snowflakes
    const snowFlakes: SnowFlake[] = [];
    for (let i = 0; i < 120; i++) {
      snowFlakes.push({
        x: rng(),
        y: rng(),
        r: 0.9 + rng() * 2.1,
        vy: 0.018 + rng() * 0.036,
        vx: (rng() - 0.5) * 0.012,
        swayPhase: rng() * Math.PI * 2,
        alpha: 0.25 + rng() * 0.65,
      });
    }

    // Pre-generate Act 2 bokeh light orbs (using pre-baked orb sprites for 60fps zero-gradient rendering)
    const bokehOrbs: Array<{
      x: number;
      y: number;
      r: number;
      sprite: HTMLCanvasElement;
      phase: number;
      alpha: number;
    }> = [];
    for (let strand = 0; strand < 3; strand++) {
      const yStart = 0.38 + strand * 0.22;
      const yEnd = 0.05 + strand * 0.22;
      for (let k = 0; k < 18; k++) {
        const f = k / 17;
        bokehOrbs.push({
          x: f + (rng() - 0.5) * 0.025,
          y: lerp(yStart, yEnd, f) + Math.sin(f * Math.PI * 2) * 0.03,
          r: 4.5 + rng() * 6.5,
          sprite: glowSprites.bokehGold,
          phase: rng() * Math.PI * 2,
          alpha: 0.38 + rng() * 0.52,
        });
      }
    }
    for (let i = 0; i < 40; i++) {
      bokehOrbs.push({
        x: rng(),
        y: rng(),
        r: 12 + rng() * 26,
        sprite: rng() > 0.45 ? glowSprites.bokehAmber : glowSprites.bokehBlue,
        phase: rng() * Math.PI * 2,
        alpha: 0.1 + rng() * 0.16,
      });
    }

    // Pre-generate radial warp speed streaks (transitions into & out of Act 2)
    const warpStreaks = Array.from({ length: 140 }, () => ({
      angle: rng() * Math.PI * 2,
      offset: rng(),
      speed: 0.7 + rng() * 1.4,
      width: 0.7 + rng() * 1.6,
      isGold: rng() > 0.32,
    }));

    // Pre-generate Act 3 shockwave speed-sparks
    const shockSparks = Array.from({ length: 84 }, () => ({
      angle: rng() * Math.PI * 2,
      speed: 0.55 + rng() * 0.9,
      len: 0.03 + rng() * 0.055,
      offset: rng() * 0.15,
    }));

    let viewW = 1;
    let viewH = 1;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      viewW = Math.max(1, Math.round(rect.width));
      viewH = Math.max(1, Math.round(rect.height));
      const maxDpr = viewW >= 1100 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      sceneryRef.current = buildAlpineScenery(viewW, viewH, dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    // Draw the luminous hero Christmas tree (supports Act 1 build, Act 3 dark+ignite wave, Act 4 full sparkle, and Act 2 miniature!)
    const drawHeroTree = (
      target: CanvasRenderingContext2D,
      cx: number,
      baseY: number,
      treeH: number,
      treeR: number,
      nowSec: number,
      opts: {
        buildProgress: number; // 0..1 bottom-to-top growth
        litLevel: number; // 0.08 (dark pine) .. 1 (fully lit)
        igniteWaveY: number; // -1 inactive, or 0..1.4 top-to-bottom golden ignition wave
        starAlpha: number;
        starFlare: number;
        isMiniature?: boolean;
      }
    ) => {
      const topY = baseY - treeH;
      const { buildProgress, litLevel, igniteWaveY, starAlpha, starFlare, isMiniature } = opts;

      // 1. Dark snow-frosted evergreen silhouette base (single shared gradient, zero per-tier allocs!)
      if (buildProgress > 0.05) {
        target.save();
        const silhouetteAlpha = Math.min(1, buildProgress * 1.25);
        target.globalAlpha = silhouetteAlpha;
        const tiers = isMiniature ? 7 : 11;
        const bodyGrad = target.createLinearGradient(cx, topY, cx, baseY);
        bodyGrad.addColorStop(0, '#0f223b');
        bodyGrad.addColorStop(1, '#071324');
        target.fillStyle = bodyGrad;
        target.beginPath();
        for (let i = 0; i < tiers; i++) {
          const uTop = i / tiers;
          const uBot = (i + 1.18) / tiers;
          const tierReveal = clamp01((buildProgress - (1 - uBot)) * 4.5);
          if (tierReveal <= 0.01) continue;

          const y0 = topY + uTop * treeH;
          const y1 = topY + Math.min(1.01, uBot) * treeH;
          const r1 = treeR * (0.14 + 0.86 * Math.pow(uBot, 0.9)) * tierReveal;

          target.moveTo(cx, y0);
          target.quadraticCurveTo(cx + r1 * 0.65, lerp(y0, y1, 0.72), cx + r1, y1);
          target.quadraticCurveTo(cx, y1 + treeH * 0.024, cx - r1, y1);
          target.quadraticCurveTo(cx - r1 * 0.65, lerp(y0, y1, 0.72), cx, y0);
        }
        target.fill();
        target.restore();
      }

      // 2. Soft volumetric inner glow behind the diamond needles
      if (litLevel > 0.12 && buildProgress > 0.15) {
        target.save();
        target.globalCompositeOperation = 'lighter';
        const innerGlow = target.createRadialGradient(
          cx,
          topY + treeH * 0.56,
          treeR * 0.08,
          cx,
          topY + treeH * 0.58,
          treeR * 1.15
        );
        innerGlow.addColorStop(0, `rgba(218, 236, 255, ${0.26 * litLevel * buildProgress})`);
        innerGlow.addColorStop(0.5, `rgba(148, 192, 245, ${0.12 * litLevel * buildProgress})`);
        innerGlow.addColorStop(1, 'rgba(80, 130, 210, 0)');
        target.fillStyle = innerGlow;
        target.beginPath();
        target.ellipse(cx, topY + treeH * 0.58, treeR * 1.15, treeH * 0.55, 0, 0, Math.PI * 2);
        target.fill();
        target.restore();
      }

      // 3. Warm golden trunk light pillar & snow reflection pool at tree base (k6_finale.jpg)
      const baseLit =
        igniteWaveY >= 0
          ? clamp01((igniteWaveY - 0.82) * 3.5)
          : litLevel * clamp01(buildProgress * 1.4);
      if (baseLit > 0.05) {
        target.save();
        target.globalCompositeOperation = 'lighter';
        const trunkW = Math.max(3, treeR * 0.068);
        const trunkH = treeH * 0.085;
        const trunkGrad = target.createLinearGradient(cx, baseY - trunkH, cx, baseY + 6);
        trunkGrad.addColorStop(0, `rgba(255, 224, 150, ${0.42 * baseLit})`);
        trunkGrad.addColorStop(0.55, `rgba(255, 242, 200, ${0.9 * baseLit})`);
        trunkGrad.addColorStop(1, `rgba(255, 215, 135, ${0.3 * baseLit})`);
        target.fillStyle = trunkGrad;
        target.fillRect(cx - trunkW / 2, baseY - trunkH, trunkW, trunkH + 4);

        const poolGrad = target.createRadialGradient(cx, baseY + 2, 2, cx, baseY + 2, treeR * 0.68);
        poolGrad.addColorStop(0, `rgba(255, 242, 200, ${0.46 * baseLit})`);
        poolGrad.addColorStop(0.45, `rgba(255, 214, 145, ${0.15 * baseLit})`);
        poolGrad.addColorStop(1, 'rgba(180, 210, 255, 0)');
        target.fillStyle = poolGrad;
        target.beginPath();
        target.ellipse(cx, baseY + 2, treeR * 0.68, treeH * 0.042, 0, 0, Math.PI * 2);
        target.fill();
        target.restore();
      }

      // 4. Layered 3D Crystalline Frost & Sparkle Particles (precomputed geometry + silky glow sprites!)
      target.save();
      target.globalCompositeOperation = 'lighter';
      const step = isMiniature ? 5 : 1;
      const rot = nowSec * 0.14;
      const growthTopU = 1 - buildProgress; // 1 at start, 0 when complete

      for (let i = 0; i < treeParticles.length; i += step) {
        const p = treeParticles[i];
        if (p.u < growthTopU) continue;

        const ang = p.angle + rot;
        const depth = Math.sin(ang); // -1 back .. +1 front
        // Back-face culling: skip particles occluded behind the dark pine body (saves ~40% fill-rate!)
        if (depth < -0.25) continue;

        const coneR = treeR * p.coneFactor;
        const px = cx + Math.cos(ang) * coneR;
        const py = topY + p.u * treeH + p.droopFactor * treeH + depth * treeH * 0.008;

        // Local brightness modulated by Act 1 build edge & Act 3 top-down ignition cascade
        let localLit = litLevel;
        let goldFlash = 0;
        if (igniteWaveY >= 0) {
          const distFromWave = igniteWaveY - p.u;
          if (distFromWave < -0.08) {
            localLit = 0.13; // dim moonlit snowy needles awaiting ignition
          } else if (distFromWave < 0.16) {
            // Blazing golden ignition wavefront (k5_ignite.jpg!)
            goldFlash = 1 - Math.abs(distFromWave - 0.04) / 0.14;
            localLit = lerp(0.25, 1.2, clamp01((distFromWave + 0.08) / 0.2));
          } else {
            localLit = 1.0;
          }
        }

        const buildFade = clamp01((p.u - growthTopU) * 7.5);
        const twinkle = 0.58 + 0.42 * Math.sin(nowSec * p.twinkleSpeed + p.twinklePhase);
        const depthAlpha = 0.52 + 0.48 * ((depth + 0.25) / 1.25);
        const alpha = clamp01(buildFade * twinkle * depthAlpha * localLit * (isMiniature ? 1.12 : 0.94));
        if (alpha <= 0.04) continue;

        const sprite = goldFlash > 0.25 ? glowSprites.gold : glowSprites[p.kind];
        const drawR = p.size * (isMiniature ? 1.95 : 3.75) * (0.85 + 0.3 * depth);
        target.globalAlpha = alpha;
        target.drawImage(sprite, px - drawR, py - drawR, drawR * 2, drawR * 2);

        // Crisp 4-point diamond star glint on select front particles
        if (!isMiniature && i % 43 === 0 && depth > 0.35 && localLit > 0.5 && twinkle > 0.84) {
          target.fillStyle = '#fffcf0';
          const gLen = p.size * 3.8;
          target.fillRect(px - gLen, py - 0.45, gLen * 2, 0.9);
          target.fillRect(px - 0.45, py - gLen, 0.9, gLen * 2);
        }
      }
      target.globalAlpha = 1;

      // 5. Draped Wavy Golden Fairy-Light Garlands across front boughs (iconic feature in k2, k3, k6!)
      const garlandCount = isMiniature ? 5 : 8;
      for (let g = 0; g < garlandCount; g++) {
        const uBase = 0.14 + (g / (garlandCount - 1)) * 0.82;
        if (uBase < growthTopU) continue;
        const gReveal = clamp01((uBase - growthTopU) * 6);
        let gLit = litLevel;
        if (igniteWaveY >= 0) {
          gLit = clamp01((igniteWaveY - uBase + 0.04) * 5.5);
        }
        if (gLit <= 0.04) continue;

        const rSpan = treeR * (0.08 + 0.94 * Math.pow(uBase, 0.87));
        const yCenter = topY + uBase * treeH;
        const scallops = 2 + Math.floor(uBase * 3.5);
        const segs = isMiniature ? 24 : 46;

        // Delicate luminous warm-gold ribbon wire
        target.strokeStyle = `rgba(255, 210, 120, ${0.44 * gLit * gReveal})`;
        target.lineWidth = isMiniature ? 0.75 : 1.35;
        target.beginPath();
        for (let s = 0; s <= segs; s++) {
          const f = s / segs; // 0..1 left-to-right across tree
          const gx = cx + (f * 2 - 1) * rSpan;
          const arch = Math.sin(f * Math.PI) * treeH * 0.022;
          const wave = Math.sin(f * scallops * Math.PI * 2 + g * 1.3 + nowSec * 0.25) * treeH * 0.017;
          const gy = yCenter + arch + wave;
          if (s === 0) target.moveTo(gx, gy);
          else target.lineTo(gx, gy);
        }
        target.stroke();

        // Warm golden fairy-light beads along the draped garland
        const bulbStep = isMiniature ? 4 : 3;
        for (let s = 1; s < segs; s += bulbStep) {
          const f = s / segs;
          const gx = cx + (f * 2 - 1) * rSpan;
          const arch = Math.sin(f * Math.PI) * treeH * 0.022;
          const wave = Math.sin(f * scallops * Math.PI * 2 + g * 1.3 + nowSec * 0.25) * treeH * 0.017;
          const gy = yCenter + arch + wave;
          const pulse = 0.65 + 0.35 * Math.sin(nowSec * 3.2 + g * 2.1 + s * 0.8);
          target.fillStyle = `rgba(255, 236, 174, ${0.88 * pulse * gLit * gReveal})`;
          target.beginPath();
          target.arc(gx, gy, isMiniature ? 0.85 : 1.65, 0, Math.PI * 2);
          target.fill();
        }
      }

      target.restore();

      // 6. Top Wireframe Golden Star + Horizontal Lens Flare
      if (starAlpha > 0.01) {
        drawWireframeCrownStar(
          target,
          cx,
          topY - (isMiniature ? 3 : 6),
          Math.max(isMiniature ? 5 : 15, treeH * 0.044),
          starAlpha,
          starFlare
        );
      }
    };

    // Draw the animated Mirror Lake with vertical golden village reflections, tree shimmer & aurora glaze
    const drawMirrorLake = (
      scenery: OffscreenScenery,
      lakeTopY: number,
      nowSec: number,
      treeGlow: number,
      auroraAlpha: number,
      camParallaxX: number
    ) => {
      const lakeH = viewH - lakeTopY;
      if (lakeH <= 0) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, lakeTopY, viewW, lakeH);
      ctx.clip();

      // Deep sapphire mirror water base
      const waterGrad = ctx.createLinearGradient(0, lakeTopY, 0, viewH);
      waterGrad.addColorStop(0, '#102644');
      waterGrad.addColorStop(0.32, '#0a1a33');
      waterGrad.addColorStop(1, '#040a16');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, lakeTopY, viewW, lakeH);

      // Reflected Alpine mountains & snowy village (uses pre-flipped lakeReflection, zero per-strip save/scale!)
      ctx.save();
      ctx.globalAlpha = 0.42;
      const stripCount = 10;
      const stripH = lakeH / stripCount;
      const maxSrcH = scenery.lakeReflection.height / dpr;
      for (let i = 0; i < stripCount; i++) {
        const yDst = lakeTopY + i * stripH;
        const frac = i / stripCount;
        const rippleX = Math.sin(nowSec * 2.1 + i * 0.95) * (1.2 + frac * 4.5);
        const srcY = Math.min(maxSrcH - 2, i * stripH * 0.92);
        const srcH = Math.max(1, Math.min(stripH * 0.94, maxSrcH - srcY));
        ctx.drawImage(
          scenery.lakeReflection,
          0,
          srcY * dpr,
          scenery.width * dpr,
          srcH * dpr,
          camParallaxX * 0.4 + rippleX,
          yDst,
          viewW,
          stripH + 1.2
        );
      }
      ctx.restore();

      // Subtle reflected Aurora teal & violet tints on water (Act 4)
      if (auroraAlpha > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const leftAur = ctx.createRadialGradient(
          viewW * 0.22,
          lakeTopY + lakeH * 0.45,
          10,
          viewW * 0.22,
          lakeTopY + lakeH * 0.45,
          viewW * 0.34
        );
        leftAur.addColorStop(0, `rgba(24, 214, 182, ${0.18 * auroraAlpha})`);
        leftAur.addColorStop(1, 'rgba(24, 214, 182, 0)');
        ctx.fillStyle = leftAur;
        ctx.fillRect(0, lakeTopY, viewW * 0.55, lakeH);

        const rightAur = ctx.createRadialGradient(
          viewW * 0.78,
          lakeTopY + lakeH * 0.45,
          10,
          viewW * 0.78,
          lakeTopY + lakeH * 0.45,
          viewW * 0.34
        );
        rightAur.addColorStop(0, `rgba(156, 86, 240, ${0.17 * auroraAlpha})`);
        rightAur.addColorStop(1, 'rgba(156, 86, 240, 0)');
        ctx.fillStyle = rightAur;
        ctx.fillRect(viewW * 0.45, lakeTopY, viewW * 0.55, lakeH);
        ctx.restore();
      }

      // Shimmering vertical golden reflections from cozy village chalets (pre-baked sprites, zero gradient allocs!)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const ch of scenery.chalets) {
        const cx = ch.x * viewW + camParallaxX * 0.5;
        const maxRefH = lakeH * (0.55 + ch.glow * 0.42);
        const colW = Math.max(8, ch.w * viewW * 0.72);
        const bands = 14;
        const bandH = Math.max(2, (maxRefH / bands) * 0.8);
        for (let b = 0; b < bands; b++) {
          const bf = b / bands;
          const by = lakeTopY + bf * maxRefH;
          const wobble = Math.sin(nowSec * 2.4 + b * 0.95 + ch.x * 32) * (2.2 + bf * 5.5);
          const bw = colW * (0.55 + 0.45 * Math.sin(nowSec * 2.1 + b * 1.2)) * (1 - bf * 0.15);
          ctx.globalAlpha = (1 - bf * 0.82) * 0.3 * ch.glow;
          ctx.drawImage(
            b % 2 === 0 ? glowSprites.waterGold : glowSprites.waterAmber,
            cx + wobble - bw / 2,
            by,
            bw,
            bandH
          );
        }
      }

      // Luminous silver-gold reflection column of the Christmas tree on the water (pre-baked sprite!)
      if (treeGlow > 0.02) {
        const tCx = viewW * 0.5 + camParallaxX * 0.5;
        const maxW = Math.min(viewW * 0.34, viewH * 0.32);
        const bands = 14;
        const bandH = Math.max(2.2, (lakeH / bands) * 0.72);
        for (let b = 0; b < bands; b++) {
          const bf = b / bands;
          const by = lakeTopY + bf * lakeH * 0.96;
          const wobble = Math.sin(nowSec * 2.8 + b * 0.92) * (3 + bf * 8);
          const bw = maxW * (1 - bf * 0.62) * (0.78 + 0.24 * Math.sin(nowSec * 3.1 + b * 1.7));
          ctx.globalAlpha = (1 - bf * 0.72) * 0.32 * treeGlow;
          ctx.drawImage(glowSprites.waterTree, tCx + wobble - bw / 2, by, bw, bandH);
        }
      }
      ctx.restore();

      // Subtle dark shoreline horizon vignette
      const edgeGrad = ctx.createLinearGradient(0, lakeTopY, 0, lakeTopY + 18);
      edgeGrad.addColorStop(0, 'rgba(145, 190, 235, 0.28)');
      edgeGrad.addColorStop(1, 'rgba(10, 24, 48, 0)');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, lakeTopY, viewW, 18);

      ctx.restore();
    };

    // Draw Dual-Color Flowing Aurora Borealis Curtains (pre-baked strip sprites, zero gradient allocs!)
    const drawAuroraCurtains = (nowSec: number, alpha: number, horizonY: number) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const drawCurtain = (
        xStart: number,
        xEnd: number,
        yBase: number,
        curtainH: number,
        stripSprite: HTMLCanvasElement,
        phaseOffset: number
      ) => {
        const rays = 64;
        const stepW = (xEnd - xStart) / rays;
        for (let i = 0; i <= rays; i++) {
          const f = i / rays;
          const x = lerp(xStart, xEnd, f);
          const edgeFade = Math.sin(f * Math.PI);
          const wave1 = Math.sin(f * 5.2 + nowSec * 0.45 + phaseOffset);
          const wave2 = Math.sin(f * 11.4 - nowSec * 0.72 + phaseOffset * 1.7);
          const yBot = yBase + wave1 * curtainH * 0.16 + wave2 * curtainH * 0.06;
          const hLocal = curtainH * (0.72 + 0.34 * Math.sin(f * 7.5 + nowSec * 0.55 + phaseOffset));
          const shimmer = 0.55 + 0.45 * Math.sin(f * 26 + nowSec * 1.35 + phaseOffset);
          const a = alpha * edgeFade * shimmer * 0.34;
          if (a <= 0.005) continue;

          ctx.globalAlpha = a;
          ctx.drawImage(stripSprite, x - stepW * 0.9, yBot - hLocal, stepW * 2.2, hLocal);
        }
      };

      // Left Emerald-Teal Aurora Curtain
      drawCurtain(
        -viewW * 0.06,
        viewW * 0.49,
        horizonY * 0.56,
        horizonY * 0.62,
        glowSprites.auroraTeal,
        0.4
      );
      // Right Amethyst-Violet Aurora Curtain
      drawCurtain(
        viewW * 0.51,
        viewW * 1.06,
        horizonY * 0.52,
        horizonY * 0.58,
        glowSprites.auroraViolet,
        2.9
      );

      ctx.restore();
    };

    // Draw Act 1 Spiraling Golden & Silver Light Ribbons weaving the tree (k2_ribbons.jpg)
    const drawWeavingRibbons = (
      cx: number,
      baseY: number,
      treeH: number,
      treeR: number,
      progress: number, // 0..1
      nowSec: number
    ) => {
      if (progress <= 0.01 || progress >= 0.995) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const ribbons = [
        { phase: 0, turns: 2.8, color: '#ffcf6b', glow: 'rgba(255, 198, 92, 0.9)', width: 3.2 },
        { phase: (Math.PI * 2) / 3, turns: 2.6, color: '#d8f0ff', glow: 'rgba(176, 222, 255, 0.9)', width: 2.8 },
        { phase: (Math.PI * 4) / 3, turns: 3.0, color: '#ffd984', glow: 'rgba(255, 210, 118, 0.85)', width: 2.6 },
      ];

      const fadeOut = progress > 0.82 ? 1 - (progress - 0.82) / 0.18 : 1;

      for (const rb of ribbons) {
        const headT = clamp01(progress);
        const tailLen = 0.24;
        const samples = 48;

        for (let s = 0; s < samples; s++) {
          const frac = s / (samples - 1); // 0 = tail, 1 = head
          const tPos = headT - (1 - frac) * tailLen;
          if (tPos < 0 || tPos > 1) continue;

          const u = 1 - tPos; // 1 bottom -> 0 top
          const r = treeR * (0.08 + 0.98 * Math.pow(u, 0.84)) * 1.08;
          const ang = tPos * Math.PI * 2 * rb.turns + rb.phase + nowSec * 1.2;
          const x = cx + Math.cos(ang) * r;
          const y = baseY - tPos * treeH + Math.sin(ang * 2) * 8;

          const prevT = Math.max(0, tPos - tailLen / samples);
          const pu = 1 - prevT;
          const pr = treeR * (0.08 + 0.98 * Math.pow(pu, 0.84)) * 1.08;
          const pAng = prevT * Math.PI * 2 * rb.turns + rb.phase + nowSec * 1.2;
          const px = cx + Math.cos(pAng) * pr;
          const py = baseY - prevT * treeH + Math.sin(pAng * 2) * 8;

          ctx.strokeStyle = rb.color;
          ctx.globalAlpha = frac * frac * fadeOut * 0.92;
          ctx.lineWidth = rb.width * (0.25 + frac * 1.15);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();

          if (s === samples - 1) {
            drawStarFlare(ctx, x, y, 7.5, fadeOut, rb.color, 26);
          }
        }
      }
      ctx.restore();
    };

    // Draw Act 2 Crystal Glass Bauble Macro Scene (k4_bauble.jpg)
    const drawBaubleMacroScene = (
      scenery: OffscreenScenery,
      subT: number, // 0..1 across Act 2 (5.9s -> 9.6s)
      portalZoom: number, // 0..1 portal zoom-through at end of Act 2
      nowSec: number,
      dt: number
    ) => {
      const isPortrait = viewW < viewH * 0.82;
      const zoomScale = 1 + Math.pow(portalZoom, 2.3) * 3.8;
      const baubleR = Math.min(viewW, viewH) * (isPortrait ? 0.3 : 0.27);
      const baubleX = viewW * (isPortrait ? 0.54 : 0.65);
      const baubleY = viewH * (isPortrait ? 0.49 : 0.52);

      ctx.save();
      // Zoom smoothly straight into the crystal bauble at the end of Act 2!
      if (portalZoom > 0.001) {
        ctx.translate(baubleX, baubleY);
        ctx.scale(zoomScale, zoomScale);
        ctx.translate(-baubleX, -baubleY);
      }

      // 1. Deep night forest bokeh backdrop
      const bgGrad = ctx.createRadialGradient(
        baubleX,
        baubleY,
        baubleR * 0.2,
        viewW * 0.5,
        viewH * 0.5,
        Math.max(viewW, viewH) * 0.85
      );
      bgGrad.addColorStop(0, '#0a1930');
      bgGrad.addColorStop(0.55, '#050d1c');
      bgGrad.addColorStop(1, '#02060e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Soft pulsing golden & icy bokeh light strands (pre-baked sprites, zero per-frame gradients!)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const orb of bokehOrbs) {
        const pulse = 0.72 + 0.28 * Math.sin(nowSec * 1.9 + orb.phase);
        const ox = orb.x * viewW + parallaxRef.current.x * 12;
        const oy = orb.y * viewH + parallaxRef.current.y * 8;
        ctx.globalAlpha = orb.alpha * pulse;
        ctx.drawImage(orb.sprite, ox - orb.r, oy - orb.r, orb.r * 2, orb.r * 2);
      }
      ctx.restore();

      // 2. Hanging silver string & ribbed gold ornament crown cap
      const swing = Math.sin(nowSec * 1.2) * 0.018;
      ctx.save();
      ctx.translate(baubleX, 0);
      ctx.rotate(swing);
      ctx.translate(-baubleX, 0);

      // Fine metallic thread from upper frosted bough
      ctx.strokeStyle = 'rgba(218, 232, 248, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(baubleX, -20);
      ctx.lineTo(baubleX, baubleY - baubleR - baubleR * 0.14);
      ctx.stroke();

      // Gold hanger loop ring
      ctx.strokeStyle = '#e8c47a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(baubleX, baubleY - baubleR - baubleR * 0.14, baubleR * 0.055, 0, Math.PI * 2);
      ctx.stroke();

      // Ribbed metallic gold crown cap
      const capW = baubleR * 0.34;
      const capH = baubleR * 0.14;
      const capGrad = ctx.createLinearGradient(baubleX - capW / 2, 0, baubleX + capW / 2, 0);
      capGrad.addColorStop(0, '#7c5c26');
      capGrad.addColorStop(0.28, '#f5d790');
      capGrad.addColorStop(0.5, '#fff0c2');
      capGrad.addColorStop(0.74, '#cfa14e');
      capGrad.addColorStop(1, '#6b4d1d');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.moveTo(baubleX - capW * 0.42, baubleY - baubleR - capH * 0.85);
      ctx.lineTo(baubleX + capW * 0.42, baubleY - baubleR - capH * 0.85);
      ctx.lineTo(baubleX + capW * 0.56, baubleY - baubleR + capH * 0.2);
      ctx.lineTo(baubleX - capW * 0.56, baubleY - baubleR + capH * 0.2);
      ctx.closePath();
      ctx.fill();

      // 3. LIVE Miniature Snowy World Clipped Inside the Crystal Glass Bauble!
      ctx.save();
      ctx.beginPath();
      ctx.arc(baubleX, baubleY, baubleR * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // Miniature alpine scenery inside sphere
      const miniW = baubleR * 2.25;
      const miniH = baubleR * 1.48;
      const miniX = baubleX - miniW * 0.5;
      const miniY = baubleY - baubleR * 0.85;
      const miniHorizonY = miniY + miniH * 0.78;
      ctx.drawImage(
        scenery.canvas,
        0,
        0,
        scenery.width * dpr,
        scenery.horizonY * dpr,
        miniX,
        miniY,
        miniW,
        miniHorizonY - miniY
      );

      // Miniature mirror lake inside lower half of sphere
      const miniWater = ctx.createLinearGradient(0, miniHorizonY, 0, baubleY + baubleR);
      miniWater.addColorStop(0, '#163156');
      miniWater.addColorStop(1, '#071326');
      ctx.fillStyle = miniWater;
      ctx.fillRect(baubleX - baubleR, miniHorizonY, baubleR * 2, baubleR * 1.2);

      // Miniature rippling golden shimmer reflection inside the bauble lake
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 14; r++) {
        const rf = r / 14;
        const ry = miniHorizonY + rf * baubleR * 0.82;
        const rw = baubleR * (0.9 - rf * 0.45);
        const rx = baubleX + Math.sin(nowSec * 3.1 + r * 1.1) * 4;
        ctx.fillStyle = `rgba(255, 224, 152, ${(1 - rf) * 0.26})`;
        ctx.fillRect(rx - rw * 0.45, ry, rw * 0.9, 1.8);
      }
      ctx.restore();

      // Miniature glowing Christmas tree inside the bauble (offset slightly right like k4_bauble.jpg!)
      const miniTreeX = baubleX + baubleR * 0.24;
      const miniTreeBaseY = miniHorizonY - 2;
      drawHeroTree(ctx, miniTreeX, miniTreeBaseY, baubleR * 0.72, baubleR * 0.26, nowSec, {
        buildProgress: 1,
        litLevel: 0.95,
        igniteWaveY: -1,
        starAlpha: 0.95,
        starFlare: 0.45,
        isMiniature: true,
      });

      // Spherical crystal dome refraction & Fresnel inner glow
      const domeShade = ctx.createRadialGradient(
        baubleX - baubleR * 0.28,
        baubleY - baubleR * 0.28,
        baubleR * 0.15,
        baubleX,
        baubleY,
        baubleR
      );
      domeShade.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
      domeShade.addColorStop(0.68, 'rgba(18, 36, 68, 0.04)');
      domeShade.addColorStop(0.92, 'rgba(210, 228, 255, 0.22)');
      domeShade.addColorStop(1, 'rgba(255, 232, 174, 0.46)');
      ctx.fillStyle = domeShade;
      ctx.fillRect(baubleX - baubleR, baubleY - baubleR, baubleR * 2, baubleR * 2);

      // Curved glass specular crescent highlight on upper-left dome
      ctx.strokeStyle = 'rgba(235, 245, 255, 0.42)';
      ctx.lineWidth = baubleR * 0.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(baubleX, baubleY, baubleR * 0.83, Math.PI * 1.08, Math.PI * 1.44);
      ctx.stroke();

      ctx.restore(); // End bauble clip

      // 4. Sparkling Champagne-Gold Glitter Rim around the glass ornament (double-pass glow, ZERO shadowBlur!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(baubleX, baubleY, baubleR * 0.97, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 210, 120, 0.26)';
      ctx.lineWidth = Math.max(9, baubleR * 0.13);
      ctx.stroke();

      const rimGrad = ctx.createLinearGradient(
        baubleX - baubleR,
        baubleY - baubleR,
        baubleX + baubleR,
        baubleY + baubleR
      );
      rimGrad.addColorStop(0, '#fff2c2');
      rimGrad.addColorStop(0.35, '#d4aa5a');
      rimGrad.addColorStop(0.68, '#8f6b2d');
      rimGrad.addColorStop(1, '#f3d48c');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = Math.max(3, baubleR * 0.048);
      ctx.stroke();

      // Tiny gold rim sparkles + signature upper-left specular glint flare
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 + nowSec * 0.12;
        const sx = baubleX + Math.cos(a) * baubleR * 0.975;
        const sy = baubleY + Math.sin(a) * baubleR * 0.975;
        const tw = 0.4 + 0.6 * Math.sin(nowSec * 4.5 + i * 2.3);
        ctx.fillStyle = `rgba(255, 236, 178, ${tw * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.1 + tw * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      drawStarFlare(
        ctx,
        baubleX - baubleR * 0.78,
        baubleY - baubleR * 0.48,
        8.5,
        0.92,
        '#fff5d6',
        baubleR * 0.95
      );
      ctx.restore();

      ctx.restore(); // End gentle pendulum swing

      // 5. Foreground Frosted Silver Pine Branches (drawn over background, framing left & top)
      ctx.drawImage(
        scenery.baubleBranches,
        0,
        0,
        scenery.width * dpr,
        scenery.height * dpr,
        parallaxRef.current.x * -10,
        parallaxRef.current.y * -6,
        viewW,
        viewH
      );

      // 6. Sweeping Golden Shooting Comet flying from left pine branch INTO the crystal bauble! (k4_bauble.jpg)
      const cometT = clamp01((subT - 0.12) / 0.74);
      if (cometT > 0.005 && cometT < 1) {
        const p0x = viewW * (isPortrait ? 0.12 : 0.22);
        const p0y = viewH * 0.62;
        const p1x = lerp(p0x, baubleX, 0.46);
        const p1y = baubleY + baubleR * 0.68;
        const p2x = baubleX + baubleR * 0.04;
        const p2y = baubleY + baubleR * 0.02;

        const evalBezier = (u: number) => {
          const om = 1 - u;
          return {
            x: om * om * p0x + 2 * om * u * p1x + u * u * p2x,
            y: om * om * p0y + 2 * om * u * p1y + u * u * p2y,
          };
        };

        const head = evalBezier(easeInOutCubic(cometT));

        // Emit sparkling comet trail dust
        for (let k = 0; k < 4; k++) {
          cometDustRef.current.push({
            x: head.x + (Math.random() - 0.5) * 6,
            y: head.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 24,
            vy: (Math.random() - 0.5) * 24 + 8,
            size: 0.9 + Math.random() * 1.9,
            alpha: 0.75 + Math.random() * 0.25,
            life: 0,
          });
        }
        if (cometDustRef.current.length > 260) {
          cometDustRef.current.splice(0, cometDustRef.current.length - 260);
        }

        // Draw luminous sweeping ribbon tail behind comet (16 smooth segments)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tailSamples = 16;
        const eT = easeInOutCubic(cometT);
        for (let s = 1; s < tailSamples; s++) {
          const f = s / (tailSamples - 1);
          const u0 = Math.max(0, eT - (1 - (s - 1) / (tailSamples - 1)) * 0.36);
          const u1 = Math.max(0, eT - (1 - f) * 0.36);
          const a = evalBezier(u0);
          const b = evalBezier(u1);
          ctx.strokeStyle = `rgba(255, 232, 174, ${f * f * 0.58})`;
          ctx.lineWidth = Math.max(1.2, f * 9);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();

        // Bright golden comet head with crisp horizontal flare
        drawStarFlare(
          ctx,
          head.x,
          head.y,
          9.5 * (1 - cometT * 0.25),
          1 - Math.max(0, (cometT - 0.9) * 10),
          '#fff3c8',
          110
        );
      }

      // Update & draw comet dust sparkles (pre-baked sprites, zero per-particle path allocs!)
      if (cometDustRef.current.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = cometDustRef.current.length - 1; i >= 0; i--) {
          const d = cometDustRef.current[i];
          d.life += dt;
          if (d.life > 1.1) {
            cometDustRef.current.splice(i, 1);
            continue;
          }
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          ctx.globalAlpha = d.alpha * (1 - d.life / 1.1);
          const dr = d.size * 3.1;
          ctx.drawImage(glowSprites.gold, d.x - dr, d.y - dr, dr * 2, dr * 2);
        }
        ctx.restore();
      }

      ctx.restore(); // End portalZoom transform

      // Portal light rays burst when flying through the bauble (batched into 2 draw calls!)
      if (portalZoom > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rayAlpha = Math.sin(portalZoom * Math.PI) * 0.78;
        const maxR = Math.hypot(viewW, viewH) * 0.75;
        const cx = viewW * 0.5;
        const cy = viewH * 0.5;
        const r0 = baubleR * (0.65 + portalZoom * 0.4);

        ctx.lineWidth = 1.6;
        ctx.strokeStyle = `rgba(255, 224, 146, ${rayAlpha * 0.65})`;
        ctx.beginPath();
        for (const st of warpStreaks) {
          if (!st.isGold) continue;
          const r1 = r0 + maxR * (0.28 + portalZoom * 0.72) * st.speed * 0.55;
          const ca = Math.cos(st.angle);
          const sa = Math.sin(st.angle);
          ctx.moveTo(cx + ca * r0, cy + sa * r0);
          ctx.lineTo(cx + ca * r1, cy + sa * r1);
        }
        ctx.stroke();

        ctx.lineWidth = 1.3;
        ctx.strokeStyle = `rgba(216, 238, 255, ${rayAlpha * 0.55})`;
        ctx.beginPath();
        for (const st of warpStreaks) {
          if (st.isGold) continue;
          const r1 = r0 + maxR * (0.28 + portalZoom * 0.72) * st.speed * 0.55;
          const ca = Math.cos(st.angle);
          const sa = Math.sin(st.angle);
          ctx.moveTo(cx + ca * r0, cy + sa * r0);
          ctx.lineTo(cx + ca * r1, cy + sa * r1);
        }
        ctx.stroke();
        ctx.restore();
      }
    };

    // Draw Smooth Continuous Radial Bloom Transition between Act 1 and Act 2 (zero modulo jumping + batched strokes!)
    const drawWarpTransition = (progress: number) => {
      const p = clamp01(progress);
      const intensity = Math.sin(p * Math.PI);
      if (intensity <= 0.01) return;
      ctx.save();
      const cx = viewW * 0.5;
      const cy = viewH * 0.48;
      const maxR = Math.hypot(viewW, viewH) * 0.82;
      const travel = easeInOutCubic(p);

      // Soft dark-gold veil that smoothly masks the scene cut at peak bloom (p = 0.5)
      ctx.fillStyle = `rgba(6, 11, 22, ${intensity * 0.56})`;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.globalCompositeOperation = 'lighter';

      // Warm central golden bloom flash hiding the Act 1 -> Act 2 cut seamlessly
      const bloomR = Math.max(viewW, viewH) * (0.24 + intensity * 0.48);
      const bloomGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, bloomR);
      bloomGrad.addColorStop(0, `rgba(255, 249, 226, ${intensity * 0.82})`);
      bloomGrad.addColorStop(0.32, `rgba(255, 220, 138, ${intensity * 0.44})`);
      bloomGrad.addColorStop(1, 'rgba(255, 195, 90, 0)');
      ctx.fillStyle = bloomGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Batched golden warp rays streaming continuously outward (no %1 wrap jump!)
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = `rgba(255, 228, 156, ${intensity * 0.78})`;
      ctx.beginPath();
      for (const st of warpStreaks) {
        if (!st.isGold) continue;
        const head = (st.offset * 0.35 + travel * 0.92 * st.speed) * maxR;
        const tail = Math.max(0, head - maxR * (0.14 + intensity * 0.22));
        if (tail >= maxR) continue;
        const ca = Math.cos(st.angle);
        const sa = Math.sin(st.angle);
        ctx.moveTo(cx + ca * tail, cy + sa * tail);
        ctx.lineTo(cx + ca * head, cy + sa * head);
      }
      ctx.stroke();

      // Batched icy-silver warp rays streaming continuously outward
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = `rgba(218, 238, 255, ${intensity * 0.58})`;
      ctx.beginPath();
      for (const st of warpStreaks) {
        if (st.isGold) continue;
        const head = (st.offset * 0.35 + travel * 0.92 * st.speed) * maxR;
        const tail = Math.max(0, head - maxR * (0.14 + intensity * 0.22));
        if (tail >= maxR) continue;
        const ca = Math.cos(st.angle);
        const sa = Math.sin(st.angle);
        ctx.moveTo(cx + ca * tail, cy + sa * tail);
        ctx.lineTo(cx + ca * head, cy + sa * head);
      }
      ctx.stroke();

      // Blooming golden portal ring hinting the upcoming crystal bauble
      const ringR = Math.min(viewW, viewH) * (0.07 + easeOutCubic(p) * 0.22);
      ctx.strokeStyle = `rgba(255, 234, 172, ${intensity * 0.88})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      drawStarFlare(ctx, cx, cy, 22 * intensity, intensity * 0.92, '#fff2c2', 140 * intensity);
      ctx.restore();
    };

    const render = (nowMs: number) => {
      rafId = window.requestAnimationFrame(render);
      const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
      lastTime = nowMs;
      const nowSec = nowMs / 1000;

      const scenery = sceneryRef.current;
      if (!scenery) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      const isPortrait = viewW < viewH * 0.82;
      const elapsed = startedAtRef.current !== null ? (nowMs - startedAtRef.current) / 1000 : -1;

      // ================= TIMELINE CONSTANTS (Matches 20s Xiaohongshu Video!) =================
      // elapsed < 0         : Act 0 Intro (Snowflake + Lake Spiral Vortex + "拆开礼物")
      // 0.0s .. 1.05s       : Vortex Implosion into lake center singularity + camera pan up
      // 1.05s .. 1.75s      : Upward golden stardust fountain explosion
      // 1.55s .. 4.35s      : 3 Spiraling light ribbons weave the snowy Christmas tree bottom -> top
      // 4.35s .. 5.45s      : Full glowing Christmas tree + wireframe crown star showcase
      // 5.45s .. 6.15s      : Hyperspace radial warp transition -> Act 2
      // 5.95s .. 9.65s      : Act 2 Crystal Glass Bauble Macro + sweeping golden comet
      // 9.45s .. 10.25s     : Portal zoom-through bauble -> Act 3
      // 10.15s .. 11.45s    : Act 3 Quiet starry night dark snow-covered pine + summit star appears
      // 11.45s .. 13.55s    : Golden Starburst Flash + Shockwave Ring + Top-to-Bottom Ignition Wave
      // 13.45s .. ∞         : Act 4 Emerald/Violet Aurora + Golden Fireworks + Star Calligraphy + Share CTA

      // Clean single-scene cuts hidden right under peak golden bloom (NEVER renders Scene A + Scene B on same frame!)
      const cutToBauble = 5.82;
      const cutToAct3 = 9.92;
      const inBaubleAct = elapsed >= cutToBauble && elapsed < cutToAct3;

      // ---------- SCENE A: ALPINE LAKE WORLD (Acts 0, 1, 3, 4) ----------
      if (!inBaubleAct) {
        // Gentle forward zoom into the blooming tree during Act 1 -> Act 2 warp approach (5.32s .. 5.82s)
        const warpApproach = elapsed >= 5.32 && elapsed < cutToBauble ? easeInOutCubic((elapsed - 5.32) / 0.5) : 0;
        ctx.save();
        if (warpApproach > 0.001) {
          const z = 1 + warpApproach * 0.14;
          ctx.translate(viewW * 0.5, viewH * 0.48);
          ctx.scale(z, z);
          ctx.translate(-viewW * 0.5, -viewH * 0.48);
        }
        // Vertical camera framing: Act 0 looks down at the lake (horizon at 44%); Acts 1+ pan up (horizon at 79%)
        const camPan = elapsed < 0 ? 0 : easeInOutCubic(elapsed / 2.2);
        const introShift = -viewH * (isPortrait ? 0.25 : 0.34);
        const camY = lerp(introShift, 0, camPan);
        const lakeTopY = scenery.horizonY + camY;
        const px = parallaxRef.current.x * (isPortrait ? 6 : 12);

        // 1. Background Alpine Scenery (sky + Milky Way + snowy peaks + cozy village)
        ctx.fillStyle = '#020612';
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.drawImage(
          scenery.canvas,
          0,
          0,
          scenery.width * dpr,
          scenery.horizonY * dpr,
          px * 0.5,
          camY,
          viewW,
          scenery.horizonY + 2
        );

        // 2. Live Twinkling Sky Stars
        ctx.save();
        for (const st of skyStars) {
          const sy = st.y * scenery.horizonY + camY;
          if (sy < 0 || sy > lakeTopY - 8) continue;
          const tw = 0.42 + 0.58 * Math.sin(nowSec * st.speed + st.phase);
          ctx.fillStyle = st.tint;
          ctx.globalAlpha = tw * 0.85;
          ctx.beginPath();
          ctx.arc(st.x * viewW + px * 0.25, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 3. Act 4 Flowing Dual-Color Aurora Borealis Curtains (Left Emerald-Teal, Right Violet)
        const auroraAlpha = elapsed >= 13.1 ? easeOutCubic((elapsed - 13.1) / 1.9) : 0;
        if (auroraAlpha > 0.01) {
          drawAuroraCurtains(nowSec, auroraAlpha, lakeTopY);
        }

        // 4. Act 4 Auto & Interactive Golden Chrysanthemum Fireworks (behind tree & mountains)
        if (elapsed >= 13.5) {
          if (elapsed >= nextAutoFireworkRef.current) {
            // Launch twin balanced salvo right after aurora unfurls, then continuous festive bursts!
            if (nextAutoFireworkRef.current < 14.2) {
              spawnFirework(0.18, 0.2, isPortrait ? 0.78 : 1.05);
              spawnFirework(0.82, 0.24, isPortrait ? 0.82 : 1.12);
              nextAutoFireworkRef.current = elapsed + 1.85;
            } else {
              const side = Math.random() > 0.45 ? 1 : -1;
              const fx = side < 0 ? 0.13 + Math.random() * 0.19 : 0.72 + Math.random() * 0.19;
              const fy = 0.15 + Math.random() * 0.22;
              spawnFirework(fx, fy, isPortrait ? 0.8 : 1.08);
              nextAutoFireworkRef.current = elapsed + 1.45 + Math.random() * 1.2;
            }
          }
        }
        if (fireworksRef.current.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let fIdx = fireworksRef.current.length - 1; fIdx >= 0; fIdx--) {
            const fw = fireworksRef.current[fIdx];
            fw.age += dt;
            let aliveCount = 0;
            for (const sp of fw.sparks) {
              sp.life += dt;
              if (sp.life >= sp.maxLife) continue;
              aliveCount++;
              // Drag + gentle chrysanthemum droop gravity
              sp.vx *= Math.pow(0.24, dt);
              sp.vy *= Math.pow(0.28, dt);
              sp.vy += 0.036 * dt;
              sp.x += sp.vx * dt;
              sp.y += sp.vy * dt;
              sp.history.push({ x: sp.x, y: sp.y });
              if (sp.history.length > 8) sp.history.shift();

              const lifeRatio = 1 - sp.life / sp.maxLife;
              const flicker = sp.life > sp.maxLife * 0.65 ? 0.55 + 0.45 * Math.sin(nowSec * 38 + sp.size * 10) : 1;
              const alpha = clamp01(lifeRatio * lifeRatio * flicker);

              ctx.strokeStyle = sp.color;
              ctx.globalAlpha = alpha * 0.85;
              ctx.lineWidth = sp.size * (0.45 + lifeRatio * 0.7);
              ctx.lineCap = 'round';
              ctx.beginPath();
              for (let hIdx = 0; hIdx < sp.history.length; hIdx++) {
                const pt = sp.history[hIdx];
                const sx = pt.x * viewW;
                const sy = pt.y * lakeTopY;
                if (hIdx === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();

              // Bright spark tip
              ctx.fillStyle = '#fff9e6';
              ctx.globalAlpha = alpha;
              ctx.beginPath();
              ctx.arc(sp.x * viewW, sp.y * lakeTopY, sp.size * 0.72, 0, Math.PI * 2);
              ctx.fill();
            }
            if (aliveCount === 0) {
              fireworksRef.current.splice(fIdx, 1);
            }
          }
          ctx.restore();
        }

        // 5. Live Animated Mirror Lake Reflection
        const treeVisibleGlow =
          elapsed < 1.5
            ? 0
            : elapsed < 6.2
              ? clamp01((elapsed - 1.5) / 2.6)
              : elapsed < 11.6
                ? 0.12
                : clamp01((elapsed - 11.6) / 1.4);
        drawMirrorLake(scenery, lakeTopY, nowSec, treeVisibleGlow, auroraAlpha, px);

        // 6. ACT 0 + ACT 1 IMPLOSION/FOUNTAIN: Lake Surface Golden Spiral Vortex & Crystal Snowflake
        if (elapsed < 2.2) {
          const implosionT = elapsed < 0 ? 0 : easeInOutCubic(elapsed / 1.05);
          const fountainT = elapsed > 0.98 ? clamp01((elapsed - 0.98) / 1.15) : 0;
          const vortexCx = viewW * 0.5;
          const vortexCy = lakeTopY + (viewH - lakeTopY) * 0.54;
          const maxRx = Math.min(viewW * 0.48, viewH * 0.56);
          const maxRy = (viewH - lakeTopY) * 0.42;

          // Crystal geometric snowflake floating in upper sky during Act 0 (k1_intro.jpg)
          const flakeAlpha = elapsed < 0 ? 1 : 1 - clamp01(elapsed / 0.55);
          if (flakeAlpha > 0.01) {
            const flakeR = Math.min(viewW, viewH) * (isPortrait ? 0.092 : 0.088);
            const flakeY = lakeTopY * (isPortrait ? 0.58 : 0.62);
            drawCrystalSnowflake(ctx, viewW * 0.5, flakeY, flakeR, nowSec * 0.14, flakeAlpha);
          }

          // 2,200 Swirling Golden Vortex Particles
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const spinSpeed = 0.24 + implosionT * 2.2;
          const radiusMult = 1 - implosionT * 0.985;
          const vortexFade = 1 - clamp01((elapsed - 1.55) / 0.65);

          for (const vp of vortexParticles) {
            let x = vortexCx;
            let y = vortexCy;
            let alpha = 0.85 * vortexFade;

            if (fountainT <= 0.01) {
              // Perspective-tilted 5-arm logarithmic spiral galaxy on lake surface
              const r = vp.t * radiusMult;
              const spiralAng =
                vp.arm * ((Math.PI * 2) / 5) +
                vp.t * 9.8 +
                vp.angleOffset -
                nowSec * spinSpeed -
                implosionT * 5.2;
              x = vortexCx + Math.cos(spiralAng) * maxRx * r;
              y = vortexCy + Math.sin(spiralAng) * maxRy * r;
              const depthFade = 0.55 + 0.45 * ((Math.sin(spiralAng) + 1) * 0.5);
              alpha *= depthFade * (0.55 + 0.45 * Math.sin(nowSec * 3.4 + vp.twinklePhase));
            } else {
              // Explosive upward starburst fountain from lake center!
              const ef = easeOutQuart(fountainT);
              x = vortexCx + vp.burstVx * viewW * 0.34 * ef;
              y = vortexCy + vp.burstVy * viewH * 0.52 * ef - ef * viewH * 0.14;
              alpha *= (1 - fountainT * 0.78);
            }

            if (alpha <= 0.02) continue;
            ctx.fillStyle = vp.isGold
              ? `rgba(255, 224, 148, ${alpha})`
              : `rgba(222, 240, 255, ${alpha * 0.9})`;
            ctx.beginPath();
            ctx.arc(x, y, vp.size * (fountainT > 0 ? 1.15 : 1), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Singularity starburst flash right at vortex collapse (0.85s .. 1.45s)
          if (elapsed > 0.72 && elapsed < 1.65) {
            const flashEnv = Math.sin(clamp01((elapsed - 0.72) / 0.93) * Math.PI);
            drawStarFlare(
              ctx,
              vortexCx,
              vortexCy,
              28 * flashEnv,
              flashEnv,
              '#fff3c8',
              viewW * 0.38 * flashEnv
            );
          }
        }

        // 7. HERO CHRISTMAS TREE (Act 1 weaving, Act 3 dark -> golden shockwave ignition, Act 4 full glow)
        const treeCx = viewW * 0.5 + px * 0.65;
        const treeBaseY = lakeTopY - viewH * 0.018;
        const treeH = Math.min(lakeTopY * (isPortrait ? 0.68 : 0.8), viewW * (isPortrait ? 1.12 : 0.58));
        const treeR = treeH * (isPortrait ? 0.38 : 0.42);

        if (elapsed >= 1.4 && elapsed < 6.2) {
          // Act 1: Tree grows bottom -> top woven by 3 golden/silver ribbons
          const buildP = easeOutCubic((elapsed - 1.45) / 2.85);
          const starA = elapsed >= 4.15 ? easeOutCubic((elapsed - 4.15) / 0.65) : 0;
          drawHeroTree(ctx, treeCx, treeBaseY, treeH, treeR, nowSec, {
            buildProgress: buildP,
            litLevel: 0.95,
            igniteWaveY: -1,
            starAlpha: starA,
            starFlare: 0.85 + 0.15 * Math.sin(nowSec * 3),
          });
          drawWeavingRibbons(treeCx, treeBaseY, treeH, treeR, buildP, nowSec);
        } else if (elapsed >= 9.85) {
          // Act 3 & Act 4: Dark starry snow pine -> summit star ignition shockwave -> dazzling diamond tree
          const starDescend = clamp01((elapsed - 10.6) / 0.85);
          const igniteT = elapsed >= 11.45 ? (elapsed - 11.45) / 1.9 : -1;
          const igniteWaveY = igniteT >= 0 && igniteT < 1.35 ? igniteT * 1.12 : -1;
          const isFullyLit = elapsed >= 13.2;

          drawHeroTree(ctx, treeCx, treeBaseY, treeH, treeR, nowSec, {
            buildProgress: 1,
            litLevel: isFullyLit ? 1.0 : 0.12,
            igniteWaveY: isFullyLit ? -1 : igniteWaveY,
            starAlpha: starDescend,
            starFlare: isFullyLit ? 1.0 + 0.15 * Math.sin(nowSec * 2.5) : 0.75 + starDescend * 0.65,
          });

          // ACT 3 IGNITION SHOCKWAVE RING & RADIAL STAR STREAKS (k5_ignite.jpg!)
          if (elapsed >= 11.4 && elapsed < 13.35) {
            const st = clamp01((elapsed - 11.4) / 1.95);
            const starY = treeBaseY - treeH - 6;
            const ringR = Math.max(viewW, viewH) * 0.56 * easeOutCubic(st);
            const ringAlpha = Math.sin(st * Math.PI) * 0.78;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            // Expanding luminous golden plasma shockwave ring
            const ringGrad = ctx.createRadialGradient(
              treeCx,
              starY + ringR * 0.16,
              Math.max(1, ringR * 0.84),
              treeCx,
              starY + ringR * 0.16,
              ringR * 1.08
            );
            ringGrad.addColorStop(0, 'rgba(255, 200, 110, 0)');
            ringGrad.addColorStop(0.55, `rgba(255, 206, 126, ${ringAlpha * 0.62})`);
            ringGrad.addColorStop(0.78, `rgba(255, 240, 195, ${ringAlpha * 0.85})`);
            ringGrad.addColorStop(1, 'rgba(255, 190, 90, 0)');
            ctx.fillStyle = ringGrad;
            ctx.beginPath();
            ctx.arc(treeCx, starY + ringR * 0.16, ringR * 1.08, 0, Math.PI * 2);
            ctx.fill();

            // Radial outward star-trails bursting from the summit (batched single path!)
            ctx.strokeStyle = `rgba(255, 232, 174, ${ringAlpha * 0.95})`;
            ctx.lineWidth = 1.35;
            ctx.beginPath();
            for (const sp of shockSparks) {
              const p = clamp01((st - sp.offset) * 1.25);
              if (p <= 0 || p >= 1) continue;
              const d0 = p * Math.max(viewW, viewH) * 0.48 * sp.speed;
              const d1 = d0 + Math.max(viewW, viewH) * sp.len * (1 - p * 0.5);
              const ca = Math.cos(sp.angle);
              const sa = Math.sin(sp.angle);
              ctx.moveTo(treeCx + ca * d0, starY + sa * d0);
              ctx.lineTo(treeCx + ca * d1, starY + sa * d1);
            }
            ctx.stroke();

            // Blazing golden sunburst flash at summit on impact (11.4s..12.1s)
            if (st < 0.42) {
              const burst = Math.sin((st / 0.42) * Math.PI);
              drawStarFlare(ctx, treeCx, starY, 36 * burst, burst, '#fff6d8', viewW * 0.45 * burst);
            }
            ctx.restore();
          }
        }
        ctx.restore(); // End Scene A warpApproach zoom transform
      }

      // ---------- SCENE B: ACT 2 CRYSTAL GLASS BAUBLE MACRO ----------
      if (inBaubleAct) {
        const subT = clamp01((elapsed - cutToBauble) / (cutToAct3 - cutToBauble));
        const portalZoom = elapsed >= 9.35 ? easeInOutCubic((elapsed - 9.35) / (cutToAct3 - 9.35)) : 0;
        drawBaubleMacroScene(scenery, subT, portalZoom, nowSec, dt);
      }

      // ---------- HYPERSPACE WARP BLOOM TRANSITION (Act 1 -> Act 2, peaks exactly at cutToBauble = 5.82s) ----------
      if (elapsed >= 5.32 && elapsed <= 6.32) {
        drawWarpTransition((elapsed - 5.32) / 1.0);
      }

      // ---------- PORTAL FLASH DECAY (Act 2 -> Act 3 exit glow right after cutToAct3 = 9.92s) ----------
      if (elapsed >= cutToAct3 && elapsed <= 10.42) {
        const fadeOut = 1 - easeOutCubic((elapsed - cutToAct3) / 0.5);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const flashGrad = ctx.createRadialGradient(
          viewW * 0.5,
          viewH * 0.48,
          0,
          viewW * 0.5,
          viewH * 0.48,
          Math.max(viewW, viewH) * 0.65
        );
        flashGrad.addColorStop(0, `rgba(255, 248, 224, ${fadeOut * 0.72})`);
        flashGrad.addColorStop(0.4, `rgba(255, 218, 136, ${fadeOut * 0.28})`);
        flashGrad.addColorStop(1, 'rgba(255, 195, 95, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.restore();
      }

      // ---------- AMBIENT GENTLE FALLING SNOWFLAKES (continuous across all acts) ----------
      ctx.save();
      for (const fl of snowFlakes) {
        fl.y += fl.vy * dt;
        fl.x += (fl.vx + Math.sin(nowSec * 0.9 + fl.swayPhase) * 0.008) * dt;
        if (fl.y > 1.03) {
          fl.y = -0.03;
          fl.x = Math.random();
        }
        if (fl.x < -0.02) fl.x = 1.02;
        if (fl.x > 1.02) fl.x = -0.02;

        ctx.fillStyle = `rgba(235, 245, 255, ${fl.alpha * (inBaubleAct ? 0.45 : 0.78)})`;
        ctx.beginPath();
        ctx.arc(fl.x * viewW, fl.y * viewH, fl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ---------- SYNC CALLIGRAPHY REVEAL & SHARE PILL TO REACT OVERLAY (throttled ~30Hz) ----------
      if (nowMs - lastUiSync > 32) {
        lastUiSync = nowMs;
        if (elapsed >= 14.9) {
          const l1 = easeInOutCubic((elapsed - 14.9) / 1.75);
          const l2 = easeInOutCubic((elapsed - 16.55) / 1.65);
          const showPill = elapsed >= 18.2 && !autoplayMode;
          setCalligraphyState((prev) => {
            if (
              Math.abs(prev.line1Progress - l1) < 0.004 &&
              Math.abs(prev.line2Progress - l2) < 0.004 &&
              prev.visible === true &&
              prev.showSharePill === showPill
            ) {
              return prev;
            }
            return {
              line1Progress: l1,
              line2Progress: l2,
              visible: true,
              showSharePill: showPill,
            };
          });
        }
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [autoplayMode, spawnFirework]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isOpened || startedAtRef.current === null) return;
    const elapsed = (performance.now() - startedAtRef.current) / 1000;
    if (elapsed < 13.5) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp01((e.clientX - rect.left) / rect.width);
    const ny = clamp01((e.clientY - rect.top) / (rect.height * 0.79));
    if (ny < 0.85) {
      spawnFirework(nx, Math.max(0.1, ny), 1.05);
    }
  };

  const recipientDisplay = order.to?.trim() || 'Yuki';
  const line1Text = `${order.titleTop || 'Merry'} ${order.titleBottom || 'Christmas'}`.trim();
  const line2Text = `To My Dear ${recipientDisplay}`;

  const handleApplyFriendName = () => {
    const clean = friendNameInput.trim() || 'Yuki';
    onUpdateRecipient?.(clean);
    setShareModalOpen(false);
  };

  const handleCopyFriendLink = async () => {
    const clean = friendNameInput.trim() || 'Yuki';
    const url = `${window.location.origin}${window.location.pathname}?love=${encodeURIComponent(clean)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.prompt('复制专属圣诞树链接发给朋友：', url);
    }
  };

  const l1Pct = Math.round(calligraphyState.line1Progress * 100);
  const l2Pct = Math.round(calligraphyState.line2Progress * 100);

  return (
    <div className="aurora-lake-root">
      <canvas
        ref={canvasRef}
        className="aurora-lake-canvas"
        onClick={handleCanvasClick}
        aria-label="极光雪湖圣诞树动态画布"
      />

      {/* Act 0 Opening Ritual Overlay (For Yuki / 有人为你准备了一场雪 / 拆开礼物) */}
      {!introHidden && (
        <div className="aurora-intro-overlay" role="dialog" aria-label="拆开圣诞礼物">
          <div className="aurora-intro-header">
            <span className="aurora-intro-hairline" aria-hidden="true" />
            <h1 className="aurora-script-title aurora-script-title--intro">
              For {recipientDisplay}
            </h1>
            <span className="aurora-intro-hairline aurora-intro-hairline--right" aria-hidden="true" />
          </div>

          <p className="aurora-intro-subtitle">有人为你准备了一场雪</p>

          <button
            type="button"
            className="aurora-open-pill open-trigger-btn"
            onClick={() => {
              setIntroHidden(true);
              onOpen();
            }}
          >
            <svg
              className="aurora-gift-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="8" width="18" height="4" rx="1" />
              <path d="M12 8v13" />
              <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
            </svg>
            <span>拆开礼物</span>
          </button>
        </div>
      )}

      {/* Act 4 Golden Star-Written Calligraphy Overlay (k6_finale.jpg) */}
      {calligraphyState.visible && (
        <div className="aurora-finale-calligraphy" aria-live="polite">
          <div className="aurora-calligraphy-line">
            <span
              className="aurora-script-title aurora-script-title--main"
              style={{ clipPath: `inset(0 ${100 - l1Pct}% 0 0)` }}
            >
              {line1Text}
            </span>
            {calligraphyState.line1Progress > 0.02 && calligraphyState.line1Progress < 0.99 && (
              <span
                className="aurora-writing-spark"
                style={{ left: `${l1Pct}%` }}
                aria-hidden="true"
              />
            )}
          </div>

          <div className="aurora-calligraphy-line aurora-calligraphy-line--sub">
            <span
              className="aurora-script-title aurora-script-title--sub"
              style={{ clipPath: `inset(0 ${100 - l2Pct}% 0 0)` }}
            >
              {line2Text}
            </span>
            {calligraphyState.line2Progress > 0.02 && calligraphyState.line2Progress < 0.99 && (
              <span
                className="aurora-writing-spark aurora-writing-spark--sub"
                style={{ left: `${l2Pct}%` }}
                aria-hidden="true"
              />
            )}
          </div>
        </div>
      )}

      {/* Bottom-Right Subtle CTA Pill ("🎁 做一棵送给朋友", matching f_02.jpg) */}
      {calligraphyState.showSharePill && (
        <button
          type="button"
          className="aurora-share-pill"
          onClick={() => {
            setFriendNameInput(recipientDisplay);
            setShareModalOpen(true);
          }}
        >
          <svg
            className="aurora-gift-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="8" width="18" height="4" rx="1" />
            <path d="M12 8v13" />
            <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
            <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
          </svg>
          <span>做一棵送给朋友</span>
        </button>
      )}

      {/* Quick Customize & Share Modal */}
      {shareModalOpen && (
        <div
          className="aurora-share-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="定制专属名字圣诞树"
          onClick={() => setShareModalOpen(false)}
        >
          <div className="aurora-share-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="aurora-share-title">把 TA 的名字写在这棵圣诞树上</h2>
            <p className="aurora-share-desc">
              输入名字即可立即预览，或一键复制专属链接（支持 <code>?love=名字</code> 参数）
            </p>
            <input
              type="text"
              className="aurora-share-input"
              maxLength={28}
              value={friendNameInput}
              onChange={(e) => setFriendNameInput(e.target.value)}
              placeholder="例如：Yuki / 小星"
              autoFocus
            />
            <div className="aurora-share-actions">
              <button
                type="button"
                className="aurora-share-btn aurora-share-btn--primary"
                onClick={handleCopyFriendLink}
              >
                {copiedLink ? '✓ 已复制专属链接' : '复制链接送给 TA'}
              </button>
              <button
                type="button"
                className="aurora-share-btn"
                onClick={handleApplyFriendName}
              >
                立即预览
              </button>
            </div>
            <button
              type="button"
              className="aurora-share-close"
              onClick={() => setShareModalOpen(false)}
              aria-label="关闭弹窗"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
