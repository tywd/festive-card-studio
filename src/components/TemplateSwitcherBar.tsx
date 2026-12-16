import { TEMPLATE_LIST } from '../config/defaultOrder';
import type { TemplateId } from '../types/card';

interface TemplateSwitcherBarProps {
  activeTemplate: TemplateId;
  onSelectTemplate: (next: TemplateId) => void;
}

/**
 * Compact floating template switcher for live preview & selection.
 * Automatically hidden in buyer delivery links (?o= / ?c=) and video recording (?autoplay=1).
 */
export function TemplateSwitcherBar({
  activeTemplate,
  onSelectTemplate,
}: TemplateSwitcherBarProps) {
  return (
    <nav className="tpl-switcher-bar" aria-label="切换电子贺卡模板">
      {TEMPLATE_LIST.map((tpl) => {
        const active = tpl.id === activeTemplate;
        return (
          <button
            key={tpl.id}
            type="button"
            className={`tpl-switch-chip ${active ? 'tpl-switch-chip--active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectTemplate(tpl.id);
            }}
            title={tpl.tagline}
            aria-pressed={active}
          >
            <span className="tpl-switch-icon" aria-hidden="true">
              {tpl.icon}
            </span>
            <span>{tpl.shortName}</span>
          </button>
        );
      })}
    </nav>
  );
}
