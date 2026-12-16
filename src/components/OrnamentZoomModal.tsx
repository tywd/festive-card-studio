import { useEffect, useState } from 'react';
import type { OrnamentMemory } from '../utils/ornamentPhotos';

interface OrnamentZoomModalProps {
  memories: OrnamentMemory[];
  activeIndex: number | null;
  to: string;
  from: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

/**
 * Interactive 3D spinning & zooming modal when a user taps a hanging photo ornament on the 3D tree.
 * Enters with a full 360° spin-in, supports interactive flip to read the back memory note,
 * drag-to-tilt 3D inspection, and prev/next browsing across all tree photo ornaments.
 */
export function OrnamentZoomModal({
  memories,
  activeIndex,
  to,
  from,
  onClose,
  onSelectIndex,
}: OrnamentZoomModalProps) {
  const [flipped, setFlipped] = useState(false);
  const [spinSeq, setSpinSeq] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setFlipped(false);
    setTilt({ x: 0, y: 0 });
    if (activeIndex !== null) {
      setSpinSeq((s) => s + 1);
    }
  }, [activeIndex]);

  if (activeIndex === null || !memories[activeIndex]) return null;
  const memory = memories[activeIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectIndex((activeIndex - 1 + memories.length) % memories.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectIndex((activeIndex + 1) % memories.length);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  return (
    <div
      className="ornament-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`查看挂件照片：${memory.caption}`}
      onClick={onClose}
    >
      <div className="ornament-modal-stage" onClick={(e) => e.stopPropagation()}>
        <div className="ornament-modal-top">
          <span className="ornament-counter">
            ✦ 圣诞树回忆挂件 {activeIndex + 1} / {memories.length}
          </span>
          <button
            type="button"
            className="ornament-close-btn"
            onClick={onClose}
            aria-label="关闭并挂回树上"
          >
            ✕ 挂回树上
          </button>
        </div>

        <div
          key={spinSeq}
          className="ornament-spin-perspective ornament-spin-enter"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
          onClick={() => setFlipped((v) => !v)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((v) => !v);
            }
          }}
        >
          <div
            className={`ornament-card-3d ${flipped ? 'ornament-card-3d--flipped' : ''}`}
            style={
              {
                '--orn-rx': `${(-tilt.y * 12).toFixed(2)}deg`,
                '--orn-ry': `${(tilt.x * 16).toFixed(2)}deg`,
              } as React.CSSProperties
            }
          >
            {/* Front: Enlarged Polaroid photo */}
            <div className="ornament-face ornament-face--front">
              <div className="ornament-hook-ring" aria-hidden="true" />
              <div className="ornament-photo-box">
                {memory.imageUrl ? (
                  <img
                    src={memory.imageUrl}
                    alt={memory.caption}
                    className="ornament-real-img"
                  />
                ) : (
                  <img
                    src={memory.previewDataUrl}
                    alt={memory.caption}
                    className="ornament-rendered-img"
                  />
                )}
              </div>
              {memory.imageUrl && (
                <div className="ornament-front-caption">
                  <strong>{memory.caption}</strong>
                  <span>{memory.date}</span>
                </div>
              )}
              <span className="ornament-flip-badge">↻ 轻触翻转看背面寄语</span>
            </div>

            {/* Back: Handwritten-style memory note */}
            <div className="ornament-face ornament-face--back">
              <div className="ornament-back-inner">
                <span className="ornament-back-kicker">MEMORY · {memory.date}</span>
                <h3 className="ornament-back-title">{memory.caption}</h3>
                <p className="ornament-back-note">“{memory.note}”</p>
                <div className="ornament-back-sign">
                  <span>To {to}</span>
                  <strong>From {from}</strong>
                </div>
                <span className="ornament-flip-badge ornament-flip-badge--back">
                  ↻ 轻触翻回照片正面
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="ornament-modal-nav">
          <button type="button" className="tpl-ghost-pill" onClick={handlePrev}>
            ← 上一张
          </button>
          <button
            type="button"
            className="tpl-primary-pill"
            onClick={() => setFlipped((v) => !v)}
          >
            {flipped ? '🖼️ 翻回正面' : '↻ 旋转看背面'}
          </button>
          <button type="button" className="tpl-ghost-pill" onClick={handleNext}>
            下一张 →
          </button>
        </div>
      </div>
    </div>
  );
}
