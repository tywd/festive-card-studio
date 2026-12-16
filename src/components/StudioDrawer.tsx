import { useState } from 'react';
import { BGM_TRACK_LIST } from '../audio/festiveSynth';
import {
  HOLIDAY_PRESETS,
  TEMPLATE_CATALOG,
  TEMPLATE_LIST,
  THEME_PALETTES,
} from '../config/defaultOrder';
import { encodeOrderToShortParam } from '../config/urlConfig';
import type {
  BgmTrackId,
  CardOrderConfig,
  HolidayType,
  TemplateId,
  ThemeId,
} from '../types/card';

interface StudioDrawerProps {
  order: CardOrderConfig;
  showSafeZone: boolean;
  onChangeOrder: (next: CardOrderConfig) => void;
  onToggleSafeZone: () => void;
  onReplay: () => void;
}

/**
 * Creator-only customization drawer (visible only when `?studio=1` is in the URL).
 * Supports 10 templates, 7 built-in Christmas/Festive BGM tracks, multi-photo tree ornaments,
 * and buyer short-link generation.
 */
export function StudioDrawer({
  order,
  showSafeZone,
  onChangeOrder,
  onToggleSafeZone,
  onReplay,
}: StudioDrawerProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const updateField = <K extends keyof CardOrderConfig>(key: K, value: CardOrderConfig[K]) => {
    onChangeOrder({ ...order, [key]: value });
  };

  const handleChangeTemplate = (nextTemplate: TemplateId) => {
    onChangeOrder({
      ...order,
      template: nextTemplate,
      bgmTrack: TEMPLATE_CATALOG[nextTemplate].defaultBgm,
    });
  };

  const handleChangeHoliday = (nextHoliday: HolidayType) => {
    const preset = HOLIDAY_PRESETS[nextHoliday];
    onChangeOrder({
      ...order,
      holiday: nextHoliday,
      titleTop: preset.defaultTitleTop,
      titleBottom: preset.defaultTitleBottom,
      blessing: preset.defaultBlessing,
      note: preset.defaultNote,
      dateStamp: preset.defaultDateStamp,
    });
  };

  const handleCopyShortLink = async () => {
    const code = encodeOrderToShortParam(order);
    const url = `${window.location.origin}${window.location.pathname}?c=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('复制买家专属短链接：', url);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(order, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = `${order.id || 'order'}.json`;
    a.click();
    URL.revokeObjectURL(href);
  };

  return (
    <div className="studio-dock">
      <button type="button" className="studio-fab" onClick={() => setOpen((v) => !v)}>
        {open ? '收起定制面板' : '✦ 创作者定制台'}
      </button>

      {open && (
        <aside className="studio-panel" aria-label="创作者定制参数面板">
          <div className="studio-panel-head">
            <strong>订单定制台（仅 ?studio=1 可见）</strong>
            <div className="studio-head-actions">
              <button type="button" onClick={onToggleSafeZone}>
                {showSafeZone ? '隐藏安全区' : '显示9:16安全区'}
              </button>
              <button type="button" onClick={onReplay}>
                重播动效
              </button>
            </div>
          </div>

          <div className="studio-grid">
            <label className="studio-full">
              视觉模板（10 套可选，含 7 套 3D 粒子）
              <select
                name="template"
                value={order.template}
                onChange={(e) => handleChangeTemplate(e.target.value as TemplateId)}
              >
                {TEMPLATE_LIST.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.icon} {tpl.name}（{tpl.badge}）
                  </option>
                ))}
              </select>
            </label>

            <label>
              节日 / 场景
              <select
                name="holiday"
                value={order.holiday}
                onChange={(e) => handleChangeHoliday(e.target.value as HolidayType)}
              >
                {Object.values(HOLIDAY_PRESETS).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.icon} {h.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              配色氛围
              <select
                name="theme"
                value={order.theme}
                onChange={(e) => updateField('theme', e.target.value as ThemeId)}
              >
                {Object.values(THEME_PALETTES).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="studio-full">
              圣诞 / 节日配乐（7 首内置音乐盒）
              <select
                name="bgmTrack"
                value={order.bgmTrack || 'we-wish'}
                onChange={(e) => updateField('bgmTrack', e.target.value as BgmTrackId)}
              >
                {BGM_TRACK_LIST.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    🎵 {tr.name} · {tr.timbreLabel} ({tr.englishName})
                  </option>
                ))}
              </select>
            </label>

            <label>
              收件人 (To)
              <input
                name="to"
                value={order.to}
                onChange={(e) => updateField('to', e.target.value)}
              />
            </label>

            <label>
              寄件人 (From)
              <input
                name="from"
                value={order.from}
                onChange={(e) => updateField('from', e.target.value)}
              />
            </label>

            <label className="studio-full">
              顶部艺术字（两行）
              <div className="studio-inline">
                <input
                  name="titleTop"
                  value={order.titleTop}
                  onChange={(e) => updateField('titleTop', e.target.value)}
                  placeholder="Merry"
                />
                <input
                  name="titleBottom"
                  value={order.titleBottom}
                  onChange={(e) => updateField('titleBottom', e.target.value)}
                  placeholder="Christmas"
                />
              </div>
            </label>

            <label className="studio-full">
              主祝福语
              <input
                name="blessing"
                value={order.blessing}
                onChange={(e) => updateField('blessing', e.target.value)}
              />
            </label>

            <label className="studio-full">
              专属卡片寄语
              <textarea
                name="note"
                rows={2}
                value={order.note}
                onChange={(e) => updateField('note', e.target.value)}
              />
            </label>

            <label className="studio-full">
              自定义挂件照片 URL（会优先挂在 3D 树上，支持填多张用逗号隔开）
              <input
                name="photoUrls"
                value={
                  order.photos?.length
                    ? order.photos.map((p) => p.url).join(', ')
                    : order.photo?.url || ''
                }
                onChange={(e) => {
                  const urls = e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (urls.length === 0) {
                    onChangeOrder({ ...order, photo: undefined, photos: undefined });
                  } else {
                    onChangeOrder({
                      ...order,
                      photo: { url: urls[0], caption: order.photo?.caption || 'Our Memory' },
                      photos: urls.map((url, idx) => ({
                        url,
                        caption: idx === 0 ? order.photo?.caption || 'Our Memory' : `Memory #${idx + 1}`,
                      })),
                    });
                  }
                }}
                placeholder="https://...1.webp, https://...2.webp"
              />
            </label>

            <label className="studio-full">
              自定义 MP3 音乐链接（选填，留空则播上方内置音乐盒）
              <input
                name="bgmUrl"
                value={order.bgmUrl || ''}
                onChange={(e) => updateField('bgmUrl', e.target.value || undefined)}
                placeholder="/audio/christmas.mp3 或 https://..."
              />
            </label>
          </div>

          <div className="studio-footer">
            <button type="button" className="studio-btn-primary" onClick={handleCopyShortLink}>
              {copied ? '✓ 已复制短参链接' : '复制买家短参链接 (?c=)'}
            </button>
            <button type="button" className="studio-btn-secondary" onClick={handleDownloadJson}>
              导出订单 JSON
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
