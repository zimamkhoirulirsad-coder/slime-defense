import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Download,
  Lock,
  Pickaxe,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import colosseumBgUrl from '../assets/images/arena_colosseum_bg_1795263335438.jpg';
import lobbyMobileBgUrl from '../assets/images/lobby_pixel_bg_mobile_1795535416836.jpg';
import {
  MINE_STATS_BY_STAR,
  STAR_ATK_MULT,
} from '../game/battleEngine';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  EARNER_PASS_PRICE_USD,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  ORI_PER_USD,
  ROULETTE_SLICES,
  SLIME_PRICE_BY_RARITY,
  WITHDRAW_FEE_RATE,
} from '../game/economy';
import {
  FEATURE_CHAPTERS,
  PROMO2_TOTAL_DURATION_SEC,
  advancePromoFeatureTo,
  createPromoFeatureState,
  stepPromoFeature,
  type PromoFeatureBurst,
  type PromoFeatureSoundCue,
  type PromoFeatureState,
} from '../game/promoFeatureDirector';
import { renderPromoFeatureFrame } from '../game/promoFeatureRenderer';
import {
  PROMO_MOBILE_H,
  PROMO_MOBILE_W,
} from '../game/promoDirector';
import {
  PROMO_STAGE_H,
  PROMO_STAGE_W,
  loadPromoAssets,
  type PromoAssets,
  type PromoParticle,
} from '../game/promoHtml5Renderer';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { SlimeStarLevel } from '../game/types';
import { BattleScreen } from './BattleScreen';
import { GemIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';

interface PromoFeatureAdScreenProps {
  onExitToGame: () => void;
  onSwitchToAd1?: () => void;
}

const getInitialForcedTime = (): number | null => {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('t');
  if (raw === null) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? Math.max(0, Math.min(PROMO2_TOTAL_DURATION_SEC, num)) : 0;
};

function playFeatureCue(cue: PromoFeatureSoundCue) {
  switch (cue) {
    case 'beat':
      soundFx.playPromoBeat(Math.floor(performance.now() / 440));
      break;
    case 'whoosh':
      soundFx.playMotionWhoosh();
      break;
    case 'title_slam':
      soundFx.playMotionTitleSlam();
      break;
    case 'card_pop_0':
      soundFx.playMotionCardPop(0);
      break;
    case 'card_pop_1':
      soundFx.playMotionCardPop(1);
      break;
    case 'card_pop_2':
      soundFx.playMotionCardPop(2);
      break;
    case 'card_pop_3':
      soundFx.playMotionCardPop(3);
      break;
    case 'sparkle':
      soundFx.playMotionSparkle();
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
    case 'summon':
      soundFx.playSummon();
      break;
    case 'upgrade':
      soundFx.playUpgrade();
      break;
    case 'boss_spawn':
      soundFx.playBossSpawn();
      break;
    case 'boss_defeated':
      soundFx.playBossDefeated();
      break;
    case 'mine_unlock':
      soundFx.playUnlock();
      break;
    case 'mine_assign':
      soundFx.playMineAssign();
      break;
    case 'coin':
      soundFx.playCoin();
      break;
    case 'roulette_tick':
      soundFx.playClick();
      break;
    case 'win':
      soundFx.playWin();
      break;
    case 'ori_cascade':
      soundFx.playCrystalCascade();
      break;
    case 'unlock':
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

function spawnBursts(
  bursts: PromoFeatureBurst[],
  w: number,
  h: number,
  out: PromoParticle[],
) {
  for (const b of bursts) {
    const cx = b.nx * w;
    const cy = b.ny * h;
    for (let i = 0; i < b.count; i++) {
      const ang = (Math.PI * 2 * i) / b.count + Math.random() * 0.45;
      const spd = 65 + Math.random() * 155;
      out.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (b.kind === 'dollar' ? 90 : 25),
        ttl: b.kind === 'ori' ? 1.1 : 0.85,
        maxTtl: b.kind === 'ori' ? 1.1 : 0.85,
        color: b.color,
        size: b.kind === 'spark' ? 4 + Math.random() * 3.5 : 9 + Math.random() * 3.5,
        kind: b.kind,
      });
    }
  }
}

function stepOverlayParticles(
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
    p.vy += 195 * dt;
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
      ctx.font = `900 ${Math.round(p.size * 1.45)}px Nunito, sans-serif`;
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

export const PromoFeatureAdScreen: React.FC<PromoFeatureAdScreenProps> = ({
  onExitToGame,
  onSwitchToAd1,
}) => {
  const initialForcedT = useRef<number | null>(getInitialForcedTime()).current;
  const [state, setState] = useState<PromoFeatureState>(() =>
    initialForcedT !== null ? advancePromoFeatureTo(initialForcedT) : createPromoFeatureState(),
  );
  const [isPlaying, setIsPlaying] = useState(initialForcedT === null);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [stageScale, setStageScale] = useState(1);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<PromoAssets | null>(null);
  const stateRef = useRef<PromoFeatureState>(state);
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

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setStageScale(rect.width / PROMO_MOBILE_W);
    };
    updateScale();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    assetsRef.current = loadPromoAssets(() => {
      if (isRecordingRef.current && exportCanvasRef.current && assetsRef.current) {
        const ctx = exportCanvasRef.current.getContext('2d');
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          renderPromoFeatureFrame(
            ctx,
            PROMO_STAGE_W,
            PROMO_STAGE_H,
            stateRef.current,
            exportParticlesRef.current,
            assetsRef.current,
          );
        }
      }
    });
  }, []);

  const restartAd = () => {
    const fresh = createPromoFeatureState();
    stateRef.current = fresh;
    overlayParticlesRef.current = [];
    exportParticlesRef.current = [];
    setState(fresh);
    setIsPlaying(true);
    setRunKey((k) => k + 1);
    soundFx.playPop();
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

    if (assetsRef.current) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        renderPromoFeatureFrame(
          ctx,
          PROMO_STAGE_W,
          PROMO_STAGE_H,
          createPromoFeatureState(),
          exportParticlesRef.current,
          assetsRef.current,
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
      a.download = 'slime_defense_features_9x16.webm';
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

  useEffect(() => {
    if (!isPlaying) {
      const ov = overlayCanvasRef.current;
      if (ov) {
        const ctx = ov.getContext('2d');
        if (ctx) {
          overlayParticlesRef.current = stepOverlayParticles(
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
    const startWallNow = performance.now() - stateRef.current.t * 1000;
    let lastNow = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;
      const frameStart = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const targetT = Math.min(PROMO2_TOTAL_DURATION_SEC, (now - startWallNow) / 1000);
      let cur = stateRef.current;
      const fixedStep = 1 / 30;
      let steps = 0;
      while (cur.t + 0.0005 < targetT && steps < 8) {
        const stepDt = Math.min(fixedStep, targetT - cur.t);
        cur = stepPromoFeature(cur, stepDt, { emitCues: true });
        for (const cue of cur.soundQueue) playFeatureCue(cue);
        if (cur.burstQueue.length > 0) {
          spawnBursts(cur.burstQueue, PROMO_MOBILE_W, PROMO_MOBILE_H, overlayParticlesRef.current);
          if (isRecordingRef.current) {
            spawnBursts(cur.burstQueue, PROMO_STAGE_W, PROMO_STAGE_H, exportParticlesRef.current);
          }
        }
        steps += 1;
      }

      stateRef.current = cur;
      setState(cur);

      const ov = overlayCanvasRef.current;
      if (ov) {
        const octx = ov.getContext('2d');
        if (octx) {
          overlayParticlesRef.current = stepOverlayParticles(
            octx,
            overlayParticlesRef.current,
            dt,
            PROMO_MOBILE_W,
            PROMO_MOBILE_H,
          );
        }
      }

      if (isRecordingRef.current && exportCanvasRef.current && assetsRef.current) {
        const ectx = exportCanvasRef.current.getContext('2d');
        if (ectx) {
          for (const p of exportParticlesRef.current) {
            p.ttl -= dt;
            p.vy += 205 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
          exportParticlesRef.current = exportParticlesRef.current.filter((p) => p.ttl > 0);
          ectx.setTransform(1, 0, 0, 1, 0, 0);
          renderPromoFeatureFrame(
            ectx,
            PROMO_STAGE_W,
            PROMO_STAGE_H,
            cur,
            exportParticlesRef.current,
            assetsRef.current,
          );
        }
        const secInt = Math.min(Math.ceil(PROMO2_TOTAL_DURATION_SEC), Math.floor(cur.t));
        setRecordSec((prev) => (prev === secInt ? prev : secInt));
      }

      if (cur.t >= PROMO2_TOTAL_DURATION_SEC - 0.001) {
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

  const { chapter, chapterLocalT } = state;

  const rosterCards = [
    { id: 'cinder_pop', badgeColor: 'border-rose-400/70 bg-rose-950/60', tagColor: 'text-rose-300', star: 2 as SlimeStarLevel },
    { id: 'frost_blossom', badgeColor: 'border-sky-400/70 bg-sky-950/60', tagColor: 'text-sky-300', star: 3 as SlimeStarLevel },
    { id: 'sunny_hero', badgeColor: 'border-amber-400/70 bg-amber-950/60', tagColor: 'text-amber-300', star: 4 as SlimeStarLevel },
    { id: 'sprout_hop', badgeColor: 'border-emerald-400/70 bg-emerald-950/60', tagColor: 'text-emerald-300', star: 2 as SlimeStarLevel },
  ];

  return (
    <div
      className="min-h-dvh w-full bg-[#060312] text-white flex items-center justify-center overflow-hidden select-none"
      onClick={() => {
        if (sfxEnabled) soundFx.playClick();
      }}
    >
      {/* Offscreen 540x960 HTML5 Canvas dedicated for .webm export */}
      <canvas
        ref={exportCanvasRef}
        data-testid="promo-feature-html5-canvas"
        width={PROMO_STAGE_W}
        height={PROMO_STAGE_H}
        className="fixed -left-[9999px] top-0 pointer-events-none"
      />

      <div
        ref={stageRef}
        data-testid="promo-feature-stage"
        data-t={state.t.toFixed(2)}
        data-chapter={chapter.id}
        className="relative overflow-hidden border border-indigo-400/30 shadow-[0_0_90px_rgba(99,102,241,0.35)] bg-[#08041a]"
        style={{
          width: 'min(100vw, calc(100dvh * 9 / 16))',
          height: 'min(100dvh, calc(100vw * 16 / 9))',
        }}
      >
        {/* Scaled 432x768 Motion-Graphics Viewport */}
        <div
          className="origin-top-left relative overflow-hidden"
          style={{
            width: `${PROMO_MOBILE_W}px`,
            height: `${PROMO_MOBILE_H}px`,
            transform: `scale(${stageScale})`,
          }}
        >
          {/* Ambient Kinetic Diagonal Beams & Accent Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className="absolute -inset-x-24 -inset-y-12 opacity-15 motion-beam-scroll"
              style={{
                background: `repeating-linear-gradient(-24deg, transparent 0px, transparent 42px, ${chapter.accentHex} 42px, ${chapter.accentHex} 58px)`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 28%, ${chapter.accentHex}22 0%, transparent 62%)`,
              }}
            />
          </div>

          {/* Top Kinetic Accent Rule */}
          <div
            className="absolute top-0 inset-x-0 h-1 z-20 transition-colors duration-300"
            style={{ backgroundColor: chapter.accentHex }}
          />

          {/* Shared Chapter Header (Chapters 01..07) */}
          {chapter.id !== 'intro' && chapter.id !== 'endcard' && (
            <header
              key={`hdr_${chapter.id}`}
              className="relative z-10 pt-10 px-5 text-center motion-slam-in"
            >
              <div
                className="text-[11px] font-black tracking-[0.22em] uppercase"
                style={{ color: chapter.accentHex }}
              >
                FEATURE {chapter.indexLabel} / 07
              </div>
              <h1 className="font-display text-2xl font-bold text-white text-stroke-dark mt-0.5 leading-tight">
                {chapter.title}
              </h1>
              <p className="text-xs font-extrabold text-slate-300 mt-0.5">
                {chapter.subtitle}
              </p>
            </header>
          )}

          {/* CHAPTER 0: KINETIC INTRO */}
          {chapter.id === 'intro' && (
            <div key="ch_intro" className="relative z-10 h-full flex flex-col items-center justify-between py-12 px-6">
              <img
                src={lobbyMobileBgUrl}
                alt="Slime Defense Pixel Fortress"
                className="absolute inset-0 w-full h-full object-cover opacity-40"
              />
              <div className="relative z-10 pt-4 motion-slam-in">
                <img
                  src="/assets/logo.png"
                  alt="Slime Defense"
                  className="w-64 max-w-full object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.75)]"
                />
              </div>

              <div className="relative z-10 flex items-end justify-center gap-1 motion-pop-spring">
                <SlimeSprite slime={SLIME_MAP.frost_blossom} starLevel={5} size={96} glow animate />
                <div className="-mt-6">
                  <SlimeSprite slime={SLIME_MAP.sunny_hero} starLevel={5} size={118} glow animate />
                </div>
                <SlimeSprite slime={SLIME_MAP.ember_pup} starLevel={5} size={96} glow animate />
              </div>

              <div className="relative z-10 w-full rounded-2xl bg-slate-950/90 border-2 border-amber-400/75 p-4 text-center shadow-2xl motion-slide-right">
                <div className="font-display text-xl font-bold text-amber-300 tracking-wide">
                  7 COMPLETE FEATURES
                </div>
                <div className="text-xs font-extrabold text-slate-200 mt-1">
                  12+ Guardians · 5★ Merge · Mine · Arena · Exchange USD
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 01: 12+ ELEMENTAL GUARDIANS & COMBAT DEPTH */}
          {chapter.id === 'roster' && (
            <div key="ch_roster" className="relative z-10 px-4 pt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {rosterCards.map((item, idx) => {
                  const def = SLIME_MAP[item.id];
                  const visible = chapterLocalT >= idx * 0.35;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border-2 p-2.5 flex flex-col items-center text-center shadow-xl transition-opacity duration-200 ${item.badgeColor} ${
                        visible ? 'opacity-100 motion-pop-spring' : 'opacity-0'
                      }`}
                      style={{ animationDelay: `${idx * 90}ms` }}
                    >
                      <SlimeSprite slime={def} starLevel={item.star} size={74} glow animate />
                      <div className="font-display text-sm font-bold text-white mt-1">
                        {def.name}
                      </div>
                      <div className={`text-[10px] font-black uppercase ${item.tagColor}`}>
                        {def.element} · {def.rarity}
                      </div>
                      <div className="text-[10px] font-bold text-slate-200 mt-0.5 tabular-nums">
                        ATK {def.baseAtk} · CRIT {def.critChance}%
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-900/92 border-2 border-sky-400/60 p-3.5 text-center shadow-2xl motion-slide-left">
                <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  Element Advantage Triangle
                </div>
                <div className="font-display text-base font-bold text-white mt-1">
                  Fire &gt; Nature &gt; Lightning &gt; Ice &gt; Fire
                </div>
                <div className="flex items-center justify-center gap-4 mt-2 text-xs font-black tabular-nums">
                  <span className="text-emerald-300">ADV HIT ×1.2 DMG</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-amber-300">CRIT UP TO 200%</span>
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 02: 3-STACK DRAG & MERGE TO 5★ */}
          {chapter.id === 'merge' && (
            <div key="ch_merge" className="relative z-10 px-4 pt-5 space-y-4">
              <div className="relative rounded-2xl bg-slate-900/92 border-2 border-amber-400/70 p-5 flex flex-col items-center justify-center shadow-2xl overflow-hidden">
                <div
                  key={`ring_${state.mergeShowcaseStar}_${state.mergeShowcaseStack}`}
                  className="absolute w-36 h-36 rounded-full border-4 border-amber-300/80 motion-pulse-ring pointer-events-none"
                />
                <div
                  key={`slime_${state.mergeShowcaseStar}_${state.mergeShowcaseStack}`}
                  className="relative z-10 motion-pop-spring"
                >
                  <SlimeSprite
                    slime={SLIME_MAP.ember_pup}
                    starLevel={state.mergeShowcaseStar}
                    stackCount={state.mergeShowcaseStack}
                    animationMode={state.mergeShowcaseStar >= 4 ? 'ranged' : 'idle'}
                    size={136}
                    glow
                    animate
                  />
                </div>

                {state.mergeShowcaseStack > 1 && state.mergeShowcaseStar < 5 && (
                  <div className="mt-1 px-2.5 py-0.5 rounded bg-sky-600 border border-white text-xs font-black text-white tabular-nums">
                    Stack {state.mergeShowcaseStack}/3
                  </div>
                )}

                <div className="font-display text-2xl font-bold text-amber-300 mt-2 tabular-nums">
                  {state.mergeShowcaseStar}★ · ×{state.mergeShowcaseMult} ATK
                </div>
                <div className="text-xs font-extrabold text-slate-300 mt-0.5">
                  Drag matching Slime + Star to stack 3/3 &amp; evolve!
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((st) => {
                  const active = st <= state.mergeShowcaseStar;
                  const current = st === state.mergeShowcaseStar;
                  return (
                    <div
                      key={st}
                      className={`rounded-xl border-2 py-2.5 px-1 text-center transition-all ${
                        current
                          ? 'bg-amber-500/25 border-amber-300 scale-105 shadow-lg'
                          : active
                            ? 'bg-amber-950/60 border-amber-500/60'
                            : 'bg-slate-900/80 border-slate-700 opacity-60'
                      }`}
                    >
                      <div className="font-display text-sm font-bold text-amber-300">{st}★</div>
                      <div className="font-sans text-xs font-black text-white tabular-nums mt-0.5">
                        ×{STAR_ATK_MULT[st]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHAPTER 03: REAL INFINITE BATTLE & FORGE */}
          {chapter.id === 'battle' && (
            <div key="ch_battle" className="relative z-10 px-3 pt-1 flex flex-col items-center">
              <div
                className="relative rounded-2xl overflow-hidden border-2 border-rose-400/65 shadow-2xl bg-slate-950 motion-pop-spring"
                style={{ width: '322px', height: '572px' }}
              >
                <div
                  className="origin-top-left pointer-events-none"
                  style={{
                    width: `${PROMO_MOBILE_W}px`,
                    height: `${PROMO_MOBILE_H}px`,
                    transform: 'scale(0.745)',
                  }}
                >
                  <BattleScreen
                    profile={state.profile}
                    onFinishBattle={() => {}}
                    onRestartBattle={() => true}
                    onExitToLobby={() => {}}
                    onStateAttrChange={() => {}}
                    demo={{
                      battle: state.battle,
                      mobileTab: 'forge',
                      compactMobileLayout: true,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 04: CRYSTAL GOLD MINE */}
          {chapter.id === 'mine' && (
            <div key="ch_mine" className="relative z-10 px-4 pt-3 space-y-2.5">
              {([0, 1, 2, 3, 4] as const).map((idx) => {
                const slot = state.battle.mineSlots[idx];
                const stats = MINE_STATS_BY_STAR[(idx + 1) as SlimeStarLevel];
                const isUnlocked = slot?.unlocked;
                const hasSlime = Boolean(slot?.assignedSlimeId);
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-xl motion-slide-right ${
                      hasSlime
                        ? 'bg-amber-950/55 border-amber-400'
                        : isUnlocked
                          ? 'bg-slate-800/90 border-sky-400/60'
                          : 'bg-slate-900/80 border-slate-700/80'
                    }`}
                    style={{ animationDelay: `${idx * 75}ms` }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-xl bg-slate-950/90 border border-slate-700 flex items-center justify-center shrink-0">
                        {hasSlime ? (
                          <SlimeSprite slime={SLIME_MAP.sprout_hop} starLevel={2} size={38} animate />
                        ) : isUnlocked ? (
                          <Pickaxe className="w-5 h-5 text-amber-300" />
                        ) : (
                          <Lock className="w-4 h-4 text-slate-500" />
                        )}
                      </div>
                      <div>
                        <div className="font-display text-sm font-bold text-white">
                          Mine Bay #{idx + 1}
                        </div>
                        <div className="text-[11px] font-bold text-slate-300 tabular-nums">
                          +{stats.payoutAmount} Gold / {stats.cycleSeconds}s + Bonus Ori
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Coins className="w-4 h-4 text-amber-300" />
                      <OrichalcumIcon className="w-4 h-4" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* CHAPTER 05: RANKED ARENA & LUCKY ROULETTE */}
          {chapter.id === 'arena_roulette' && (
            <div key="ch_arena_roulette" className="relative z-10 px-4 pt-3 space-y-3">
              {/* Ranked Arena Card */}
              <div className="relative rounded-2xl overflow-hidden border-2 border-rose-400/70 p-3 shadow-2xl motion-slide-right">
                <img
                  src={colosseumBgUrl}
                  alt="Colosseum Arena"
                  className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-rose-300 uppercase">
                      <Award className="w-4 h-4" />
                      <span>Ranked Arena · {ARENA_DAILY_LIMIT}/Day</span>
                    </div>
                    <div className="font-display text-base font-bold text-white mt-0.5">
                      Dynamic ±20% Squad Opponents
                    </div>
                    <div className="text-[11px] font-bold text-slate-200 mt-0.5 tabular-nums">
                      Bronze +{ARENA_ORICHALCUM_BY_TIER.Bronze} → Master +{ARENA_ORICHALCUM_BY_TIER.Master} Ori (Vault)
                    </div>
                  </div>
                  <SlimeSprite slime={SLIME_MAP.sunny_hero} starLevel={5} size={62} glow animate />
                </div>
              </div>

              {/* Animated Lucky Roulette Wheel */}
              <div className="rounded-2xl bg-slate-900/92 border-2 border-purple-400/65 p-3.5 flex flex-col items-center shadow-2xl motion-pop-spring">
                <div className="relative w-56 h-56 flex items-center justify-center">
                  {/* Top Pointer */}
                  <div
                    className="absolute -top-2 z-20 w-0 h-0"
                    style={{
                      borderLeft: '10px solid transparent',
                      borderRight: '10px solid transparent',
                      borderTop: '18px solid #fde047',
                    }}
                  />
                  <svg
                    viewBox="-110 -110 220 220"
                    className="w-full h-full drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)]"
                    style={{ transform: `rotate(${state.rouletteAngleDeg}deg)` }}
                  >
                    {ROULETTE_SLICES.map((slice, idx) => {
                      const count = ROULETTE_SLICES.length;
                      const step = (Math.PI * 2) / count;
                      const a0 = -Math.PI / 2 + idx * step - step / 2;
                      const a1 = a0 + step;
                      const r = 102;
                      const x0 = Math.cos(a0) * r;
                      const y0 = Math.sin(a0) * r;
                      const x1 = Math.cos(a1) * r;
                      const y1 = Math.sin(a1) * r;
                      const midDeg = (idx * 360) / count;
                      const shortLabel = slice.label.replace('Orichalcum', 'Ori');
                      return (
                        <g key={slice.id}>
                          <path
                            d={`M 0 0 L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                            fill={slice.color}
                            stroke="#0f172a"
                            strokeWidth="2.5"
                          />
                          <text
                            x="60"
                            y="3.5"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="9.5"
                            fontWeight="900"
                            transform={`rotate(${midDeg - 90})`}
                          >
                            {shortLabel}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx="0" cy="0" r="18" fill="#fde047" stroke="#78350f" strokeWidth="3" />
                  </svg>
                </div>

                <div className="mt-2 px-4 py-1.5 rounded-xl bg-purple-950/90 border border-purple-400/60 text-xs font-black text-purple-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>
                    {state.rouletteWonSliceIndex !== null
                      ? `WON ${ROULETTE_SLICES[state.rouletteWonSliceIndex].label.toUpperCase()}!`
                      : 'Free Daily Spin · Win Ori, Gems & Tickets'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 06: GEM SHOP, OPERATOR BUFFS & QUESTS */}
          {chapter.id === 'shop_buffs' && (
            <div key="ch_shop" className="relative z-10 px-4 pt-4 space-y-2.5">
              <div className="rounded-2xl bg-slate-900/92 border-2 border-sky-400/65 p-3 shadow-xl motion-slide-right">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-sky-300" />
                    <span className="font-display text-base font-bold text-white">Gem Slime Shop</span>
                  </div>
                  <GemIcon className="w-5 h-5" />
                </div>
                <div className="grid grid-cols-4 gap-1.5 mt-2 text-center text-[10px] font-black tabular-nums">
                  <div className="rounded-lg bg-slate-950/80 py-1.5 border border-slate-700">
                    <div className="text-slate-300">Common</div>
                    <div className="text-sky-300">{SLIME_PRICE_BY_RARITY.Common}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 py-1.5 border border-sky-500/40">
                    <div className="text-sky-300">Rare</div>
                    <div className="text-sky-200">{SLIME_PRICE_BY_RARITY.Rare}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 py-1.5 border border-purple-500/40">
                    <div className="text-purple-300">Epic</div>
                    <div className="text-purple-200">{SLIME_PRICE_BY_RARITY.Epic}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 py-1.5 border border-amber-500/50">
                    <div className="text-amber-300">Legend</div>
                    <div className="text-amber-200">{SLIME_PRICE_BY_RARITY.Legendary}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/92 border-2 border-rose-400/65 p-3 shadow-xl flex items-center justify-between motion-slide-left">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-display font-bold text-rose-200">
                    <Zap className="w-4 h-4 text-rose-400" />
                    <span>Permanent +5% All Slime ATK</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-300 mt-0.5 tabular-nums">
                    {OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori · Level {state.profile.operatorAtkLevel}/{OPERATOR_BUFF_MAX_LEVEL}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/50 text-xs font-black text-rose-200 tabular-nums">
                  +{state.profile.operatorAtkLevel * 5}%
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900/92 border-2 border-amber-400/65 p-3 shadow-xl flex items-center justify-between motion-slide-right">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-display font-bold text-amber-200">
                    <Coins className="w-4 h-4 text-amber-300" />
                    <span>Permanent +5% Battle Gold</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-300 mt-0.5 tabular-nums">
                    {OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori · Level {state.profile.operatorGoldLevel}/{OPERATOR_BUFF_MAX_LEVEL}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-xs font-black text-amber-200 tabular-nums">
                  +{state.profile.operatorGoldLevel * 5}%
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900/92 border-2 border-emerald-400/65 p-3 shadow-xl flex items-center justify-between motion-pop-spring">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-display font-bold text-emerald-200">
                    <Shield className="w-4 h-4 text-emerald-300" />
                    <span>Daily Quests, Mailbox &amp; Tickets</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-300 mt-0.5">
                    Earn extra Infinity Tickets, Gems &amp; Vault Orichalcum
                  </div>
                </div>
                <TicketIcon className="w-6 h-6 shrink-0" />
              </div>
            </div>
          )}

          {/* CHAPTER 07: OPERATOR EXCHANGE ORI -> USD */}
          {chapter.id === 'exchange' && (
            <div key="ch_exchange" className="relative z-10 px-4 pt-3 space-y-2.5">
              {[
                {
                  step: 0,
                  title: '1. Harvest Vault',
                  desc: 'All Ori enters Vault · 1/14 daily vesting · Age cap up to 800/day',
                  val: `${state.profile.orichalcumVaultBatches.reduce((a, b) => a + b.remainingAmount, 0).toLocaleString()} Ori`,
                  icon: <OrichalcumIcon className="w-5 h-5" />,
                },
                {
                  step: 1,
                  title: '2. Ready Balance',
                  desc: `Vested daily · Rate ${ORI_PER_USD.toLocaleString()} Ori = $1 USD`,
                  val: `${state.profile.orichalcumReady.toLocaleString()} Ori`,
                  icon: <Unlock className="w-4 h-4 text-sky-300" />,
                },
                {
                  step: 2,
                  title: '3. Earner Pass',
                  desc: `Simulated $${EARNER_PASS_PRICE_USD} unlock enables Ready Ori Exchange`,
                  val: state.profile.hasEarnerPass ? 'ACTIVE' : 'LOCKED',
                  icon: <Check className="w-4 h-4 text-emerald-300" />,
                },
                {
                  step: 3,
                  title: '4. USD Balance & Friday Batch',
                  desc: 'Min $5 exchange · 5% fee · Queued — Friday batch',
                  val: `$${state.profile.usdBalance.toFixed(2)}`,
                  icon: <span className="font-sans font-black text-emerald-300">$</span>,
                },
              ].map((row, idx) => {
                const reached = state.exchangeStep >= row.step;
                const current = state.exchangeStep === row.step;
                return (
                  <div
                    key={row.step}
                    className={`rounded-2xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-all motion-slide-right ${
                      current
                        ? 'bg-emerald-950/75 border-emerald-400 scale-[1.02] shadow-2xl'
                        : reached
                          ? 'bg-slate-800/90 border-emerald-500/50'
                          : 'bg-slate-900/75 border-slate-700 opacity-65'
                    }`}
                    style={{ animationDelay: `${idx * 80}ms` }}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                        {row.icon}
                        <span>{row.title}</span>
                      </div>
                      <div className="text-[10px] font-bold text-slate-300 mt-0.5 leading-snug">
                        {row.desc}
                      </div>
                    </div>
                    <div className="font-sans text-sm font-black text-emerald-300 tabular-nums shrink-0">
                      {row.val}
                    </div>
                  </div>
                );
              })}
              {/* Balanced Lower Summary Panel */}
              <div className="mt-1 rounded-2xl bg-slate-900/95 border-2 border-emerald-400/60 p-3.5 shadow-2xl motion-pop-spring space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <OrichalcumIcon className="w-6 h-6" />
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Exchange Rate
                      </div>
                      <div className="font-sans text-sm font-black text-white tabular-nums">
                        {ORI_PER_USD.toLocaleString()} Ready Ori = $1.00 USD
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      Unlocked Total
                    </div>
                    <div className="font-sans text-2xl font-black text-emerald-300 tabular-nums leading-none">
                      ${state.profile.usdBalance.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                  <div className="rounded-xl bg-slate-950/85 border border-slate-700 px-2.5 py-2 flex items-center justify-between">
                    <span className="text-slate-400">Batch Schedule</span>
                    <span className="text-amber-300 font-black">Friday Batch</span>
                  </div>
                  <div className="rounded-xl bg-slate-950/85 border border-slate-700 px-2.5 py-2 flex items-center justify-between">
                    <span className="text-slate-400">Payout Fee</span>
                    <span className="text-sky-300 font-black">
                      {Math.round(WITHDRAW_FEE_RATE * 100)}% Fixed
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 08: END CARD */}
          {chapter.id === 'endcard' && (
            <div key="ch_end" className="relative z-10 w-full h-full overflow-hidden flex flex-col items-center justify-between py-9 px-6">
              <img
                src={lobbyMobileBgUrl}
                alt="Slime Defense Pixel Fortress"
                className="absolute inset-0 w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-purple-950/35 to-slate-950/92" />

              <div className="relative z-10 pt-3 motion-slam-in">
                <img
                  src="/assets/logo.png"
                  alt="Slime Defense"
                  className="w-60 max-w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
                />
              </div>

              <div className="relative z-10 flex flex-col items-center gap-4 motion-pop-spring">
                <div className="flex items-end justify-center gap-2">
                  <SlimeSprite slime={SLIME_MAP.ember_pup} starLevel={5} size={94} glow animate />
                  <div className="-mt-4">
                    <SlimeSprite slime={SLIME_MAP.sunny_hero} starLevel={5} size={114} glow animate />
                  </div>
                  <SlimeSprite slime={SLIME_MAP.frost_blossom} starLevel={5} size={94} glow animate />
                </div>

                <div className="px-5 py-2.5 rounded-2xl bg-slate-950/90 border-2 border-emerald-400/75 shadow-2xl flex items-center gap-3">
                  <OrichalcumIcon className="w-7 h-7" />
                  <span className="font-sans text-3xl font-black text-emerald-300 tabular-nums tracking-tight">
                    ${state.profile.usdBalance.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="relative z-10 w-full max-w-[260px] pb-3 motion-slide-right">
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

          {/* Overlay VFX Particles Canvas */}
          <canvas
            ref={overlayCanvasRef}
            width={PROMO_MOBILE_W}
            height={PROMO_MOBILE_H}
            className="pointer-events-none absolute inset-0 z-30"
          />

          {/* Bottom Chapter Dots + Progress Bar */}
          <div className="pointer-events-none absolute bottom-0 inset-x-0 z-30">
            <div className="flex items-center justify-center gap-1.5 pb-2.5">
              {FEATURE_CHAPTERS.map((ch) => (
                <span
                  key={ch.id}
                  className={`h-1.5 rounded-full transition-all ${
                    ch.id === chapter.id ? 'w-5 bg-white' : 'w-1.5 bg-white/30'
                  }`}
                />
              ))}
            </div>
            <div className="h-1 w-full bg-white/15">
              <div
                className="h-full transition-none"
                style={{
                  width: `${Math.min(100, (state.t / PROMO2_TOTAL_DURATION_SEC) * 100)}%`,
                  backgroundColor: chapter.accentHex,
                }}
              />
            </div>
          </div>
        </div>

        {/* Recording indicator or compact Ad 1 / Ad 2 switcher (top-left) */}
        {isRecording ? (
          <div className="absolute top-2 left-2 z-40 px-2.5 py-1 rounded-full bg-rose-600/90 border border-white/30 flex items-center gap-1.5 text-xs font-black tabular-nums">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>
              {recordSec}/{Math.round(PROMO2_TOTAL_DURATION_SEC)}
            </span>
          </div>
        ) : (
          onSwitchToAd1 && (
            <div className="absolute top-1.5 left-1.5 z-40 flex items-center gap-1 bg-black/65 border border-white/20 rounded-full p-0.5 text-[10px] font-black">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFx.playTab();
                  onSwitchToAd1();
                }}
                className="px-2 py-0.5 rounded-full text-slate-300 hover:text-white cursor-pointer"
              >
                AD 1
              </button>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500 text-white">
                AD 2
              </span>
            </div>
          )
        )}

        {/* Top-right Export / Audio / Replay / Close */}
        <div className="absolute top-1.5 right-1.5 z-40 flex items-center gap-1 opacity-85 hover:opacity-100 transition-opacity">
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
              download="slime_defense_features_9x16.webm"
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
