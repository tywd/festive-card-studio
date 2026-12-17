import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BGM_TRACK_LIST, BGM_TRACKS, FestiveAudioEngine } from './audio/festiveSynth';
import { AtmosphereCanvas } from './components/AtmosphereCanvas';
import { CamcorderHud } from './components/CamcorderHud';
import { CandyTitle } from './components/CandyTitle';
import { FeltSceneDiorama } from './components/FeltSceneDiorama';
import { FloatingBlessing } from './components/FloatingBlessing';
import { OpeningRitual } from './components/OpeningRitual';
import { PolaroidCard } from './components/PolaroidCard';
import { StudioDrawer } from './components/StudioDrawer';
import { TemplateSwitcherBar } from './components/TemplateSwitcherBar';
import { DEFAULT_ORDER, TEMPLATE_CATALOG, THEME_PALETTES } from './config/defaultOrder';
import { parseRuntimeFlags, resolveOrderFromUrl } from './config/urlConfig';
import AuroraLakeChristmasTemplate from './templates/AuroraLakeChristmasTemplate';
import FireworksCinemaTemplate from './templates/FireworksCinemaTemplate';
import HoloCollectibleTemplate from './templates/HoloCollectibleTemplate';
import type { BgmTrackId, CardOrderConfig, TemplateId } from './types/card';

