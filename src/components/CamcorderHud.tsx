interface CamcorderHudProps {
  visible: boolean;
  dateStamp?: string;
}

/**
 * Opening camcorder viewfinder HUD inspired by the reference video's 0.5s–2.5s beat:
 * corner crop brackets, pulsing [ ] focus reticle, REC indicator, battery, and MNL 1/125 OPEN 3dB.
 */
export function CamcorderHud({ visible, dateStamp }: CamcorderHudProps) {
  return (
    <div
      className={`camcorder-hud ${visible ? 'camcorder-hud--visible' : ''}`}
      aria-hidden="true"
    >
      {/* Corner brackets */}
      <span className="hud-corner hud-corner--tl" />
      <span className="hud-corner hud-corner--tr" />
      <span className="hud-corner hud-corner--bl" />
      <span className="hud-corner hud-corner--br" />

      {/* Top row: REC & battery */}
      <div className="hud-top-bar">
        <div className="hud-rec">
          <span className="hud-rec-dot" />
          <span>REC</span>
        </div>
        <div className="hud-battery">
          <div className="hud-battery-body">
            <span />
            <span />
            <span />
          </div>
          <div className="hud-battery-tip" />
        </div>
      </div>

      {/* Left telemetry readout */}
      <div className="hud-telemetry">
        <span className="hud-badge">MNL</span>
        <span>1/125</span>
        <span>OPEN</span>
        <span>3dB</span>
      </div>

      {/* Center focus reticle */}
      <div className="hud-reticle">
        <span className="hud-reticle-tl" />
        <span className="hud-reticle-tr" />
        <span className="hud-reticle-bl" />
        <span className="hud-reticle-br" />
        <span className="hud-reticle-cross" />
      </div>

      {/* Bottom date stamp */}
      {dateStamp && <div className="hud-date">{dateStamp}</div>}
    </div>
  );
}
