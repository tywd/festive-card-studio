import { BGM_TRACKS } from '../audio/festiveSynth';
import type {
  BgmTrackId,
  CardOrderConfig,
  HolidayType,
  TemplateId,
  ThemeId,
} from '../types/card';
import {
  DEFAULT_ORDER,
  HOLIDAY_PRESETS,
  TEMPLATE_CATALOG,
  THEME_PALETTES,
} from './defaultOrder';

export interface CompactOrderPayload {
  id?: string;
  hol?: HolidayType;
  tpl?: TemplateId;
  bgm?: BgmTrackId;
  t?: ThemeId;
  tt?: string;
  tb?: string;
  to?: string;
  fr?: string;
  bl?: string;
  nt?: string;
  dt?: string;
  pu?: string;
  pc?: string;
  ps?: Array<{ u: string; c?: string }>;
  bg?: string;
  imgs?: string[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeOrderToShortParam(order: CardOrderConfig): string {
  const payload: CompactOrderPayload = {
    id: order.id !== DEFAULT_ORDER.id ? order.id : undefined,
    hol: order.holiday !== DEFAULT_ORDER.holiday ? order.holiday : undefined,
    tpl: order.template !== DEFAULT_ORDER.template ? order.template : undefined,
    bgm: order.bgmTrack && order.bgmTrack !== DEFAULT_ORDER.bgmTrack ? order.bgmTrack : undefined,
    t: order.theme !== DEFAULT_ORDER.theme ? order.theme : undefined,
    tt: order.titleTop !== DEFAULT_ORDER.titleTop ? order.titleTop : undefined,
    tb: order.titleBottom !== DEFAULT_ORDER.titleBottom ? order.titleBottom : undefined,
    to: order.to,
    fr: order.from,
    bl: order.blessing,
    nt: order.note,
    dt: order.dateStamp !== DEFAULT_ORDER.dateStamp ? order.dateStamp : undefined,
    pu: order.photo?.url || undefined,
    pc: order.photo?.caption || undefined,
    ps: order.photos?.length
      ? order.photos.map((p) => ({ u: p.url, c: p.caption }))
      : undefined,
    bg: order.bgmUrl || undefined,
    imgs: order.scenes.some((s) => s.imageUrl)
      ? order.scenes.map((s) => s.imageUrl || '')
      : undefined,
  };
  const clean = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== '')
  );
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  return bytesToBase64Url(bytes);
}

export function decodeShortParam(encoded: string): Partial<CardOrderConfig> | null {
  try {
    const jsonStr = new TextDecoder().decode(base64UrlToBytes(encoded));
    const parsed = JSON.parse(jsonStr) as CompactOrderPayload;
    const theme: ThemeId =
      parsed.t && parsed.t in THEME_PALETTES ? parsed.t : DEFAULT_ORDER.theme;
    const template: TemplateId =
      parsed.tpl && parsed.tpl in TEMPLATE_CATALOG ? parsed.tpl : DEFAULT_ORDER.template;
    const holiday: HolidayType =
      parsed.hol && parsed.hol in HOLIDAY_PRESETS ? parsed.hol : DEFAULT_ORDER.holiday;
    const bgmTrack: BgmTrackId =
      parsed.bgm && parsed.bgm in BGM_TRACKS
        ? parsed.bgm
        : TEMPLATE_CATALOG[template].defaultBgm;
    const scenes = DEFAULT_ORDER.scenes.map((scene, idx) => ({
      ...scene,
      imageUrl: parsed.imgs?.[idx] || undefined,
    }));
    return {
      id: parsed.id || DEFAULT_ORDER.id,
      holiday,
      template,
      bgmTrack,
      theme,
      titleTop: parsed.tt || DEFAULT_ORDER.titleTop,
      titleBottom: parsed.tb || DEFAULT_ORDER.titleBottom,
      to: parsed.to ?? DEFAULT_ORDER.to,
      from: parsed.fr ?? DEFAULT_ORDER.from,
      blessing: parsed.bl ?? DEFAULT_ORDER.blessing,
      note: parsed.nt ?? DEFAULT_ORDER.note,
      dateStamp: parsed.dt || DEFAULT_ORDER.dateStamp,
      bgmUrl: parsed.bg || undefined,
      photo: parsed.pu
        ? { url: parsed.pu, caption: parsed.pc || `${parsed.tt || 'Festive'} Memory` }
        : undefined,
      photos: parsed.ps?.length
        ? parsed.ps.map((p) => ({ url: p.u, caption: p.c }))
        : undefined,
      scenes,
    };
  } catch {
    return null;
  }
}

