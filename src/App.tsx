import { useCallback, useEffect, useRef, useState } from 'react';
import { FestiveAudioEngine } from './audio/festiveSynth';
import { AtmosphereCanvas } from './components/AtmosphereCanvas';
import { CamcorderHud } from './components/CamcorderHud';
import { CandyTitle } from './components/CandyTitle';
import { FeltSceneDiorama } from './components/FeltSceneDiorama';
import { FloatingBlessing } from './components/FloatingBlessing';
import { OpeningRitual } from './components/OpeningRitual';
import { PolaroidCard } from './components/PolaroidCard';
import { StudioDrawer } from './components/StudioDrawer';
import { DEFAULT_ORDER, THEME_PALETTES } from './config/defaultOrder';
import { parseRuntimeFlags, resolveOrderFromUrl } from './config/urlConfig';
import type { CardOrderConfig } from './types/card';

type PlayPhase =
  | 'idle'
  | 'lead-in'
  | 'scene-1'
  | 'scene-2'
  | 'bokeh-breath'
  | 'scene-3';

export function App() {
  const flags = parseRuntimeFlags();
  const [order, setOrder] = useState<CardOrderConfig>(DEFAULT_ORDER);
  const [phase, setPhase] = useState<PlayPhase>(flags.autoplayMode ? 'lead-in' : 'idle');
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [showTitle, setShowTitle] = useState(false);
  const [showBlessing, setShowBlessing] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [bokehBreath, setBokehBreath] = useState(true);
  const [rackFocus, setRackFocus] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const audioRef = useRef<FestiveAudioEngine | null>(null);
  const timersRef = useRef<number[]>([]);
  const touchStartXRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  // Load order configuration from ?c= or ?o=
  useEffect(() => {
    let mounted = true;
    void resolveOrderFromUrl().then(({ order: resolved }) => {
      if (!mounted) return;
      setOrder(resolved);
      document.title = `${resolved.titleTop} ${resolved.titleBottom} · To ${resolved.to}`;
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Initialize audio engine & WeChat JSBridge auto-unlock helper
  useEffect(() => {
    const engine = new FestiveAudioEngine(order.bgmUrl);
    audioRef.current = engine;

    const onWeixinReady = () => {
      if (flags.autoplayMode && audioRef.current) {
        void audioRef.current.start().then(setIsPlayingAudio);
      }
    };
    document.addEventListener('WeixinJSBridgeReady', onWeixinReady, false);

    return () => {
      document.removeEventListener('WeixinJSBridgeReady', onWeixinReady, false);
      engine.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current?.setBgmUrl(order.bgmUrl);
  }, [order.bgmUrl]);

  // Reference-inspired 10s motion choreography timeline
  const runChoreography = useCallback(
    (startAudio: boolean) => {
      clearTimers();

      if (startAudio && audioRef.current) {
        void audioRef.current.start().then(setIsPlayingAudio);
      }

      // 0.00s: Dark warm bokeh lead-in
      setPhase('lead-in');
      setActiveSceneIndex(0);
      setBokehBreath(true);
      setRackFocus(true);
      setShowTitle(false);
      setShowBlessing(false);
      setShowNote(false);

      // 0.35s: Scene 1 enters with blur-to-sharp Rack Focus + Camcorder HUD
      schedule(() => {
        setPhase('scene-1');
        setBokehBreath(false);
      }, 350);

      // 0.45s: Release rack-focus blur smoothly to crisp focus
      schedule(() => {
        setRackFocus(false);
      }, 450);

      // 1.15s: Top candy-bubble "☆ Merry ☆ Christmas" pops in
      schedule(() => {
        setShowTitle(true);
      }, 1150);

      // 2.85s: Camcorder HUD exits, cross-dissolve to Scene 2 + scattered-letter blessing starts
      schedule(() => {
        setPhase('scene-2');
        setActiveSceneIndex(1);
        setShowBlessing(true);
      }, 2850);

      // 4.40s: Warm personal recipient note card fades in smoothly
      schedule(() => {
        setShowNote(true);
      }, 4400);

      // 5.80s: Signature dark warm golden bokeh mid-beat breath (title & blessing persist)
      schedule(() => {
        setPhase('bokeh-breath');
        setBokehBreath(true);
      }, 5800);

      // 6.55s: Scene 3 golden-hour finale reveals
      schedule(() => {
        setPhase('scene-3');
        setActiveSceneIndex(2);
        setBokehBreath(false);
      }, 6550);
    },
    [clearTimers, schedule]
  );

  // Autoplay mode for automated 9:16 video recording (?autoplay=1)
  useEffect(() => {
    if (flags.autoplayMode) {
      runChoreography(false);
    }
    return clearTimers;
  }, [flags.autoplayMode, runChoreography, clearTimers]);

  // 2.5D pointer + mobile gyroscope parallax
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      });
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
      setParallax({ x: nx, y: ny });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  const handleToggleAudio = async () => {
    if (!audioRef.current) return;
    const next = await audioRef.current.toggle();
    setIsPlayingAudio(next);
  };

  const handleSelectScene = (index: number) => {
    clearTimers();
    setBokehBreath(false);
    setRackFocus(false);
    setShowTitle(true);
    setShowBlessing(index >= 1);
    setShowNote(index >= 1);
    setPhase(index === 0 ? 'scene-1' : index === 1 ? 'scene-2' : 'scene-3');
    setActiveSceneIndex(index);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (phase === 'idle' || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 42) return;
    const total = order.scenes.length;
    const nextIdx =
      delta < 0 ? (activeSceneIndex + 1) % total : (activeSceneIndex - 1 + total) % total;
    handleSelectScene(nextIdx);
  };

  const palette = THEME_PALETTES[order.theme];
  const isOpened = phase !== 'idle';
  const showCamcorderHud = phase === 'scene-1';
  const hideScenesForBokeh = phase === 'idle' || phase === 'lead-in' || phase === 'bokeh-breath';

  return (
    <main
      className="viewport-shell"
      style={
        {
          '--bg-dark': palette.backdropDark,
          '--accent': palette.accent,
          '--accent-soft': palette.accentSoft,
          '--vignette': palette.vignette,
        } as React.CSSProperties
      }
    >
      <div
        className="card-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Base dark espresso/midnight bokeh canvas floor */}
        <div className="stage-dark-floor" />

        {/* Multi-scene 2.5D felt dioramas (faded down cleanly during dark bokeh breath) */}
        <div className={`scenes-wrapper ${hideScenesForBokeh ? 'scenes-wrapper--dimmed' : ''}`}>
          {order.scenes.map((scene, idx) => (
            <FeltSceneDiorama
              key={scene.id}
              scene={scene}
              theme={order.theme}
              active={idx === activeSceneIndex}
              rackFocus={idx === 0 && rackFocus}
              parallaxX={parallax.x}
              parallaxY={parallax.y}
            />
          ))}
        </div>

        {/* Continuous GPU-light Canvas snow + warm golden Bokeh + twinkling stardust */}
        <AtmosphereCanvas
          theme={order.theme}
          bokehBoost={bokehBreath}
          parallaxX={parallax.x}
          parallaxY={parallax.y}
        />

        {/* Opening Camcorder Viewfinder HUD (0.35s–2.85s) */}
        <CamcorderHud visible={showCamcorderHud} dateStamp={order.dateStamp} />

        {/* Safe-zone framed content overlay (top >= 12%, bottom >= 22% for Shorts/XHS/WeChat) */}
        <div className="safe-zone-layer">
          <CandyTitle
            topText={order.titleTop}
            bottomText={order.titleBottom}
            visible={showTitle}
          />

          <div className="stage-middle-slot">
            {order.photo?.url && (
              <PolaroidCard photo={order.photo} visible={showNote && !bokehBreath} />
            )}
          </div>

          <FloatingBlessing
            blessing={order.blessing}
            to={order.to}
            from={order.from}
            note={order.note}
            showBlessing={showBlessing}
            showNote={showNote}
          />
        </div>

        {/* Minimal floating audio + scene dots + replay bar (hidden in autoplay recording mode) */}
        {isOpened && !flags.autoplayMode && (
          <div className="floating-controls">
            <button
              type="button"
              className={`ctrl-pill ${isPlayingAudio ? 'ctrl-pill--active' : ''}`}
              onClick={handleToggleAudio}
              aria-label={isPlayingAudio ? '暂停音乐' : '播放音乐'}
            >
              <span className="music-bars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>{isPlayingAudio ? '音乐盒' : '已静音'}</span>
            </button>

            <div className="scene-dots" role="tablist" aria-label="切换贺卡场景">
              {order.scenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSceneIndex}
                  className={`scene-dot ${idx === activeSceneIndex ? 'scene-dot--active' : ''}`}
                  onClick={() => handleSelectScene(idx)}
                  title={scene.label || `场景 ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="ctrl-pill"
              onClick={() => runChoreography(false)}
              aria-label="重播开箱动效"
            >
              ↻ 重播
            </button>
          </div>
        )}

        {/* Interactive opening ritual (unlocks audio cleanly on tap) */}
        {phase === 'idle' && (
          <OpeningRitual
            to={order.to}
            from={order.from}
            dateStamp={order.dateStamp}
            onOpen={() => runChoreography(true)}
          />
        )}

        {/* Optional 9:16 social platform safe-zone guide lines (?studio=1) */}
        {showSafeZone && (
          <div className="safe-zone-guide" aria-hidden="true">
            <div className="safe-zone-top">顶部平台 UI 避让区 (12%)</div>
            <div className="safe-zone-bottom">底部字幕 / 交互避让区 (22%)</div>
          </div>
        )}
      </div>

      {/* Creator-only customization drawer */}
      {flags.studioMode && (
        <StudioDrawer
          order={order}
          showSafeZone={showSafeZone}
          onChangeOrder={setOrder}
          onToggleSafeZone={() => setShowSafeZone((v) => !v)}
          onReplay={() => runChoreography(false)}
        />
      )}
    </main>
  );
}

export default App;
