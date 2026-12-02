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
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className="w-full sm:max-w-md liquid-glass rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5 animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-1 border-b border-zinc-100 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate max-w-[240px]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Large Digits LCD Display + Keyboard Input Box */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/80 dark:border-white/5 flex flex-col items-center justify-center text-center shadow-inner relative">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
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
              className="text-4xl sm:text-5xl font-black text-center text-zinc-900 dark:text-white bg-transparent w-36 sm:w-44 focus:outline-none tabular-numbers border-b-2 border-transparent focus:border-emerald-500 transition-colors"
              autoFocus
            />
            <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {unit}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
            Klavyeyle elle sayı yazabilir veya aşağıdaki barı kaydırabilirsiniz.
          </p>
        </div>

        {/* 0 to 200 Smooth Scroll / Slider */}
        <div className="space-y-2 px-1">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400 tabular-numbers">
            <span>{min} {unit}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md">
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
              className="w-full h-3 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
              style={{
                background: `linear-gradient(to right, #10b981 0%, #10b981 ${percentage}%, #e4e4e7 ${percentage}%, #e4e4e7 100%)`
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    currentVal === p
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/70 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {p} {unit}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-3 rounded-2xl btn-liquid-secondary text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
            title="Temizle"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Temizle</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="flex-1 py-3.5 rounded-2xl btn-liquid-primary font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Uygula ({currentVal} {unit})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
