interface CandyTitleProps {
  topText: string;
  bottomText: string;
  visible: boolean;
}

const CANDY_FILLS = ['#f26a5b', '#ffd56b', '#88d4ab', '#fff7eb', '#ff9b7d'];

/**
 * Playful hand-drawn pastel candy bubble typography matching the reference Short:
 * ☆ Merry ☆ / Christmas — dark espresso outline, alternating festive pastel fills, twinkling stars.
 */
export function CandyTitle({ topText, bottomText, visible }: CandyTitleProps) {
  const renderCandyWord = (word: string, offsetIndex: number) =>
    Array.from(word).map((ch, idx) => {
      if (ch === ' ') {
        return <span key={idx} className="candy-space" />;
      }
      const color = CANDY_FILLS[(idx + offsetIndex) % CANDY_FILLS.length];
      const tilt = ((idx % 2 === 0 ? -1 : 1) * (2.2 + (idx % 3))).toFixed(1);
      return (
        <span
          key={idx}
          className="candy-letter"
          style={{
            color,
            transform: `rotate(${tilt}deg)`,
            animationDelay: `${(idx + offsetIndex) * 45}ms`,
          }}
        >
          {ch}
        </span>
      );
    });

  return (
    <header className={`candy-title ${visible ? 'candy-title--visible' : ''}`}>
      <div className="candy-row candy-row--top">
        <svg className="candy-star candy-star--left" viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 2 L17.3 9.8 L25.6 10.6 L19.2 16.1 L21.1 24.4 L14 20 L6.9 24.4 L8.8 16.1 L2.4 10.6 L10.7 9.8 Z"
            fill="#ffe066"
            stroke="#5a3322"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
        <div className="candy-word">{renderCandyWord(topText, 0)}</div>
        <svg className="candy-star candy-star--right" viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 2 L17.3 9.8 L25.6 10.6 L19.2 16.1 L21.1 24.4 L14 20 L6.9 24.4 L8.8 16.1 L2.4 10.6 L10.7 9.8 Z"
            fill="#9ae3bc"
            stroke="#5a3322"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="candy-row candy-row--bottom">
        <div className="candy-word">{renderCandyWord(bottomText, 2)}</div>
      </div>
    </header>
  );
}
