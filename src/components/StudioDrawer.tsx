import { useState } from 'react';
import { THEME_PALETTES } from '../config/defaultOrder';
import { encodeOrderToShortParam } from '../config/urlConfig';
import type { CardOrderConfig, ThemeId } from '../types/card';

interface StudioDrawerProps {
  order: CardOrderConfig;
  showSafeZone: boolean;
  onChangeOrder: (next: CardOrderConfig) => void;
  onToggleSafeZone: () => void;
  onReplay: () => void;
}

/**
 * Creator-only customization drawer (visible only when `?studio=1` is in the URL).
 * Prevents recipient free-riding while making order fulfillment & Shorts recording effortless.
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
      <button
        type="button"
        className="studio-fab"
        onClick={() => setOpen((v) => !v)}
      >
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
            <label>
              订单 ID
              <input
                name="orderId"
                value={order.id}
                onChange={(e) => updateField('id', e.target.value)}
                placeholder="xmas-001"
              />
            </label>

            <label>
              主题氛围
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
              逐字浮现主祝福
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
              买家拍立得照片 URL（选填）
              <input
                name="photoUrl"
                value={order.photo?.url || ''}
                onChange={(e) =>
                  updateField(
                    'photo',
                    e.target.value
                      ? { url: e.target.value, caption: order.photo?.caption || 'Our Christmas' }
                      : undefined
                  )
                }
                placeholder="https://... 或 /photos/001.webp"
              />
            </label>

            {order.photo?.url && (
              <label className="studio-full">
                拍立得配文
                <input
                  name="photoCaption"
                  value={order.photo.caption || ''}
                  onChange={(e) =>
                    updateField('photo', {
                      url: order.photo!.url,
                      caption: e.target.value,
                    })
                  }
                />
              </label>
            )}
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
