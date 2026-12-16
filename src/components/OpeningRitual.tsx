import { HOLIDAY_PRESETS, TEMPLATE_CATALOG } from '../config/defaultOrder';
import type { HolidayType, TemplateId } from '../types/card';

interface OpeningRitualProps {
  to: string;
  from: string;
  holiday: HolidayType;
  template: TemplateId;
  dateStamp?: string;
  onOpen: () => void;
}

/**
 * Interactive opening ritual: first tap unlocks Web Audio / HTMLAudio cleanly in WeChat & iOS Safari,
 * while giving instant cover visuals before heavy 3D / WebGL modules finish loading.
 */
export function OpeningRitual({
  to,
  from,
  holiday,
  template,
  dateStamp,
  onOpen,
}: OpeningRitualProps) {
  const holidayMeta = HOLIDAY_PRESETS[holiday];
  const tplMeta = TEMPLATE_CATALOG[template];

  return (
    <div className="opening-overlay" role="dialog" aria-label="开启专属动效电子贺卡">
      <div className="opening-card">
        <div className="opening-stamp">
          {dateStamp || holidayMeta.defaultDateStamp} · {tplMeta.shortName}
        </div>

        <div className="envelope-visual" aria-hidden="true">
          <div className="envelope-flap" />
          <div className="envelope-body">
            <span className="envelope-label">Special Delivery</span>
            <strong className="envelope-recipient">To {to}</strong>
          </div>
          <div className="wax-seal">
            <span>{holidayMeta.icon}</span>
          </div>
        </div>

        <p className="opening-hint">
          来自 <strong>{from}</strong> 的一份{holidayMeta.name}专属来信
        </p>

        <button type="button" className="open-trigger-btn" onClick={onOpen}>
          <span className="open-trigger-ring" aria-hidden="true" />
          <span className="open-trigger-label">轻触拆封 · 开启祝福</span>
        </button>

        <span className="opening-audio-tip">建议开启声音体验完整专属音乐盒</span>
      </div>
    </div>
  );
}
