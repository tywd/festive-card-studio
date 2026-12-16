import {
  ParticleTreeEngine,
  type ParticleWorldVariant,
} from './ParticleTreeEngine';
import type { CardOrderConfig, TemplateId } from '../types/card';

export interface ParticleTemplateWrapperProps {
  order: CardOrderConfig;
  isOpened: boolean;
  autoplayMode: boolean;
  replayKey: number;
  onOrnamentTap?: () => void;
}

const TEMPLATE_TO_VARIANT: Partial<Record<TemplateId, ParticleWorldVariant>> = {
  'stardust-tree': 'stardust',
  'crystal-snowglobe': 'snowglobe',
  'aurora-pine': 'aurora',
  'cyber-holo-tree': 'cyber',
  'sakura-rose-tree': 'sakura',
  'galaxy-vortex-tree': 'galaxy',
  'gingerbread-lantern-tree': 'lantern',
};

/**
 * Lazy-loaded wrapper routing all 7 3D particle templates into the shared Three.js ParticleTreeEngine
 * (keeps Three.js cleanly inside a single lazy chunk).
 */
export default function StardustTreeTemplate({
  order,
  isOpened,
  autoplayMode,
  replayKey,
  onOrnamentTap,
}: ParticleTemplateWrapperProps) {
  const variant = TEMPLATE_TO_VARIANT[order.template] || 'stardust';
  return (
    <ParticleTreeEngine
      variant={variant}
      order={order}
      isOpened={isOpened}
      autoplayMode={autoplayMode}
      replayKey={replayKey}
      onOrnamentTap={onOrnamentTap}
    />
  );
}
