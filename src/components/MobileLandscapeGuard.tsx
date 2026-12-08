import { useCallback, useEffect, useState } from 'react';
import { RotateCw, Smartphone } from 'lucide-react';

function checkMobilePortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const isMobile = isCoarsePointer || hasTouch || isMobileUa;
  if (!isMobile) return false;
  return window.innerHeight > window.innerWidth;
}

type OrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
};

export function MobileLandscapeGuard() {
  const [isBlocked, setIsBlocked] = useState<boolean>(() => checkMobilePortrait());
  const [lockAttempted, setLockAttempted] = useState(false);

  useEffect(() => {
    const update = () => {
      setIsBlocked(checkMobilePortrait());
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq = window.matchMedia?.('(orientation: portrait)');
    mq?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  // Try locking orientation automatically if already in fullscreen/standalone
  useEffect(() => {
    const orientation = screen?.orientation as OrientationWithLock | undefined;
    if (orientation?.lock) {
      orientation.lock('landscape').catch(() => {
        // Browsers require fullscreen + user gesture; ignore silently here
      });
    }
  }, []);

  const handleForceLandscape = useCallback(async () => {
    setLockAttempted(true);
    try {
      const rootEl = document.documentElement;
      if (!document.fullscreenElement && rootEl.requestFullscreen) {
        await rootEl.requestFullscreen();
      }
      const orientation = screen?.orientation as OrientationWithLock | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // iOS Safari or browsers without orientation.lock support will still prompt manual rotation
    } finally {
      setIsBlocked(checkMobilePortrait());
    }
  }, []);

  if (!isBlocked) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Landscape Mode Required"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#070b1d]/98 px-6 text-center text-white backdrop-blur-md select-none"
    >
      <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400/50 bg-slate-900/95 p-6 shadow-2xl space-y-5">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-400/10">
          <div className="relative flex items-center justify-center animate-rotate-phone">
            <Smartphone className="h-11 w-11 text-amber-300" />
            <RotateCw className="absolute -right-2 -top-2 h-5 w-5 text-cyan-300" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-block rounded-md border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            Landscape Only
          </div>
          <h2 className="font-display text-2xl font-black text-white text-stroke-dark">
            Rotate Device to Landscape
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            <span className="font-bold text-amber-200">Slime Defense</span> must be played in landscape orientation so the battlefield and tactical controls fit cleanly.
          </p>
        </div>

        <button
          type="button"
          onClick={handleForceLandscape}
          className="btn-gloss-yellow w-full rounded-xl px-4 py-3 text-sm font-black text-slate-950 cursor-pointer"
        >
          Enable Landscape (Fullscreen)
        </button>

        {lockAttempted && (
          <p className="text-xs text-slate-400">
            If your screen did not rotate automatically, enable screen auto-rotate on your phone and turn your device sideways.
          </p>
        )}
      </div>
    </div>
  );
}
