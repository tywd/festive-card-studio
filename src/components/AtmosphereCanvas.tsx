import { useEffect, useRef } from 'react';
import type { ThemeId } from '../types/card';

interface AtmosphereCanvasProps {
  theme: ThemeId;
  /** Higher bokeh intensity during dark intro (0.0s) and mid-beat bokeh transition (5.8s) */
  bokehBoost: boolean;
  /** Normalized parallax offset (-1 to 1) */
  parallaxX: number;
  parallaxY: number;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  hue: 'gold' | 'peach' | 'ice';
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  swayPhase: number;
  depth: number;
  alpha: number;
}

interface Sparkle {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

export function AtmosphereCanvas({
  theme,
  bokehBoost,
  parallaxX,
  parallaxY,
}: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ theme, bokehBoost, parallaxX, parallaxY });
  propsRef.current = { theme, bokehBoost, parallaxX, parallaxY };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const bokehOrbs: BokehOrb[] = Array.from({ length: 16 }, (_, idx) => ({
      x: Math.random() * (width || 400),
      y: Math.random() * (height || 760),
      r: 16 + Math.random() * 44,
      vx: (Math.random() - 0.5) * 9,
      vy: -6 - Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.9,
      hue: idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'peach' : 'ice',
    }));

    const snowFlakes: SnowFlake[] = Array.from({ length: 54 }, () => {
      const depth = 0.35 + Math.random() * 0.85;
      return {
        x: Math.random() * (width || 400),
        y: Math.random() * (height || 760),
        r: 1.1 + depth * 2.4,
        vx: (Math.random() - 0.5) * 14,
        vy: 16 + depth * 32,
        swayPhase: Math.random() * Math.PI * 2,
        depth,
        alpha: 0.35 + depth * 0.55,
      };
    });

    const sparkles: Sparkle[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * (width || 400),
      y: Math.random() * (height || 760),
      size: 2.2 + Math.random() * 3.8,
      phase: Math.random() * Math.PI * 2,
      speed: 1.6 + Math.random() * 2.4,
    }));

    const drawSparkle = (x: number, y: number, size: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
      ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
      ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
      ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const { theme: activeTheme, bokehBoost: boost, parallaxX: px, parallaxY: py } =
        propsRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Warm golden bokeh orbs (especially prominent during dark lead-in & 5.8s breath)
      for (const orb of bokehOrbs) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        orb.phase += orb.speed * dt;

        if (orb.y < -orb.r * 1.4) {
          orb.y = height + orb.r;
          orb.x = Math.random() * width;
        }
        if (orb.x < -orb.r) orb.x = width + orb.r;
        if (orb.x > width + orb.r) orb.x = -orb.r;

        const pulse = 0.65 + 0.35 * Math.sin(orb.phase);
        const alpha = (boost ? 0.42 : 0.2) * pulse;
        const drawX = orb.x + px * 16;
        const drawY = orb.y + py * 12;

        const color =
          activeTheme === 'winter-pastel' && orb.hue === 'ice'
            ? `rgba(196, 232, 255, ${alpha})`
            : orb.hue === 'peach'
              ? `rgba(255, 196, 140, ${alpha})`
              : `rgba(255, 224, 152, ${alpha})`;

        const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, orb.r);
        grad.addColorStop(0, color);
        grad.addColorStop(0.65, color.replace(/[\d.]+\)$/, `${(alpha * 0.48).toFixed(3)})`));
        grad.addColorStop(1, 'rgba(255, 220, 150, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(drawX, drawY, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Drifting snow flecks
      for (const flake of snowFlakes) {
        flake.swayPhase += dt * (0.9 + flake.depth * 0.7);
        flake.x += (flake.vx + Math.sin(flake.swayPhase) * 12) * dt;
        flake.y += flake.vy * dt;

        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x < -10) flake.x = width + 10;
        if (flake.x > width + 10) flake.x = -10;

        const drawX = flake.x + px * flake.depth * 18;
        const drawY = flake.y + py * flake.depth * 14;
        const alpha = flake.alpha * (boost ? 0.68 : 0.92);

        ctx.fillStyle = `rgba(255, 252, 246, ${alpha})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Twinkling warm stardust sparkles
      for (const sp of sparkles) {
        sp.phase += sp.speed * dt;
        const twinkle = Math.max(0, Math.sin(sp.phase));
        if (twinkle > 0.12) {
          drawSparkle(
            sp.x + px * 10,
            sp.y + py * 10,
            sp.size * (0.65 + twinkle * 0.55),
            twinkle * (boost ? 0.95 : 0.78)
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="atmosphere-canvas"
      aria-hidden="true"
    />
  );
}
