import type { CardOrderConfig, ThemeId } from '../types/card';
import { DEFAULT_ORDER, THEME_PALETTES } from './defaultOrder';

export interface CompactOrderPayload {
  id?: string;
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
    const scenes = DEFAULT_ORDER.scenes.map((scene, idx) => ({
      ...scene,
      imageUrl: parsed.imgs?.[idx] || undefined,
    }));
    return {
      id: parsed.id || DEFAULT_ORDER.id,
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
        ? { url: parsed.pu, caption: parsed.pc || 'Merry Christmas' }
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
  return {
    ...DEFAULT_ORDER,
    ...partial,
    theme,
    scenes: partial.scenes?.length ? partial.scenes : DEFAULT_ORDER.scenes,
  };
}

export interface RuntimeFlags {
  studioMode: boolean;
  autoplayMode: boolean;
  orderId: string | null;
  encodedConfig: string | null;
}

export function parseRuntimeFlags(search: string = window.location.search): RuntimeFlags {
  const params = new URLSearchParams(search);
  return {
    studioMode: params.get('studio') === '1',
    autoplayMode: params.get('autoplay') === '1',
    orderId: params.get('o'),
    encodedConfig: params.get('c'),
  };
}

export async function resolveOrderFromUrl(
  search: string = window.location.search
): Promise<{ order: CardOrderConfig; source: 'default' | 'short-param' | 'order-json' }> {
  const { orderId, encodedConfig } = parseRuntimeFlags(search);

  if (encodedConfig) {
    const decoded = decodeShortParam(encodedConfig);
    if (decoded) {
      return { order: mergeOrderConfig(decoded), source: 'short-param' };
    }
  }

  if (orderId && /^[a-zA-Z0-9_-]{1,48}$/.test(orderId)) {
    try {
      const response = await fetch(`/orders/${orderId}.json`, { cache: 'no-cache' });
      if (response.ok) {
        const data = (await response.json()) as Partial<CardOrderConfig>;
        return { order: mergeOrderConfig(data), source: 'order-json' };
      }
    } catch {
      // Fallback to default demo order if order file is missing
    }
  }

  return { order: DEFAULT_ORDER, source: 'default' };
}
