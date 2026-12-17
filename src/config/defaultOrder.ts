import type {
  BgmTrackId,
  CardOrderConfig,
  HolidayType,
  TemplateId,
  ThemeId,
} from '../types/card';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  backdropDark: string;
  bokehPrimary: string;
  bokehSecondary: string;
  accent: string;
  accentSoft: string;
  vignette: string;
  confettiColors: string[];
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  shortName: string;
  icon: string;
  badge: string;
  tagline: string;
  defaultBgm: BgmTrackId;
  is3DParticle: boolean;
}

export interface HolidayMeta {
  id: HolidayType;
  name: string;
  icon: string;
  defaultTitleTop: string;
  defaultTitleBottom: string;
  defaultBlessing: string;
  defaultNote: string;
  defaultDateStamp: string;
}

export const TEMPLATE_CATALOG: Record<TemplateId, TemplateMeta> = {
  'aurora-lake-christmas': {
    id: 'aurora-lake-christmas',
    name: '极光雪湖圣诞树',
    shortName: '圣诞快乐',
    icon: '🎄',
    badge: '圣诞主推',
    tagline: '雪山湖畔星漩拆礼 + 丝带编织圣诞树 + 水晶球穿越 + 极光烟花手写祝福',
    defaultBgm: 'we-wish',
    is3DParticle: false,
  },
  'stardust-tree': {
    id: 'stardust-tree',
    name: '3D 星尘粒子树',
    shortName: '星尘树',
    icon: '✨',
    badge: '3D 粒子',
    tagline: '3800+ 星尘聚合成 3D 圣诞树 + 挂照旋转放大 + 炸散星海贺卡',
    defaultBgm: 'we-wish',
    is3DParticle: true,
  },
  'crystal-snowglobe': {
    id: 'crystal-snowglobe',
    name: '3D 水晶雪花球',
    shortName: '雪花球',
    icon: '🔮',
    badge: '3D 新增',
    tagline: '透明 Fresnel 玻璃穹顶 + 鎏金底座 + 摇一摇暴雪 + 球内挂照放大',
    defaultBgm: 'silent-night',
    is3DParticle: true,
  },
  'aurora-pine': {
    id: 'aurora-pine',
    name: '极光粒子圣诞树',
    shortName: '极光树',
    icon: '🌌',
    badge: '3D 新增',
    tagline: '北欧 3D GLSL 流动极光幕布 + 冰晶粒子树 + 三色极光切换 + 挂照环',
    defaultBgm: 'carol-of-bells',
    is3DParticle: true,
  },
  'cyber-holo-tree': {
    id: 'cyber-holo-tree',
    name: '赛博霓虹粒子树',
    shortName: '赛博树',
    icon: '⚡',
    badge: '3D 新增',
    tagline: '霓虹青紫全息粒子树 + 3D 悬浮能量环 + 一键能量冲击波 + 悬浮挂照',
    defaultBgm: 'jingle-bells',
    is3DParticle: true,
  },
  'sakura-rose-tree': {
    id: 'sakura-rose-tree',
    name: '鎏金玫瑰雪树',
    shortName: '玫瑰树',
    icon: '🌹',
    badge: '3D 新增',
    tagline: '玫瑰金与樱粉浪漫 3D 粒子树 + 飘落花瓣星雨 + 情侣挂照放大',
    defaultBgm: 'o-christmas-tree',
    is3DParticle: true,
  },
  'galaxy-vortex-tree': {
    id: 'galaxy-vortex-tree',
    name: '银河漩涡烟花树',
    shortName: '银河树',
    icon: '🌠',
    badge: '3D 新增',
    tagline: '1600 颗星辰旋转银河底座 + 3D 空间实时星穹烟花爆炸 + 轨道挂照',
    defaultBgm: 'auld-lang-syne',
    is3DParticle: true,
  },
  'gingerbread-lantern-tree': {
    id: 'gingerbread-lantern-tree',
    name: '暖冬星灯许愿树',
    shortName: '星灯树',
    icon: '🏮',
    badge: '3D 新增',
    tagline: '暖金姜饼治愈粒子树 + 22 盏升空许愿星灯 + 枝头相册挂件',
    defaultBgm: 'deck-the-halls',
    is3DParticle: true,
  },
  'holo-collectible': {
    id: 'holo-collectible',
    name: '3D 镭射烫金藏卡',
    shortName: '镭射卡',
    icon: '💎',
    badge: '纯CSS丝滑',
    tagline: '纯 CSS 3D 全息镭射反光 + 手机陀螺仪联动 + 双面翻转手写信',
    defaultBgm: 'we-wish',
    is3DParticle: false,
  },
  'fireworks-cinema': {
    id: 'fireworks-cinema',
    name: '璀璨烟花夜空',
    shortName: '烟花夜',
    icon: '🎆',
    badge: '百搭节日',
    tagline: '点触夜空即放逼真烟花 + 电影感毛玻璃祝福信笺，圣诞跨年春节通用',
    defaultBgm: 'auld-lang-syne',
    is3DParticle: false,
  },
  'felt-diorama': {
    id: 'felt-diorama',
    name: '经典毛毡暖光',
    shortName: '毛毡版',
    icon: '🧸',
    badge: '原版',
    tagline: '原版 2.5D 毛毡多场景卡点 + 复古相机取景框 + 暖金散景',
    defaultBgm: 'we-wish',
    is3DParticle: false,
  },
};

