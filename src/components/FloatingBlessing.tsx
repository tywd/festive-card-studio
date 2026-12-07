interface FloatingBlessingProps {
  blessing: string;
  to: string;
  from: string;
  note: string;
  showBlessing: boolean;
  showNote: boolean;
}

/**
 * Reference-faithful scattered-letter upward floating & bounce-assemble serif blessing,
 * paired with a soft frosted Christmas letter card for recipient/sender personalization.
 */
export function FloatingBlessing({
  blessing,
  to,
  from,
  note,
  showBlessing,
  showNote,
}: FloatingBlessingProps) {
  const chars = Array.from(blessing);

  return (
    <section className="blessing-zone" aria-live="polite">
      <p className={`blessing-serif ${showBlessing ? 'blessing-serif--visible' : ''}`}>
        {chars.map((char, idx) => {
          const scatterY = 18 + ((idx * 7) % 22);
          const scatterX = ((idx % 2 === 0 ? -1 : 1) * ((idx * 3) % 8));
          const delayMs = idx * 42;
          return (
            <span
              key={`${blessing}-${idx}`}
              className="blessing-char"
              style={
                {
                  '--delay': `${delayMs}ms`,
                  '--start-y': `${scatterY}px`,
                  '--start-x': `${scatterX}px`,
                } as React.CSSProperties
              }
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          );
        })}
      </p>

      <div className={`note-glass ${showNote ? 'note-glass--visible' : ''}`}>
        <div className="note-header">
          <span className="note-to">To: {to}</span>
          <span className="note-sparkle" aria-hidden="true">
            ✦
          </span>
        </div>
        <p className="note-body">{note}</p>
        <div className="note-from">—— {from}</div>
      </div>
    </section>
  );
}
