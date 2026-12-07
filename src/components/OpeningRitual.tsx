interface OpeningRitualProps {
  to: string;
  from: string;
  dateStamp?: string;
  onOpen: () => void;
}

/**
 * Interactive opening ritual matching the reference video's dark warm golden bokeh lead-in (0.00s).
 * First tap unlocks Web Audio / HTMLAudio cleanly in WeChat in-app browser & iOS Safari.
 */
export function OpeningRitual({ to, from, dateStamp, onOpen }: OpeningRitualProps) {
  return (
    <div className="opening-overlay" role="dialog" aria-label="开启圣诞电子贺卡">
      <div className="opening-card">
        <div className="opening-stamp">{dateStamp || '2026 · 12 · 24'}</div>

        <div className="envelope-visual" aria-hidden="true">
          <div className="envelope-flap" />
          <div className="envelope-body">
            <span className="envelope-label">Special Delivery</span>
            <strong className="envelope-recipient">To {to}</strong>
          </div>
          <div className="wax-seal">
            <span>🎄</span>
          </div>
        </div>

        <p className="opening-hint">
          来自 <strong>{from}</strong> 的一份圣诞暖光来信
        </p>

        <button
          type="button"
          className="open-trigger-btn"
          onClick={onOpen}
        >
          <span className="open-trigger-ring" aria-hidden="true" />
          <span className="open-trigger-label">轻触拆封 · 开启祝福</span>
        </button>

        <span className="opening-audio-tip">建议开启声音体验完整圣诞音乐盒</span>
      </div>
    </div>
  );
}
