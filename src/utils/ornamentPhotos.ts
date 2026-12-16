import * as THREE from 'three';
import type { CardOrderConfig, PolaroidPhoto } from '../types/card';

export interface OrnamentMemory {
  id: string;
  caption: string;
  date: string;
  note: string;
  imageUrl?: string;
  artVariant: number;
  previewDataUrl: string;
}

const DEFAULT_MEMORIES: Array<{
  caption: string;
  date: string;
  note: string;
  bgA: string;
  bgB: string;
  accent: string;
  emoji: string;
}> = [
  {
    caption: '平安夜的初雪',
    date: '12 · 24',
    note: '雪花落在肩头的那一刻，心里第一个想起的就是你。',
    bgA: '#1d2b4f',
    bgB: '#4c3b6e',
    accent: '#ffd884',
    emoji: '❄️',
  },
  {
    caption: '暖冬热红酒',
    date: '12 · 25',
    note: '愿这个冬天有热茶、有星光，更有一直陪在你身边的温暖。',
    bgA: '#4a1b1d',
    bgB: '#8c3b2b',
    accent: '#ffcf7d',
    emoji: '🍷',
  },
  {
    caption: '树下许愿时刻',
    date: '2026',
    note: '把所有没说出口的好运与偏爱，都悄悄挂在这棵星光树上。',
    bgA: '#12382c',
    bgB: '#2a5f46',
    accent: '#ffe296',
    emoji: '🎄',
  },
  {
    caption: '星河与烟花',
    date: 'NEW YEAR',
    note: '愿新的一年烟花常绽，所行之处皆是坦途与惊喜。',
    bgA: '#181336',
    bgB: '#48245c',
    accent: '#ff9ebb',
    emoji: '🎆',
  },
  {
    caption: '驯鹿铃声来信',
    date: 'SPECIAL',
    note: '叮叮当当的铃声越过雪夜，只为把这份心意准时送达。',
    bgA: '#2c1e16',
    bgB: '#6e4228',
    accent: '#ffd480',
    emoji: '🦌',
  },
  {
    caption: '永远被偏爱',
    date: 'FOREVER',
    note: '愿你永远保持热爱与自在，每一天都像拆开礼物一样开心。',
    bgA: '#3d1936',
    bgB: '#7a2e55',
    accent: '#ffe3a8',
    emoji: '🎁',
  },
];

/**
 * Renders a crisp high-DPI Polaroid ornament card onto an offscreen canvas.
 * Used both as a Three.js Mesh texture hanging on the 3D tree AND as instant preview in the zoom modal.
 */
