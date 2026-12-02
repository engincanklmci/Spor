import React, { useState, useEffect } from 'react';
import { X, Check, Sliders, Plus, Minus, RotateCcw } from 'lucide-react';

export interface NumberScrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (val: number | '') => void;
  initialValue: number | '' | undefined;
  title: string;
  subtitle?: string;
  unit: 'kg' | 'tekrar' | 'kcal' | 'sn';
  min?: number;
  max?: number;
  step?: number;
  presets?: number[];
}

export const NumberScrollModal: React.FC<NumberScrollModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialValue,
  title,
  subtitle,
  unit,
  min = 0,
  max = 200,
  step = 1,
  presets
}) => {
  const numericInitial = typeof initialValue === 'number' && !isNaN(initialValue) ? initialValue : 0;
  const [currentVal, setCurrentVal] = useState<number>(numericInitial);
  const [textInput, setTextInput] = useState<string>(
    initialValue !== '' && initialValue !== undefined ? String(initialValue) : ''
  );

  useEffect(() => {
    if (isOpen) {
      const init = typeof initialValue === 'number' && !isNaN(initialValue) ? initialValue : 0;
      setCurrentVal(init);
      setTextInput(initialValue !== '' && initialValue !== undefined ? String(initialValue) : '');
    }
  }, [isOpen, initialValue]);

  if (!isOpen) return null;

  const handleSliderChange = (newVal: number) => {
    setCurrentVal(newVal);
    setTextInput(String(newVal));
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTextInput(raw);
    if (raw === '') {
      setCurrentVal(0);
      return;
    }
    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      setCurrentVal(clamped);
    }
  };

  const handleNudge = (delta: number) => {
    const next = Math.round((currentVal + delta) * 10) / 10;
    const clamped = Math.min(max, Math.max(min, next));
    setCurrentVal(clamped);
    setTextInput(String(clamped));
  };

  const handleSelectPreset = (p: number) => {
    setCurrentVal(p);
    setTextInput(String(p));
  };

  const handleClear = () => {
    setCurrentVal(0);
    setTextInput('');
  };

  const handleApply = () => {
    if (textInput.trim() === '') {
      onConfirm('');
    } else {
      const parsed = parseFloat(textInput);
      onConfirm(isNaN(parsed) ? currentVal : parsed);
    }
    onClose();
  };

  // Default presets based on unit if none supplied
  const effectivePresets = presets || (
    unit === 'kg'
      ? [20, 40, 50, 60, 70, 80, 90, 100, 120]
      : unit === 'tekrar'
      ? [5, 6, 8, 10, 12, 15, 20]
      : unit === 'kcal'
      ? [150, 250, 350, 450, 600, 800]
      : [30, 45, 60, 90, 120, 180]
  );

  const percentage = max > min ? Math.min(100, Math.max(0, ((currentVal - min) / (max - min)) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200 font-body">
      <div
        className="w-full sm:max-w-md titanium-card rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5 animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center border border-orange-500/25">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-display italic uppercase tracking-tight text-[var(--text-main)] leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate max-w-[240px]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-zinc-200/50 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Large Digits LCD Display + Keyboard Input Box */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-black/30 border border-[var(--border-subtle)] flex flex-col items-center justify-center text-center shadow-inner relative">
          <div className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1 font-body">
            Seçilen Değer (Kaydır veya Doğrudan Yaz)
          </div>
          <div className="flex items-baseline justify-center gap-2">
            <input
              type="number"
              step={step}
              min={min}
              max={max}
              value={textInput}
              onChange={handleTextChange}
              placeholder="0"
              className="text-5xl font-display italic text-center text-[var(--text-main)] bg-transparent w-36 sm:w-44 focus:outline-none tabular-numbers border-b-2 border-transparent focus:border-[var(--accent-primary)] transition-colors"
              autoFocus
            />
            <span className="text-xl font-bold text-[var(--accent-primary)] font-body">
              {unit}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-1 font-body">
            Klavyeyle elle sayı yazabilir veya aşağıdaki barı kaydırabilirsiniz.
          </p>
        </div>

        {/* 0 to 200 Smooth Scroll / Slider */}
        <div className="space-y-2 px-1 font-body">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] tabular-numbers">
            <span>{min} {unit}</span>
            <span className="text-[var(--accent-primary)] font-bold bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/20">
              {currentVal} {unit}
            </span>
            <span>{max} {unit}</span>
          </div>

          <div className="relative py-2 flex items-center">
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={currentVal}
              onChange={e => handleSliderChange(parseFloat(e.target.value))}
              className="w-full h-3 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#FF650B] focus:outline-none"
              style={{
                background: `linear-gradient(to right, #FF650B 0%, #FF650B ${percentage}%, #3A3F46 ${percentage}%, #3A3F46 100%)`
              }}
            />
          </div>

          {/* Scale Markers */}
          <div className="flex justify-between text-[10px] text-zinc-400 font-medium px-1 select-none">
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100</span>
            <span>150</span>
            <span>200</span>
          </div>
        </div>

        {/* Nudge Stepper Buttons */}
        <div className="grid grid-cols-4 gap-2">
          {unit === 'kg' ? (
            <>
              <button
                type="button"
                onClick={() => handleNudge(-5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                -5 kg
              </button>
              <button
                type="button"
                onClick={() => handleNudge(-0.5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                -0.5 kg
              </button>
              <button
                type="button"
                onClick={() => handleNudge(0.5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                +0.5 kg
              </button>
              <button
                type="button"
                onClick={() => handleNudge(5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                +5 kg
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNudge(-5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => handleNudge(-1)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => handleNudge(1)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => handleNudge(5)}
                className="py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs transition-transform active:scale-95 cursor-pointer"
              >
                +5
              </button>
            </>
          )}
        </div>

        {/* Quick Presets Carousel */}
        {effectivePresets.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-zinc-400">
              Hızlı Değerler:
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {effectivePresets.map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 font-body ${
                    currentVal === p
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-black/20 dark:hover:bg-white/5 text-[var(--text-main)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {p} {unit}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="flex items-center gap-2.5 pt-2 font-body">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-3 rounded-2xl btn-titanium-secondary text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
            title="Temizle"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Temizle</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="flex-1 py-3.5 rounded-2xl btn-titanium-primary font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Uygula ({currentVal} {unit})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