const StardustTreeTemplate = lazy(() => import('./templates/StardustTreeTemplate'));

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
  const [replayKey, setReplayKey] = useState(0);

  const audioRef = useRef<FestiveAudioEngine | null>(null);
  const timersRef = useRef<number[]>([]);
  const touchStartXRef = useRef<number | null>(null);
  const templateRef = useRef<TemplateId>(order.template);
  templateRef.current = order.template;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  // Load order configuration from ?c=, ?o=, ?tpl=, or ?bgm=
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
    const engine = new FestiveAudioEngine(order.bgmUrl, order.bgmTrack || 'we-wish');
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

  useEffect(() => {
    if (order.bgmTrack) {
      audioRef.current?.setTrack(order.bgmTrack);
    }
  }, [order.bgmTrack]);

  // Choreography timeline (drives both felt-diorama scenes and 3D/interactive templates)
  const runChoreography = useCallback(
    (startAudio: boolean) => {
      clearTimers();
      setReplayKey((k) => k + 1);

      if (startAudio && audioRef.current) {
        void audioRef.current.start().then(setIsPlayingAudio);
      }

      setPhase('lead-in');
      setActiveSceneIndex(0);
      setBokehBreath(true);
      setRackFocus(true);
      setShowTitle(false);
      setShowBlessing(false);
      setShowNote(false);

      // Aurora Lake Christmas runs its own self-contained 60fps Canvas timeline; skip felt-diorama timers to avoid mid-animation React re-renders
      if (templateRef.current === 'aurora-lake-christmas') {
        return;
      }

      schedule(() => {
        setPhase('scene-1');
        setBokehBreath(false);
      }, 350);

      schedule(() => {
        setRackFocus(false);
      }, 450);

      schedule(() => {
        setShowTitle(true);
      }, 1150);

      schedule(() => {
        setPhase('scene-2');
        setActiveSceneIndex(1);
        setShowBlessing(true);
      }, 2850);

      schedule(() => {
        setShowNote(true);
      }, 4400);

      schedule(() => {
        setPhase('bokeh-breath');
        setBokehBreath(true);
      }, 5800);

      schedule(() => {
        setPhase('scene-3');
        setActiveSceneIndex(2);
        setBokehBreath(false);
      }, 6550);
    },
    [clearTimers, schedule]
  );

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

  const handleCycleTrack = async () => {
    const currentId: BgmTrackId = order.bgmTrack || 'we-wish';
    const idx = BGM_TRACK_LIST.findIndex((t) => t.id === currentId);
    const nextTrack = BGM_TRACK_LIST[(idx + 1) % BGM_TRACK_LIST.length];
    setOrder((prev) => ({ ...prev, bgmTrack: nextTrack.id }));
    audioRef.current?.setTrack(nextTrack.id);
    if (!isPlayingAudio && audioRef.current) {
      const started = await audioRef.current.start();
      setIsPlayingAudio(started);
    }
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

  const handleSelectTemplate = (nextTemplate: TemplateId) => {
    const nextBgm = TEMPLATE_CATALOG[nextTemplate].defaultBgm;
    setOrder((prev) => ({ ...prev, template: nextTemplate, bgmTrack: nextBgm }));
    audioRef.current?.setTrack(nextBgm);
    if (nextTemplate === 'aurora-lake-christmas') {
      clearTimers();
      setPhase('idle');
      return;
    }
    if (phase !== 'idle') {
      runChoreography(false);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (order.template !== 'felt-diorama') return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (order.template !== 'felt-diorama' || phase === 'idle' || touchStartXRef.current === null) {
      return;
    }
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
  const tplMeta = TEMPLATE_CATALOG[order.template];
  const activeTrack = BGM_TRACKS[order.bgmTrack || tplMeta.defaultBgm] || BGM_TRACKS['we-wish'];
  const isOpened = phase !== 'idle';
  const showCamcorderHud = phase === 'scene-1';
  const hideScenesForBokeh = phase === 'idle' || phase === 'lead-in' || phase === 'bokeh-breath';
  const isCinemaTemplate = order.template === 'aurora-lake-christmas';
  const showTemplateSwitcher = !flags.autoplayMode && (!flags.isCustomDelivery || flags.studioMode);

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
        className={`card-stage ${isCinemaTemplate ? 'card-stage--cinema' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Scrollable 10-Template Switcher Bar (preview & studio mode) */}
        {showTemplateSwitcher && (
          <TemplateSwitcherBar
            activeTemplate={order.template}
            onSelectTemplate={handleSelectTemplate}
          />
        )}

        {/* Render Active Template */}
        {order.template === 'felt-diorama' ? (
          <>
            <div className="stage-dark-floor" />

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

            <AtmosphereCanvas
              theme={order.theme}
              bokehBoost={bokehBreath}
              parallaxX={parallax.x}
              parallaxY={parallax.y}
            />

            <CamcorderHud visible={showCamcorderHud} dateStamp={order.dateStamp} />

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
          </>
        ) : (
          <Suspense
            fallback={
              <div className="tpl-loading-shell">
                <div className="tpl-loading-orb" />
                <span>正在点亮 3D 粒子星海...</span>
              </div>
            }
          >
            {order.template === 'aurora-lake-christmas' && (
              <AuroraLakeChristmasTemplate
                order={order}
                isOpened={isOpened}
                autoplayMode={flags.autoplayMode}
                replayKey={replayKey}
                parallax={parallax}
                onOpen={() => runChoreography(true)}
                onUpdateRecipient={(name) => {
                  setOrder((prev) => ({ ...prev, to: name }));
                  document.title = `${order.titleTop} ${order.titleBottom} · For ${name}`;
                }}
              />
            )}
            {tplMeta.is3DParticle && (
              <StardustTreeTemplate
                order={order}
                isOpened={isOpened}
                autoplayMode={flags.autoplayMode}
                replayKey={replayKey}
                onOrnamentTap={() => audioRef.current?.playOrnamentChime()}
              />
            )}
            {order.template === 'holo-collectible' && (
              <HoloCollectibleTemplate
                order={order}
                isOpened={isOpened}
                autoplayMode={flags.autoplayMode}
                replayKey={replayKey}
                parallax={parallax}
              />
            )}
            {order.template === 'fireworks-cinema' && (
              <FireworksCinemaTemplate
                order={order}
                isOpened={isOpened}
                autoplayMode={flags.autoplayMode}
                replayKey={replayKey}
              />
            )}
          </Suspense>
        )}

        {/* Minimal floating audio + track switcher + scene dots + replay bar */}
        {isOpened && !flags.autoplayMode && (
          <div className="floating-controls">
            <div className="ctrl-audio-group">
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
                <span>{isPlayingAudio ? activeTrack.name : '已静音'}</span>
              </button>

              {!order.bgmUrl && (
                <button
                  type="button"
                  className="ctrl-pill ctrl-pill--icon"
                  onClick={handleCycleTrack}
                  title={`切换圣诞配乐（当前：${activeTrack.name} · ${activeTrack.timbreLabel}）`}
                  aria-label="切换下一首圣诞配乐"
                >
                  🎵 切歌
                </button>
              )}
            </div>

            {order.template === 'felt-diorama' && (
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
            )}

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

        {/* Interactive opening ritual (aurora-lake-christmas uses its own built-in Act 0 lake vortex intro) */}
        {phase === 'idle' && !isCinemaTemplate && (
          <OpeningRitual
            to={order.to}
            from={order.from}
            holiday={order.holiday}
            template={order.template}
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