export const TEMPLATE_LIST: TemplateMeta[] = [
  TEMPLATE_CATALOG['aurora-lake-christmas'],
  TEMPLATE_CATALOG['cyber-holo-tree'],
  TEMPLATE_CATALOG['holo-collectible'],
  TEMPLATE_CATALOG['fireworks-cinema'],
  TEMPLATE_CATALOG['stardust-tree'],
  TEMPLATE_CATALOG['crystal-snowglobe'],
  TEMPLATE_CATALOG['aurora-pine'],
  TEMPLATE_CATALOG['sakura-rose-tree'],
  TEMPLATE_CATALOG['galaxy-vortex-tree'],
  TEMPLATE_CATALOG['gingerbread-lantern-tree'],
  TEMPLATE_CATALOG['felt-diorama'],
];

export const HOLIDAY_PRESETS: Record<HolidayType, HolidayMeta> = {
  christmas: {
    id: 'christmas',
    name: '圣诞 / 平安夜',
    icon: '🎄',
    defaultTitleTop: 'Merry',
    defaultTitleBottom: 'Christmas',
    defaultBlessing: 'All I want for Christmas is you 🎄✨',
    defaultNote: '愿这个平安夜的每一片雪花，都替我拥抱你；新的一年，快乐与平安常伴。',
    defaultDateStamp: '2026 · 12 · 24',
  },
  newyear: {
    id: 'newyear',
    name: '元旦 / 跨年',
    icon: '🎆',
    defaultTitleTop: 'Happy',
    defaultTitleBottom: 'New Year',
    defaultBlessing: 'May every firework light up your 2027 🎆✨',
    defaultNote: '旧岁千般皆如愿，新年万事定称心；愿你所行化坦途，星河长明。',
    defaultDateStamp: '2027 · 01 · 01',
  },
  spring: {
    id: 'spring',
    name: '春节 / 新春',
    icon: '🏮',
    defaultTitleTop: 'Happy',
    defaultTitleBottom: 'Spring Festival',
    defaultBlessing: '岁岁常欢愉，年年皆胜意 🏮🧧',
    defaultNote: '万家灯火处，烟花满城春；祝你新年顺遂安康，所念皆所得。',
    defaultDateStamp: '2027 · 新春',
  },
  valentine: {
    id: 'valentine',
    name: '情人节 / 纪念日',
    icon: '💖',
    defaultTitleTop: 'Forever',
    defaultTitleBottom: 'With You',
    defaultBlessing: 'You are my favorite chapter every day 💖✨',
    defaultNote: '山河远阔，人间烟火，无一是你，无一不是你。',
    defaultDateStamp: '2027 · 02 · 14',
  },
  birthday: {
    id: 'birthday',
    name: '生日快乐',
    icon: '🎂',
    defaultTitleTop: 'Happy',
    defaultTitleBottom: 'Birthday',
    defaultBlessing: 'Make a wish under the stardust 🎂✨',
    defaultNote: '祝你生日快乐！愿你永远拥有热爱、自由与被偏爱的底气。',
    defaultDateStamp: 'SPECIAL DAY',
  },
};

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  'warm-gold': {
    id: 'warm-gold',
    name: '暖金奢华',
    backdropDark: '#160d08',
    bokehPrimary: 'rgba(255, 206, 128, 0.48)',
    bokehSecondary: 'rgba(255, 162, 118, 0.34)',
    accent: '#ff6b57',
    accentSoft: '#ffd480',
    vignette: 'rgba(34, 18, 9, 0.56)',
    confettiColors: ['#ffd87a', '#ff6b57', '#fff4d2', '#f7b249', '#ff9b7d'],
  },
  'winter-pastel': {
    id: 'winter-pastel',
    name: '初雪冰蓝',
    backdropDark: '#0b1524',
    bokehPrimary: 'rgba(198, 232, 255, 0.46)',
    bokehSecondary: 'rgba(255, 224, 168, 0.38)',
    accent: '#63b8ff',
    accentSoft: '#ffe29a',
    vignette: 'rgba(11, 22, 38, 0.54)',
    confettiColors: ['#9cd8ff', '#ffffff', '#ffe29a', '#63b8ff', '#c9e8ff'],
  },
  'midnight-glow': {
    id: 'midnight-glow',
    name: '星夜绯红',
    backdropDark: '#110a1a',
    bokehPrimary: 'rgba(255, 214, 130, 0.45)',
    bokehSecondary: 'rgba(244, 143, 177, 0.3)',
    accent: '#f06277',
    accentSoft: '#ffe08a',
    vignette: 'rgba(18, 10, 28, 0.62)',
    confettiColors: ['#ff6b8b', '#ffe08a', '#d7a8ff', '#ffffff', '#ff9eb5'],
  },
};

export const DEFAULT_ORDER: CardOrderConfig = {
  id: 'demo-festive-2026',
  holiday: 'christmas',
  theme: 'winter-pastel',
  template: 'aurora-lake-christmas',
  bgmTrack: 'we-wish',
  titleTop: 'Merry',
  titleBottom: 'Christmas',
  to: 'Yuki',
  from: '圣诞老人派来的我',
  blessing: 'All I want for Christmas is you 🎄✨',
  note: '愿这个平安夜的每一片雪花，都替我拥抱你；新的一年，快乐与平安常伴。',
  dateStamp: '2026 · 12 · 24',
  scenes: [
    { id: 's1', builtinScene: 'santa-tree', label: '暖光初遇' },
    { id: 's2', builtinScene: 'winter-sleigh', label: '雪夜雪橇' },
    { id: 's3', builtinScene: 'golden-finale', label: '平安夜祝福' },
  ],
};
