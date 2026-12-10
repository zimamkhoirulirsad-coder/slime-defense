import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, Play, RotateCcw, Volume2, VolumeX, X } from './PixelIcons';
import lobbyMobileBgUrl from '../assets/images/lobby_pixel_bg_mobile_1795535416836.jpg';
import {
  PROMO_MOBILE_H,
  PROMO_MOBILE_W,
  PROMO_TOTAL_DURATION_SEC,
  advancePromoDirectorTo,
  createPromoDirectorState,
  stepPromoDirector,
  type PromoBurstEvent,
  type PromoDirectorState,
  type PromoPointerTarget,
  type PromoSoundCue,
} from '../game/promoDirector';
import {
  PROMO_STAGE_H,
  PROMO_STAGE_W,
  loadPromoAssets,
  renderPromoFrame,
  type PromoAssets,
  type PromoParticle,
} from '../game/promoHtml5Renderer';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import { BattleScreen } from './BattleScreen';
import { LobbyScreen } from './LobbyScreen';
import { ExchangeScreen } from './ShopExchangeMarket';
import { OrichalcumIcon, SlimeSprite } from './SlimeSprite';

interface PromoAdScreenProps {
  onExitToGame: () => void;
  onSwitchToAd2?: () => void;
}

const getInitialForcedTime = (): number | null => {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('t');
  if (raw === null) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? Math.max(0, Math.min(PROMO_TOTAL_DURATION_SEC, num)) : 0;
};

const BASE_DEMO_NOW_MS = Date.UTC(2026, 10, 25, 12, 0, 0);

function playDirectorSoundCue(cue: PromoSoundCue) {
  switch (cue) {
    case 'beat':
      soundFx.playPromoBeat(Math.floor(performance.now() / 420));
      break;
    case 'bass':
      soundFx.playPromoBass();
      break;
    case 'lobby_start':
      soundFx.playSummon();
      break;
    case 'summon':
      soundFx.playSummon();
      break;
    case 'stack':
      soundFx.playStack();
      break;
    case 'evolve_2':
      soundFx.playMegaEvolve(2);
      break;
    case 'evolve_3':
      soundFx.playMegaEvolve(3);
      break;
    case 'evolve_4':
      soundFx.playMegaEvolve(4);
      break;
    case 'evolve_5':
      soundFx.playMegaEvolve(5);
      break;
    case 'upgrade':
      soundFx.playUpgrade();
      break;
    case 'mine_unlock':
      soundFx.playUnlock();
      break;
    case 'mine_assign':
      soundFx.playMineAssign();
      break;
    case 'speed_x2':
      soundFx.playSpeedToggle(2);
      break;
    case 'boss_spawn':
      soundFx.playBossSpawn();
      break;
    case 'boss_defeated':
      soundFx.playBossDefeated();
      break;
    case 'shoot_Fire':
      soundFx.playShoot('Fire');
      break;
    case 'shoot_Ice':
      soundFx.playShoot('Ice');
      break;
    case 'shoot_Lightning':
      soundFx.playShoot('Lightning');
      break;
    case 'effect_chain_lightning':
      soundFx.playElementEffect('chain_lightning');
      break;
    case 'effect_freeze':
      soundFx.playElementEffect('freeze');
      break;
    case 'effect_burn':
      soundFx.playElementEffect('burn');
      break;
    case 'effect_poison':
      soundFx.playElementEffect('poison');
      break;
    case 'hit':
      soundFx.playHit();
      break;
    case 'coin':
      soundFx.playCoin();
      break;
    case 'win':
      soundFx.playWin();
      break;
    case 'ori_cascade':
    case 'vault_credit':
      soundFx.playCrystalCascade();
      break;
    case 'vault_unlock':
      soundFx.playUnlock();
      break;
    case 'cash_out':
      soundFx.playCashOut();
      break;
    case 'end_fanfare':
      soundFx.playEndFanfare();
      break;
  }
}

