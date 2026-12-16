import confetti from 'canvas-confetti';
import { THEME_PALETTES } from '../config/defaultOrder';
import type { ThemeId } from '../types/card';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Festive multi-angle confetti burst when opening an e-card.
 */
export function fireOpeningConfetti(theme: ThemeId): void {
  if (prefersReducedMotion()) return;
  const colors = THEME_PALETTES[theme].confettiColors;

  void confetti({
    particleCount: 52,
    spread: 68,
    startVelocity: 38,
    origin: { x: 0.5, y: 0.58 },
    colors,
    scalar: 0.92,
    ticks: 180,
    zIndex: 80,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 28,
      angle: 60,
      spread: 52,
      startVelocity: 34,
      origin: { x: 0.14, y: 0.7 },
      colors,
      scalar: 0.84,
      zIndex: 80,
    });
    void confetti({
      particleCount: 28,
      angle: 120,
      spread: 52,
      startVelocity: 34,
      origin: { x: 0.86, y: 0.7 },
      colors,
      scalar: 0.84,
      zIndex: 80,
    });
  }, 220);
}

/**
 * Crisp localized burst for interactive tap / celebration buttons.
 */
export function fireCelebrationBurst(
  theme: ThemeId,
  origin: { x: number; y: number } = { x: 0.5, y: 0.62 }
): void {
  if (prefersReducedMotion()) return;
  const colors = THEME_PALETTES[theme].confettiColors;

  void confetti({
    particleCount: 44,
    spread: 76,
    startVelocity: 32,
    origin,
    colors,
    scalar: 0.88,
    ticks: 160,
    zIndex: 80,
  });
}

/**
 * Subtle golden stardust shimmer when flipping the 3D holo card.
 */
export function fireCardFlipSparkle(theme: ThemeId): void {
  if (prefersReducedMotion()) return;
  const colors = THEME_PALETTES[theme].confettiColors;

  void confetti({
    particleCount: 24,
    spread: 58,
    startVelocity: 24,
    gravity: 0.7,
    origin: { x: 0.5, y: 0.48 },
    colors,
    shapes: ['circle', 'square'],
    scalar: 0.72,
    ticks: 120,
    zIndex: 80,
  });
}
