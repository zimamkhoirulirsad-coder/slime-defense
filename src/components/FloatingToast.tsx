import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const FloatingToast: React.FC<{
  message: string | null;
  onClose: () => void;
  tone?: 'info' | 'error';
  durationMs?: number;
}> = ({ message, onClose, tone = 'info', durationMs = 4000 }) => {
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(id);
  }, [message, onClose, durationMs]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-[120] w-[min(92vw,440px)] pointer-events-auto"
    >
      <div
        className={`pixel-panel px-3.5 py-2.5 shadow-2xl flex items-start justify-between gap-2.5 ${
          tone === 'error'
            ? 'border-rose-500 bg-[#2b0c18]/95 text-rose-100'
            : 'border-amber-300 bg-[#121c44]/95 text-amber-100'
        }`}
      >
        <span className="text-xs sm:text-sm font-extrabold leading-snug">{message}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
