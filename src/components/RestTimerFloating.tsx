import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  X,
  Bell,
  Plus,
  Minus,
  Sliders,
  Volume2,
  VolumeX,
  Clock
} from 'lucide-react';

interface RestTimerFloatingProps {
  initialSeconds?: number;
  isOpen: boolean;
  onClose: () => void;
  onCustomDurationChange?: (seconds: number) => void;
}

export const RestTimerFloating: React.FC<RestTimerFloatingProps> = ({
  initialSeconds = 120,
  isOpen,
  onClose,
  onCustomDurationChange
}) => {
  const [targetSeconds, setTargetSeconds] = useState(initialSeconds);
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(true);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [showDurationSettings, setShowDurationSettings] = useState(false);
  const [customInputStr, setCustomInputStr] = useState(String(initialSeconds));

  const playChime = () => {
    if (!isSoundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // AudioContext unavailable
    }
  };

  useEffect(() => {
    setTimeLeft(initialSeconds);
    setTargetSeconds(initialSeconds);
    setCustomInputStr(String(initialSeconds));
    setIsRunning(true);
  }, [initialSeconds, isOpen]);

  useEffect(() => {
    if (!isOpen || !isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          playChime();
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, isRunning, isSoundEnabled]);

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressPct = targetSeconds > 0 ? ((targetSeconds - timeLeft) / targetSeconds) * 100 : 100;
  const isFinished = timeLeft === 0;

  const adjustTime = (delta: number) => {
    setTimeLeft(prev => Math.max(0, prev + delta));
    const nextTarget = Math.max(15, targetSeconds + delta);
    setTargetSeconds(nextTarget);
    setCustomInputStr(String(nextTarget));
    if (onCustomDurationChange) onCustomDurationChange(nextTarget);
  };

  const handleSetExactSeconds = (secs: number) => {
    const safeSecs = Math.max(10, Math.min(600, secs));
    setTargetSeconds(safeSecs);
    setTimeLeft(safeSecs);
    setCustomInputStr(String(safeSecs));
    setIsRunning(true);
    if (onCustomDurationChange) onCustomDurationChange(safeSecs);
  };

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomInputStr(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num > 0) {
      setTargetSeconds(num);
      setTimeLeft(num);
      if (onCustomDurationChange) onCustomDurationChange(num);
    }
  };

  const presetTimes = [30, 45, 60, 90, 120, 150, 180, 240, 300];

  return (
    <div className="fixed top-20 right-3 sm:right-6 z-50 animate-in fade-in slide-in-from-top-2 duration-150 font-body">
      <div className="w-[calc(100vw-1.5rem)] max-w-[320px] p-4.5 rounded-3xl titanium-card shadow-2xl text-[var(--text-main)] space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Bell className={`w-3.5 h-3.5 ${isFinished ? 'text-[var(--accent-primary)] animate-bounce' : ''}`} />
            <span className="text-[11px] tracking-wide font-bold uppercase">
              {isFinished ? 'Süre Doldu!' : 'Dinlenme Sayacı'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* Toggle Duration Settings */}
            <button
              type="button"
              onClick={() => setShowDurationSettings(!showDurationSettings)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showDurationSettings
                  ? 'bg-orange-500/15 text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-zinc-200/50 dark:hover:bg-white/10'
              }`}
              title="Süreyi Özelleştir (30sn - 300sn)"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>

            {/* Mute/Sound toggle */}
            <button
              type="button"
              onClick={() => setIsSoundEnabled(!isSoundEnabled)}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-zinc-200/50 dark:hover:bg-white/10 transition-colors cursor-pointer"
              title={isSoundEnabled ? 'Sesi Kapat' : 'Sesi Aç'}
            >
              {isSoundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-zinc-200/50 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Big Digits Display with Tabular Numbers */}
        <div className="text-center py-0.5">
          <div className="text-4xl font-display italic tracking-tight tabular-numbers text-[var(--text-main)]">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] tabular-numbers mt-0.5 flex items-center justify-center gap-1">
            <span>Hedef:</span>
            <span className="font-semibold text-[var(--accent-primary)]">
              {targetSeconds} sn ({Math.floor(targetSeconds / 60)}d {targetSeconds % 60}s)
            </span>
          </div>
        </div>

        {/* Scrubber Progress Bar */}
        <div className="relative w-full h-2 bg-zinc-200/80 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isFinished ? 'bg-[var(--accent-primary)] animate-pulse' : 'bg-[var(--accent-primary)]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Quick Stepper & Play/Pause Controls */}
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => adjustTime(-15)}
            className="px-2.5 py-1.5 rounded-xl bg-zinc-200/60 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold text-[var(--text-main)] transition-colors cursor-pointer"
            title="-15 sn"
          >
            -15s
          </button>

          <button
            type="button"
            onClick={() => setIsRunning(!isRunning)}
            className="w-11 h-11 rounded-2xl btn-titanium-primary text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer mx-1"
          >
            {isRunning ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => adjustTime(15)}
            className="px-2.5 py-1.5 rounded-xl bg-zinc-200/60 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-xs font-bold text-[var(--text-main)] transition-colors cursor-pointer"
            title="+15 sn"
          >
            +15s
          </button>

          <button
            type="button"
            onClick={() => adjustTime(30)}
            className="px-2.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
            title="+30 sn"
          >
            +30s
          </button>

          <button
            type="button"
            onClick={() => {
              setTimeLeft(targetSeconds);
              setIsRunning(true);
            }}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer ml-1"
            title="Sıfırla"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Expandable Custom Duration Settings Panel */}
        {showDurationSettings && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5 animate-in fade-in duration-150">
            {/* Direct Seconds Input */}
            <div className="flex items-center justify-between gap-2 bg-[var(--bg-elevated)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#FF650B]" />
                Süreyi Yazın:
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="10"
                  max="600"
                  value={customInputStr}
                  onChange={handleCustomInputChange}
                  className="w-16 text-center font-bold text-xs bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg py-1.5 text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[#FF650B] tabular-numbers"
                />
                <span className="text-xs font-bold text-[var(--text-muted)]">sn</span>
              </div>
            </div>

            {/* Range Slider for Rest Time (15s to 300s) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span>15 sn</span>
                <span className="font-bold text-[#FF650B]">{targetSeconds} sn</span>
                <span>300 sn (5 dk)</span>
              </div>
              <input
                type="range"
                min="15"
                max="300"
                step="5"
                value={targetSeconds}
                onChange={e => handleSetExactSeconds(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#FF650B]"
              />
            </div>

            {/* Quick Preset Chips */}
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-[var(--text-muted)]">Hızlı Seçim:</span>
              <div className="flex flex-wrap gap-1.5">
                {presetTimes.map(sec => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSetExactSeconds(sec)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      targetSeconds === sec
                        ? 'bg-[#FF650B] text-white shadow-2xs'
                        : 'bg-[var(--bg-elevated)] hover:border-[#FF650B]/40 border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
