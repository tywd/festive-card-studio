export type HolidayType = 'christmas' | 'newyear' | 'spring' | 'valentine' | 'birthday';

export type ThemeId = 'warm-gold' | 'winter-pastel' | 'midnight-glow';

export type TemplateId =
  | 'aurora-lake-christmas'
  | 'stardust-tree'
  | 'crystal-snowglobe'
  | 'aurora-pine'
  | 'cyber-holo-tree'
  | 'sakura-rose-tree'
  | 'galaxy-vortex-tree'
  | 'gingerbread-lantern-tree'
  | 'holo-collectible'
  | 'fireworks-cinema'
  | 'felt-diorama';

export type BgmTrackId =
  | 'we-wish'
  | 'jingle-bells'
  | 'silent-night'
  | 'carol-of-bells'
  | 'o-christmas-tree'
  | 'deck-the-halls'
  | 'auld-lang-syne';

export type BuiltinSceneId = 'santa-tree' | 'winter-sleigh' | 'golden-finale';

export interface SceneItem {
  id: string;
  /** Built-in multi-layer 2.5D illustrated diorama (works offline & ultra-fast in WeChat) */
  builtinScene: BuiltinSceneId;
  /** Optional custom 9:16 WebP/JPG/PNG illustration URL (overrides built-in diorama when loaded) */
  imageUrl?: string;
  /** Optional subtle caption or scene label */
  label?: string;
}

export interface PolaroidPhoto {
  url: string;
  caption?: string;
  date?: string;
  note?: string;
}

export interface CardOrderConfig {
  id: string;
  holiday: HolidayType;
  theme: ThemeId;
  /** Visual card template style */
  template: TemplateId;
  /** Built-in Christmas/Festive synthesizer track (used unless bgmUrl overrides it) */
  bgmTrack?: BgmTrackId;
  /** Top festive title line 1 (e.g. "Merry") */
  titleTop: string;
  /** Top festive title line 2 (e.g. "Christmas") */
  titleBottom: string;
  /** Recipient name */
  to: string;
  /** Sender name */
  from: string;
  /** Primary animated blessing */
  blessing: string;
  /** Secondary personal Chinese/English warm note */
  note: string;
  /** Optional custom buyer Polaroid photo */
  photo?: PolaroidPhoto;
  /** Optional gallery of buyer Polaroid photos hung on 3D Christmas tree ornaments */
  photos?: PolaroidPhoto[];
  /** Optional custom MP3/M4A BGM URL; falls back to built-in multi-track Web Audio synthesizer */
  bgmUrl?: string;
  /** Ordered scenes for the felt-diorama 10s showcase cadence & interactive swipe */
  scenes: SceneItem[];
  /** Date stamp printed on the envelope/seal */
  dateStamp?: string;
}
