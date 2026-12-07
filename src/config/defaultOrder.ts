import type { CardOrderConfig, ThemeId } from '../types/card';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  backdropDark: string;
  bokehPrimary: string;
  bokehSecondary: string;
  accent: string;
  accentSoft: string;
  vignette: string;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  'warm-gold': {
    id: 'warm-gold',
    name: '暖金毛毡',
    backdropDark: '#1b110a',
    bokehPrimary: 'rgba(255, 206, 128, 0.48)',
    bokehSecondary: 'rgba(255, 162, 118, 0.34)',
    accent: '#ff6b57',
    accentSoft: '#ffd480',
    vignette: 'rgba(34, 18, 9, 0.56)',
  },
  'winter-pastel': {
    id: 'winter-pastel',
    name: '初雪冰蓝',
    backdropDark: '#101a28',
    bokehPrimary: 'rgba(198, 232, 255, 0.46)',
    bokehSecondary: 'rgba(255, 224, 168, 0.38)',
    accent: '#59a9e8',
    accentSoft: '#ffe29a',
    vignette: 'rgba(13, 25, 42, 0.54)',
  },
  'midnight-glow': {
    id: 'midnight-glow',
    name: '平安夜星光',
    backdropDark: '#120d1b',
    bokehPrimary: 'rgba(255, 214, 130, 0.45)',
    bokehSecondary: 'rgba(244, 143, 177, 0.3)',
    accent: '#f06277',
    accentSoft: '#ffe08a',
    vignette: 'rgba(18, 12, 28, 0.62)',
  },
};

export const DEFAULT_ORDER: CardOrderConfig = {
  id: 'demo-xmas-2026',
  holiday: 'christmas',
  theme: 'warm-gold',
  titleTop: 'Merry',
  titleBottom: 'Christmas',
  to: '最可爱的你',
  from: '圣诞老人派来的我',
  blessing: 'All I want for Christmas is you 🎄🎅',
  note: '愿这个平安夜的每一片雪花，都替我拥抱你；新的一年，快乐与平安常伴。',
  dateStamp: '2026 · 12 · 24',
  scenes: [
    { id: 's1', builtinScene: 'santa-tree', label: '暖光初遇' },
    { id: 's2', builtinScene: 'winter-sleigh', label: '雪夜雪橇' },
    { id: 's3', builtinScene: 'golden-finale', label: '平安夜祝福' },
  ],
};