export function mergeOrderConfig(partial: Partial<CardOrderConfig> | null): CardOrderConfig {
  if (!partial) return DEFAULT_ORDER;
  const theme: ThemeId =
    partial.theme && partial.theme in THEME_PALETTES ? partial.theme : DEFAULT_ORDER.theme;
  const template: TemplateId =
    partial.template && partial.template in TEMPLATE_CATALOG
      ? partial.template
      : DEFAULT_ORDER.template;
  const holiday: HolidayType =
    partial.holiday && partial.holiday in HOLIDAY_PRESETS
      ? partial.holiday
      : DEFAULT_ORDER.holiday;
  const bgmTrack: BgmTrackId =
    partial.bgmTrack && partial.bgmTrack in BGM_TRACKS
      ? partial.bgmTrack
      : TEMPLATE_CATALOG[template].defaultBgm;
  return {
    ...DEFAULT_ORDER,
    ...partial,
    holiday,
    template,
    bgmTrack,
    theme,
    scenes: partial.scenes?.length ? partial.scenes : DEFAULT_ORDER.scenes,
  };
}

export interface RuntimeFlags {
  studioMode: boolean;
  autoplayMode: boolean;
  orderId: string | null;
  encodedConfig: string | null;
  templateOverride: TemplateId | null;
  bgmOverride: BgmTrackId | null;
  loveName: string | null;
  isCustomDelivery: boolean;
}

function formatLoveName(raw: string): string {
  const trimmed = raw.trim().slice(0, 32);
  if (!trimmed) return '';
  if (/^[a-z]+$/.test(trimmed)) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return trimmed;
}

export function parseRuntimeFlags(search: string = window.location.search): RuntimeFlags {
  const params = new URLSearchParams(search);
  const rawTpl = params.get('tpl');
  const templateOverride: TemplateId | null =
    rawTpl && rawTpl in TEMPLATE_CATALOG ? (rawTpl as TemplateId) : null;
  const rawBgm = params.get('bgm');
  const bgmOverride: BgmTrackId | null =
    rawBgm && rawBgm in BGM_TRACKS ? (rawBgm as BgmTrackId) : null;
  const orderId = params.get('o');
  const encodedConfig = params.get('c');
  const rawLove = params.get('love') || params.get('to');
  const loveName = rawLove ? formatLoveName(rawLove) || null : null;
  return {
    studioMode: params.get('studio') === '1',
    autoplayMode: params.get('autoplay') === '1',
    orderId,
    encodedConfig,
    templateOverride,
    bgmOverride,
    loveName,
    isCustomDelivery: Boolean(orderId || encodedConfig || loveName),
  };
}

export async function resolveOrderFromUrl(
  search: string = window.location.search
): Promise<{ order: CardOrderConfig; source: 'default' | 'short-param' | 'order-json' }> {
  const { orderId, encodedConfig, templateOverride, bgmOverride, loveName } =
    parseRuntimeFlags(search);

  let baseOrder = DEFAULT_ORDER;
  let source: 'default' | 'short-param' | 'order-json' = 'default';

  if (encodedConfig) {
    const decoded = decodeShortParam(encodedConfig);
    if (decoded) {
      baseOrder = mergeOrderConfig(decoded);
      source = 'short-param';
    }
  } else if (orderId && /^[a-zA-Z0-9_-]{1,48}$/.test(orderId)) {
    try {
      const response = await fetch(`/orders/${orderId}.json`, { cache: 'no-cache' });
      if (response.ok) {
        const data = (await response.json()) as Partial<CardOrderConfig>;
        baseOrder = mergeOrderConfig(data);
        source = 'order-json';
      }
    } catch {
      // Fallback to default demo order if order file is missing
    }
  }

  if (loveName) {
    baseOrder = {
      ...baseOrder,
      to: loveName,
      template: templateOverride || 'aurora-lake-christmas',
    };
  }

  if (templateOverride) {
    baseOrder = {
      ...baseOrder,
      template: templateOverride,
      bgmTrack: bgmOverride || TEMPLATE_CATALOG[templateOverride].defaultBgm,
    };
  } else if (bgmOverride) {
    baseOrder = { ...baseOrder, bgmTrack: bgmOverride };
  }

  return { order: baseOrder, source };
}