export function renderPolaroidCanvas(
  memory: Omit<OrnamentMemory, 'previewDataUrl'>,
  loadedImg?: HTMLImageElement | null
): HTMLCanvasElement {
  const width = 340;
  const height = 420;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const preset = DEFAULT_MEMORIES[memory.artVariant % DEFAULT_MEMORIES.length];

  // Outer warm cream Polaroid frame with subtle gold border
  ctx.fillStyle = '#fff9f0';
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 186, 102, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, 15);
  ctx.stroke();

  // Inner photo window
  const padX = 22;
  const padTop = 24;
  const photoW = width - padX * 2;
  const photoH = 296;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, padTop, photoW, photoH, 10);
  ctx.clip();

  if (loadedImg && loadedImg.complete && loadedImg.naturalWidth > 0) {
    // Center-crop cover draw for real buyer photo
    const imgRatio = loadedImg.naturalWidth / loadedImg.naturalHeight;
    const boxRatio = photoW / photoH;
    let drawW = photoW;
    let drawH = photoH;
    let offsetX = padX;
    let offsetY = padTop;
    if (imgRatio > boxRatio) {
      drawW = photoH * imgRatio;
      offsetX = padX - (drawW - photoW) / 2;
    } else {
      drawH = photoW / imgRatio;
      offsetY = padTop - (drawH - photoH) / 2;
    }
    ctx.drawImage(loadedImg, offsetX, offsetY, drawW, drawH);
  } else {
    // Artistic festive illustration fallback when buyer hasn't uploaded custom photos
    const grad = ctx.createLinearGradient(padX, padTop, padX + photoW, padTop + photoH);
    grad.addColorStop(0, preset.bgA);
    grad.addColorStop(1, preset.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(padX, padTop, photoW, photoH);

    // Warm radial moon/bokeh glow
    const glow = ctx.createRadialGradient(
      padX + photoW * 0.5,
      padTop + photoH * 0.42,
      8,
      padX + photoW * 0.5,
      padTop + photoH * 0.42,
      148
    );
    glow.addColorStop(0, 'rgba(255, 240, 198, 0.45)');
    glow.addColorStop(0.5, 'rgba(255, 206, 130, 0.14)');
    glow.addColorStop(1, 'rgba(255, 206, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(padX, padTop, photoW, photoH);

    // Twinkling decorative stars & snow dots
    for (let i = 0; i < 28; i++) {
      const sx = padX + ((i * 53 + memory.artVariant * 37) % photoW);
      const sy = padTop + ((i * 71 + memory.artVariant * 29) % (photoH - 40));
      const sr = 1.2 + (i % 4) * 0.9;
      ctx.fillStyle = i % 3 === 0 ? preset.accent : 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle snow hill silhouette at bottom of illustration
    ctx.fillStyle = 'rgba(255, 250, 242, 0.16)';
    ctx.beginPath();
    ctx.moveTo(padX, padTop + photoH);
    ctx.quadraticCurveTo(
      padX + photoW * 0.35,
      padTop + photoH - 54,
      padX + photoW,
      padTop + photoH - 22
    );
    ctx.lineTo(padX + photoW, padTop + photoH);
    ctx.closePath();
    ctx.fill();

    // Central golden ring + festive emblem
    ctx.strokeStyle = 'rgba(255, 232, 178, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(padX + photoW / 2, padTop + photoH * 0.46, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(preset.emoji, padX + photoW / 2, padTop + photoH * 0.47);
  }

  // Date stamp pill inside photo bottom-right
  ctx.fillStyle = 'rgba(18, 12, 10, 0.56)';
  ctx.beginPath();
  ctx.roundRect(padX + photoW - 92, padTop + photoH - 34, 82, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe5ab';
  ctx.font = '600 12px "SF Mono", Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(memory.date, padX + photoW - 51, padTop + photoH - 22);

  ctx.restore();

  // Bottom Polaroid handwritten-style caption
  ctx.fillStyle = '#3b2416';
  ctx.font = '600 22px Georgia, "Songti SC", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(memory.caption, width / 2, padTop + photoH + 42);

  ctx.fillStyle = '#9e744e';
  ctx.font = '500 12px "SF Mono", Menlo, monospace';
  ctx.fillText('✦ CLICK TO SPIN & ZOOM ✦', width / 2, padTop + photoH + 74);

  return canvas;
}

/**
 * Builds 6 hanging ornament photo memories for the 3D tree, seamlessly prioritizing
 * buyer-uploaded order.photo / order.photos[] while filling remaining slots with curated winter cards.
 */
export function buildOrnamentMemories(order: CardOrderConfig): OrnamentMemory[] {
  const customList: PolaroidPhoto[] = [];
  if (order.photos?.length) {
    customList.push(...order.photos);
  }
  if (order.photo?.url && !customList.some((p) => p.url === order.photo?.url)) {
    customList.unshift(order.photo);
  }

  const count = 6;
  const result: OrnamentMemory[] = [];

  for (let i = 0; i < count; i++) {
    const custom = customList[i];
    const fallback = DEFAULT_MEMORIES[i % DEFAULT_MEMORIES.length];
    const base: Omit<OrnamentMemory, 'previewDataUrl'> = {
      id: `orn-${i}`,
      caption: custom?.caption || fallback.caption,
      date: custom?.date || order.dateStamp || fallback.date,
      note: custom?.note || (i === 0 ? order.note : fallback.note),
      imageUrl: custom?.url,
      artVariant: i,
    };
    const canvas = renderPolaroidCanvas(base, null);
    result.push({
      ...base,
      previewDataUrl: canvas.toDataURL('image/png'),
    });
  }

  return result;
}

/**
 * Creates a Three.js CanvasTexture for a hanging Polaroid card and asynchronously upgrades it
 * if the ornament points to a real buyer photo URL.
 */
export function createOrnamentTexture(memory: OrnamentMemory): THREE.CanvasTexture {
  const canvas = renderPolaroidCanvas(memory, null);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  if (memory.imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const upgraded = renderPolaroidCanvas(memory, img);
      texture.image = upgraded;
      texture.needsUpdate = true;
    };
    img.src = memory.imageUrl;
  }

  return texture;
}
