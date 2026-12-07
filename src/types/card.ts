export type HolidayType = 'christmas' | 'newyear' | 'spring' | 'valentine' | 'birthday';

export type ThemeId = 'warm-gold' | 'winter-pastel' | 'midnight-glow';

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
}

export interface CardOrderConfig {
  id: string;
  holiday: HolidayType;
  theme: ThemeId;
  /** Top festive title line 1 (e.g. "Merry") */
  titleTop: string;
  /** Top festive title line 2 (e.g. "Christmas") */
  titleBottom: string;
  /** Recipient name */
  to: string;
  /** Sender name */
  from: string;
  /** Primary lower-third animated blessing (reference: "All I want for Christmas is you 🎄🎅") */
  blessing: string;
  /** Secondary personal Chinese/English warm note shown after opening */
  note: string;
  /** Optional custom buyer Polaroid photo */
  photo?: PolaroidPhoto;
  /** Optional custom MP3/M4A BGM URL; falls back to built-in cozy Web Audio Christmas music box */
  bgmUrl?: string;
  /** Ordered scenes for the 10s showcase cadence & interactive swipe */
  scenes: SceneItem[];
  /** Date stamp printed on the envelope/seal */
  dateStamp?: string;
}