function spawnParticlesFromBursts(
  bursts: PromoBurstEvent[],
  w: number,
  h: number,
  out: PromoParticle[],
) {
  for (const b of bursts) {
    const cx = b.nx * w;
    const cy = b.ny * h;
    for (let i = 0; i < b.count; i++) {
      const ang = (Math.PI * 2 * i) / b.count + Math.random() * 0.45;
      const spd = b.kind === 'ori' ? 75 + Math.random() * 145 : 50 + Math.random() * 155;
      out.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (b.kind === 'dollar' ? 95 : 28),
        ttl: b.kind === 'ori' ? 1.15 : 0.85,
        maxTtl: b.kind === 'ori' ? 1.15 : 0.85,
        color: b.color,
        size: b.kind === 'spark' ? 4 + Math.random() * 3.5 : 9 + Math.random() * 3.5,
        kind: b.kind,
        targetTopLeft: b.targetTopLeft,
      });
    }
  }
}

function stepAndDrawOverlayParticles(
  ctx: CanvasRenderingContext2D,
  particles: PromoParticle[],
  dt: number,
  w: number,
  h: number,
): PromoParticle[] {
  ctx.clearRect(0, 0, w, h);
  const alive: PromoParticle[] = [];
  for (const p of particles) {
    const nextTtl = p.ttl - dt;
    if (nextTtl <= 0) continue;
    p.ttl = nextTtl;
    if (p.targetTopLeft) {
      const tx = w * 0.52;
      const ty = h * 0.08;
      p.vx += (tx - p.x) * 7.2 * dt;
      p.vy += (ty - p.y) * 7.2 * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    } else {
      p.vy += 200 * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    alive.push(p);

    const alpha = Math.max(0, Math.min(1, p.ttl / p.maxTtl));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ori') {
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (p.kind === 'dollar') {
      ctx.font = `900 ${Math.round(p.size * 1.45)}px 'Pixelify Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.strokeText('$', p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText('$', p.x, p.y);
    } else if (p.kind === 'gold') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return alive;
}

function easeInOutQuad(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function getSelectorForPointerTarget(target: PromoPointerTarget): {
  selector?: string;
  fromSelector?: string;
  toSelector?: string;
  progress?: number;
} | null {
  switch (target.kind) {
    case 'none':
      return null;
    case 'lobby-start':
      return { selector: '[data-start="true"]' };
    case 'battle-summon':
      return { selector: '[data-promo-target="battle-summon"]' };
    case 'battle-speed':
      return { selector: '[data-promo-target="battle-speed"]' };
    case 'battle-tab':
      return { selector: `[data-promo-target="battle-tab-${target.tab}"]` };
    case 'battle-upgrade':
      return { selector: `[data-promo-target="battle-upgrade-${target.upgrade}"]` };
    case 'battle-mine-slot':
      return { selector: `[data-mine-slot="${target.slotIndex}"]` };
    case 'battle-tile':
      return { selector: `[data-grid-row="${target.row}"][data-grid-col="${target.col}"]` };
    case 'battle-drag':
      return {
        fromSelector: `[data-grid-row="${target.fromRow}"][data-grid-col="${target.fromCol}"]`,
        toSelector: `[data-grid-row="${target.toRow}"][data-grid-col="${target.toCol}"]`,
        progress: target.progress,
      };
    case 'exchange-pass':
      return { selector: '[data-promo-target="exchange-pass"]' };
    case 'exchange-submit':
      return { selector: '[data-promo-target="exchange-submit"]' };
  }
}

export const PromoAdScreen: React.FC<PromoAdScreenProps> = ({
  onExitToGame,
  onSwitchToAd2,
}) => {
  const initialForcedT = useRef<number | null>(getInitialForcedTime()).current;
  const [director, setDirector] = useState<PromoDirectorState>(() =>
    initialForcedT !== null ? advancePromoDirectorTo(initialForcedT) : createPromoDirectorState(),
  );
  const [isPlaying, setIsPlaying] = useState(initialForcedT === null);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [stageScale, setStageScale] = useState(1);
  const [pointerCoords, setPointerCoords] = useState<{ x: number; y: number; visible: boolean }>({
    x: PROMO_MOBILE_W / 2,
    y: PROMO_MOBILE_H / 2,
    visible: false,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mobileSurfaceRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<PromoAssets | null>(null);
  const directorRef = useRef<PromoDirectorState>(director);
  const overlayParticlesRef = useRef<PromoParticle[]>([]);
  const exportParticlesRef = useRef<PromoParticle[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const isRecordingRef = useRef(false);

  useEffect(() => {
    soundFx.enabled = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    return () => {
      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
    };
  }, [exportedVideoUrl]);

  // Measure outer 9:16 frame so inner 432x768 mobile layout scales cleanly on any viewport
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setStageScale(rect.width / PROMO_MOBILE_W);
      }
    };
    updateScale();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load spritesheet/bg assets for the HTML5 .webm exporter canvas
  useEffect(() => {
    const assets = loadPromoAssets(() => {
      if (isRecordingRef.current && exportCanvasRef.current && assetsRef.current) {
        const ctx = exportCanvasRef.current.getContext('2d');
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          renderPromoFrame(
            ctx,
            PROMO_STAGE_W,
            PROMO_STAGE_H,
            directorRef.current.t,
            exportParticlesRef.current,
            assetsRef.current,
            directorRef.current,
          );
        }
      }
    });
    assetsRef.current = assets;
  }, []);

  // Measure DOM target coordinates inside 432x768 container for pointer hand & drag ghost
  useLayoutEffect(() => {
    const spec = getSelectorForPointerTarget(director.pointerTarget);
    const root = mobileSurfaceRef.current;
    if (!spec || !root) {
      setPointerCoords((p) => (p.visible ? { ...p, visible: false } : p));
      return;
    }

    const rootRect = root.getBoundingClientRect();
    const scale = rootRect.width / PROMO_MOBILE_W || 1;
    const centerOf = (sel: string) => {
      const node = root.querySelector(sel);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return {
        x: (r.left - rootRect.left + r.width / 2) / scale,
        y: (r.top - rootRect.top + r.height / 2) / scale,
      };
    };

    if (spec.fromSelector && spec.toSelector) {
      const fromPt = centerOf(spec.fromSelector);
      const toPt = centerOf(spec.toSelector);
      if (fromPt && toPt) {
        const k = easeInOutQuad(spec.progress ?? 0);
        setPointerCoords({
          x: fromPt.x + (toPt.x - fromPt.x) * k,
          y: fromPt.y + (toPt.y - fromPt.y) * k,
          visible: true,
        });
        return;
      }
    } else if (spec.selector) {
      const pt = centerOf(spec.selector);
      if (pt) {
        setPointerCoords({ x: pt.x, y: pt.y, visible: true });
        return;
      }
    }

    setPointerCoords((p) => (p.visible ? { ...p, visible: false } : p));
  }, [director.t, director.act, director.mobileTab, director.pointerTarget, stageScale]);

  const restartAd = () => {
    const fresh = createPromoDirectorState();
    directorRef.current = fresh;
    overlayParticlesRef.current = [];
    exportParticlesRef.current = [];
    setDirector(fresh);
    setIsPlaying(true);
    setRunKey((k) => k + 1);
    soundFx.playPop();
  };

  const handleStageTap = () => {
    if (sfxEnabled) {
      soundFx.playClick();
    }
  };

  const handleExportHtml5Video = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = exportCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream || isRecording) {
      soundFx.playError();
      return;
    }

    if (exportedVideoUrl) {
      URL.revokeObjectURL(exportedVideoUrl);
      setExportedVideoUrl(null);
    }

    // Pre-draw initial frame onto export canvas before starting recorder
    if (assetsRef.current) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        renderPromoFrame(
          ctx,
          PROMO_STAGE_W,
          PROMO_STAGE_H,
          0,
          exportParticlesRef.current,
          assetsRef.current,
          createPromoDirectorState(),
        );
      }
    }

    const videoStream = canvas.captureStream(30);
    const audioStream = soundFx.getCaptureStream();
    const audioTracks = audioStream ? audioStream.getAudioTracks() : [];
    const mimeTypes =
      audioTracks.length > 0
        ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
    const combinedStream = new MediaStream([...videoStream.getVideoTracks(), ...audioTracks]);

    const chunks: Blob[] = [];
    const recorder = mimeType
      ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 4_500_000 })
      : new MediaRecorder(combinedStream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      isRecordingRef.current = false;
      setIsRecording(false);
      setRecordSec(0);
      recorderRef.current = null;
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      setExportedVideoUrl(url);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'slime_defense_9x16_html5.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    isRecordingRef.current = true;
    setIsRecording(true);
    setRecordSec(0);
    restartAd();
    recorder.start(250);
  };

  // Fixed-timestep playback loop syncing real PromoDirectorState, Audio SFX, Overlay Particles, & Recording Export
  useEffect(() => {
    if (!isPlaying) {
      const ov = overlayCanvasRef.current;
      if (ov) {
        const ctx = ov.getContext('2d');
        if (ctx) {
          overlayParticlesRef.current = stepAndDrawOverlayParticles(
            ctx,
            overlayParticlesRef.current,
            0,
            PROMO_MOBILE_W,
            PROMO_MOBILE_H,
          );
        }
      }
      return;
    }

    let rafId = 0;
    let yieldTimeoutId = 0;
    let cancelled = false;
    const startWallNow = performance.now() - directorRef.current.t * 1000;
    let lastNow = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;
      const frameStart = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      let targetT = Math.min(PROMO_TOTAL_DURATION_SEC, (now - startWallNow) / 1000);
      let cur = directorRef.current;

      const fixedStep = 1 / 30;
      let steps = 0;
      while (cur.t + 0.0005 < targetT && steps < 8) {
        const stepDt = Math.min(fixedStep, targetT - cur.t);
        cur = stepPromoDirector(cur, stepDt, { emitCues: true });
        for (const cue of cur.soundQueue) {
          playDirectorSoundCue(cue);
        }
        if (cur.burstQueue.length > 0) {
          spawnParticlesFromBursts(
            cur.burstQueue,
            PROMO_MOBILE_W,
            PROMO_MOBILE_H,
            overlayParticlesRef.current,
          );
          if (isRecordingRef.current) {
            spawnParticlesFromBursts(
              cur.burstQueue,
              PROMO_STAGE_W,
              PROMO_STAGE_H,
              exportParticlesRef.current,
            );
          }
        }
        steps += 1;
      }

      directorRef.current = cur;
      setDirector(cur);

      // Update overlay burst particles canvas
      const ov = overlayCanvasRef.current;
      if (ov) {
        const octx = ov.getContext('2d');
        if (octx) {
          overlayParticlesRef.current = stepAndDrawOverlayParticles(
            octx,
            overlayParticlesRef.current,
            dt,
            PROMO_MOBILE_W,
            PROMO_MOBILE_H,
          );
        }
      }

      // Update offscreen HTML5 export canvas only while recording
      if (isRecordingRef.current && exportCanvasRef.current && assetsRef.current) {
        const ectx = exportCanvasRef.current.getContext('2d');
        if (ectx) {
          for (const p of exportParticlesRef.current) {
            p.ttl -= dt;
            if (p.targetTopLeft) {
              const tx = 273;
              const ty = 120;
              p.vx += (tx - p.x) * 7.2 * dt;
              p.vy += (ty - p.y) * 7.2 * dt;
              p.vx *= 0.93;
              p.vy *= 0.93;
            } else {
              p.vy += 220 * dt;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
          exportParticlesRef.current = exportParticlesRef.current.filter((p) => p.ttl > 0);
          ectx.setTransform(1, 0, 0, 1, 0, 0);
          renderPromoFrame(
            ectx,
            PROMO_STAGE_W,
            PROMO_STAGE_H,
            cur.t,
            exportParticlesRef.current,
            assetsRef.current,
            cur,
          );
        }

        const secInt = Math.min(Math.ceil(PROMO_TOTAL_DURATION_SEC), Math.floor(cur.t));
        setRecordSec((prev) => (prev === secInt ? prev : secInt));
      }

      if (cur.t >= PROMO_TOTAL_DURATION_SEC - 0.001) {
        setIsPlaying(false);
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          const rec = recorderRef.current;
          setTimeout(() => {
            if (rec.state === 'recording') rec.stop();
          }, 250);
        }
        return;
      }

      const drawMs = performance.now() - frameStart;
      if (drawMs > 12) {
        yieldTimeoutId = window.setTimeout(() => {
          if (!cancelled) rafId = requestAnimationFrame(tick);
        }, Math.min(48, Math.ceil(drawMs)));
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(yieldTimeoutId);
    };
  }, [isPlaying, runKey]);

  const promoStageNowMs = BASE_DEMO_NOW_MS + (director.t >= 22.8 ? 86_400_000 : 0);
  const dragHoverTile =
    director.pointerTarget.kind === 'battle-drag'
      ? { row: director.pointerTarget.toRow, col: director.pointerTarget.toCol }
      : null;

  const isBattleSummonPress =
    director.pointerTarget.kind === 'battle-summon' && director.pressing;
  const isBattleSpeedPress =
    director.pointerTarget.kind === 'battle-speed' && director.pressing;
  const battleUpgradePress =
    director.pointerTarget.kind === 'battle-upgrade' && director.pressing
      ? director.pointerTarget.upgrade
      : null;
  const battleMineSlotPress =
    director.pointerTarget.kind === 'battle-mine-slot' && director.pressing
      ? director.pointerTarget.slotIndex
      : null;
  const isExchangePassPress =
    director.pointerTarget.kind === 'exchange-pass' && director.pressing;
  const isExchangeSubmitPress =
    director.pointerTarget.kind === 'exchange-submit' && director.pressing;

  const draggedSlimeMeta = director.dragVisual
    ? SLIME_MAP[director.dragVisual.slimeId]
    : undefined;

  return (
    <div
      className="min-h-dvh w-full bg-[#070312] text-white flex items-center justify-center overflow-hidden select-none"
      onClick={handleStageTap}
    >
      {/* Offscreen 540x960 HTML5 Canvas dedicated for .webm video capture */}
      <canvas
        ref={exportCanvasRef}
        data-testid="promo-html5-canvas"
        width={PROMO_STAGE_W}
        height={PROMO_STAGE_H}
        className="fixed -left-[9999px] top-0 pointer-events-none"
      />

      <div
        ref={stageRef}
        data-testid="promo-ad-stage"
        data-t={director.t.toFixed(2)}
        data-act={director.act}
        className="relative overflow-hidden border border-indigo-400/25 shadow-[0_0_80px_rgba(139,92,246,0.35)] bg-slate-950"
        style={{
          width: 'min(100vw, calc(100dvh * 9 / 16))',
          height: 'min(100dvh, calc(100vw * 16 / 9))',
        }}
      >
        {/* Scaled 432x768 real mobile game viewport */}
        <div
          ref={mobileSurfaceRef}
          className="origin-top-left relative overflow-hidden"
          style={{
            width: `${PROMO_MOBILE_W}px`,
            height: `${PROMO_MOBILE_H}px`,
            transform: `scale(${stageScale})`,
          }}
        >
          {director.act === 'lobby' && (
            <div className="w-full h-full pointer-events-none">
              <LobbyScreen
                profile={director.profile}
                nowMs={promoStageNowMs}
                onStartBattle={() => {}}
                onNavigate={() => {}}
                onOpenModal={() => {}}
                compactMobileLayout
                promoPressingStart={
                  director.pointerTarget.kind === 'lobby-start' && director.pressing
                }
              />
            </div>
          )}

          {director.act === 'battle' && (
            <div className="w-full h-full pointer-events-none">
              <BattleScreen
                profile={director.profile}
                onFinishBattle={() => {}}
                onRestartBattle={() => true}
                onExitToLobby={() => {}}
                onStateAttrChange={() => {}}
                demo={{
                  battle: director.battle,
                  mobileTab: director.mobileTab,
                  dragHoverTile,
                  dragSourceId: director.dragVisual?.sourceId ?? null,
                  promoSummonPress: isBattleSummonPress,
                  promoSpeedPress: isBattleSpeedPress,
                  promoUpgradePress: battleUpgradePress,
                  promoMineSlotPress: battleMineSlotPress,
                  compactMobileLayout: true,
                }}
              />
            </div>
          )}

          {director.act === 'exchange' && (
            <div className="w-full h-full pointer-events-none">
              <ExchangeScreen
                profile={director.profile}
                onUpdateProfile={() => {}}
                onBack={() => {}}
                compactMobileLayout
                nowMs={promoStageNowMs}
                promoPassPress={isExchangePassPress}
                promoExchangePress={isExchangeSubmitPress}
              />
            </div>
          )}

          {director.act === 'endcard' && (
            <div className="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-9 px-6 bg-slate-950">
              <img
                src={lobbyMobileBgUrl}
                alt="Slime Defense Pixel Fortress"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-purple-950/35 to-slate-950/92" />

              {/* Authentic Logo */}
              <div className="relative z-10 flex flex-col items-center pt-4">
                <img
                  src="/assets/logo.png"
                  alt="Slime Defense"
                  className="w-60 max-w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
                />
              </div>

              {/* Real 5★ Guardian Trio Showcase */}
              <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="flex items-end justify-center gap-2">
                  <div className="animate-bounce" style={{ animationDelay: '0ms' }}>
                    <SlimeSprite
                      slime={SLIME_MAP.ember_pup}
                      starLevel={5}
                      size={94}
                      glow
                      animate
                    />
                  </div>
                  <div className="-mt-4 animate-bounce" style={{ animationDelay: '120ms' }}>
                    <SlimeSprite
                      slime={SLIME_MAP.sunny_hero}
                      starLevel={5}
                      size={114}
                      glow
                      animate
                    />
                  </div>
                  <div className="animate-bounce" style={{ animationDelay: '240ms' }}>
                    <SlimeSprite
                      slime={SLIME_MAP.frost_blossom}
                      starLevel={5}
                      size={94}
                      glow
                      animate
                    />
                  </div>
                </div>

                <div className="px-5 py-2.5 rounded-2xl bg-slate-950/90 border-2 border-emerald-400/75 shadow-2xl flex items-center gap-3">
                  <OrichalcumIcon className="w-7 h-7" />
                  <span className="font-sans text-3xl font-black text-emerald-300 tabular-nums tracking-tight">
                    ${director.profile.usdBalance.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Direct Play CTA */}
              <div className="relative z-10 w-full max-w-[260px] pb-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFx.playPop();
                    onExitToGame();
                  }}
                  aria-label="Start"
                  className="w-full btn-gloss-yellow py-3.5 px-6 rounded-3xl border-4 border-amber-900/75 shadow-[0_12px_28px_rgba(245,158,11,0.45)] flex items-center justify-center gap-2.5 text-xl font-display font-bold text-amber-950 tracking-wider cursor-pointer active:translate-y-0.5 hover:scale-[1.03] transition-transform"
                >
                  <Play className="w-5 h-5 fill-amber-950" />
                  <span>INFINITE</span>
                </button>
              </div>
            </div>
          )}

          {/* Dragged Real Slime Ghost + Merge Halo */}
          {director.dragVisual && draggedSlimeMeta && pointerCoords.visible && (
            <div
              className="pointer-events-none absolute z-30"
              style={{
                left: `${pointerCoords.x}px`,
                top: `${pointerCoords.y}px`,
                transform: 'translate(-50%, -62%)',
              }}
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute w-16 h-16 rounded-full bg-amber-300/25 border-2 border-amber-300/80 animate-pulse" />
                <SlimeSprite
                  slime={draggedSlimeMeta}
                  starLevel={director.dragVisual.starLevel}
                  stackCount={director.dragVisual.stackCount}
                  size={60}
                  glow
                  className="drop-shadow-[0_12px_16px_rgba(0,0,0,0.65)]"
                />
              </div>
            </div>
          )}

          {/* Live Overlay Sparkle / Ori / USD Particles */}
          <canvas
            ref={overlayCanvasRef}
            width={PROMO_MOBILE_W}
            height={PROMO_MOBILE_H}
            className="pointer-events-none absolute inset-0 z-30"
          />

          {/* Crisp Animated Pointer Hand + Tap Ripple */}
          {pointerCoords.visible && (
            <div
              className="pointer-events-none absolute z-40 transition-transform duration-75"
              style={{
                left: `${pointerCoords.x}px`,
                top: `${pointerCoords.y}px`,
                transform: `translate(-24%, -14%) scale(${director.pressing ? 0.84 : 1})`,
              }}
            >
              {director.pressing && (
                <div className="absolute -left-2 -top-2 w-10 h-10 rounded-full border-2 border-amber-300/90 bg-amber-300/20 animate-ping" />
              )}
              <svg
                width="38"
                height="44"
                viewBox="0 0 38 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)]"
              >
                <path
                  d="M12.5 4.5C12.5 2.57 14.07 1 16 1C17.93 1 19.5 2.57 19.5 4.5V16.5L22.1 15.2C23.56 14.47 25.33 14.95 26.25 16.3C26.9 15.86 27.71 15.69 28.51 15.87C29.8 16.16 30.76 17.24 30.89 18.55C31.78 18.43 32.7 18.75 33.36 19.44C34.18 20.31 34.48 21.56 34.16 22.71L31.95 31.83C30.85 36.36 26.8 39.5 22.14 39.5H17.3C13.71 39.5 10.35 37.65 8.43 34.61L2.63 25.4C1.59 23.75 2.13 21.57 3.82 20.59C5.38 19.69 7.38 20.11 8.46 21.56L12.5 26.98V4.5Z"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Recording numeric timer pill (top-left, zero words) */}
        {isRecording && (
          <div className="absolute top-2.5 left-2.5 z-40 px-2.5 py-1 rounded-full bg-rose-600/90 border border-white/30 flex items-center gap-1.5 text-xs font-black tabular-nums">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>
              {recordSec}/{Math.round(PROMO_TOTAL_DURATION_SEC)}
            </span>
          </div>
        )}

        {/* Icon-only Corner HTML5 Controls (AD Switch, Export .webm, Mute, Replay, Exit) */}
        <div className="absolute top-1.5 right-1.5 z-40 flex items-center gap-1 opacity-85 hover:opacity-100 transition-opacity">
          {!isRecording && onSwitchToAd2 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundFx.playTab();
                onSwitchToAd2();
              }}
              aria-label="Switch to Feature Showcase Ad"
              className="h-6.5 px-2 rounded-full bg-indigo-600/85 hover:bg-indigo-500 border border-white/25 text-[10px] font-black text-white cursor-pointer"
            >
              AD 2 →
            </button>
          )}
          <button
            type="button"
            onClick={handleExportHtml5Video}
            disabled={isRecording}
            aria-label="Export HTML5 Video"
            className={`w-6.5 h-6.5 rounded-full border border-white/25 flex items-center justify-center text-white cursor-pointer ${
              isRecording ? 'bg-rose-600 animate-pulse' : 'bg-black/65 hover:bg-black/85'
            }`}
          >
            <Download className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSfxEnabled((v) => !v);
            }}
            aria-label={sfxEnabled ? 'Mute' : 'Unmute'}
            className="w-6.5 h-6.5 rounded-full bg-black/65 hover:bg-black/85 border border-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            {sfxEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              restartAd();
            }}
            aria-label="Replay"
            className="w-6.5 h-6.5 rounded-full bg-black/65 hover:bg-black/85 border border-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExitToGame();
            }}
            aria-label="Close"
            className="w-6.5 h-6.5 rounded-full bg-black/65 hover:bg-black/85 border border-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Recorded .webm Direct Download / Video Preview Bar */}
        {exportedVideoUrl && !isRecording && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-3 bottom-3 z-50 rounded-xl bg-slate-950/95 border border-emerald-400/60 p-2.5 flex items-center gap-2.5 shadow-2xl"
          >
            <video
              src={exportedVideoUrl}
              controls
              playsInline
              className="w-12 h-20 rounded bg-black object-cover shrink-0"
            />
            <a
              href={exportedVideoUrl}
              download="slime_defense_9x16_html5.webm"
              className="flex-1 btn-gloss-emerald py-2.5 px-3 rounded-lg text-xs font-black text-white flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>.WEBM</span>
            </a>
            <button
              type="button"
              onClick={() => setExportedVideoUrl(null)}
              aria-label="Dismiss"
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
