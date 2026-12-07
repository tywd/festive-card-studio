import { useState } from 'react';
import type { PolaroidPhoto } from '../types/card';

interface PolaroidCardProps {
  photo: PolaroidPhoto;
  visible: boolean;
}

/**
 * Tactile buyer Polaroid photo frame with decorative tape & tap-to-enlarge lightbox.
 */
export function PolaroidCard({ photo, visible }: PolaroidCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`polaroid-card ${visible ? 'polaroid-card--visible' : ''}`}
        onClick={() => setExpanded(true)}
        aria-label="放大查看专属拍立得照片"
      >
        <span className="polaroid-tape" aria-hidden="true" />
        <div className="polaroid-frame">
          <img src={photo.url} alt={photo.caption || '专属回忆'} className="polaroid-img" />
        </div>
        <span className="polaroid-caption">{photo.caption || 'Merry Christmas'}</span>
      </button>

      {expanded && (
        <div
          className="polaroid-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setExpanded(false)}
        >
          <div className="polaroid-lightbox-sheet" onClick={(e) => e.stopPropagation()}>
            <img src={photo.url} alt={photo.caption || '专属回忆'} />
            <div className="polaroid-lightbox-footer">
              <span>{photo.caption || 'Merry Christmas'}</span>
              <button type="button" onClick={() => setExpanded(false)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
