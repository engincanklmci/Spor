import React, { useState, useMemo } from 'react';
import { X, Check, Disc, Plus, Minus, ArrowRight } from 'lucide-react';

interface PlateCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialWeight?: number | '';
  onApplyWeight?: (weight: number) => void;
}

interface PlateConfig {
  weight: number;
  color: string;
  borderColor: string;
  textColor: string;
  heightPct: number; // for SVG visualization
  label: string;
}

const AVAILABLE_PLATES: PlateConfig[] = [
  { weight: 25, color: 'bg-red-600', borderColor: 'border-red-400', textColor: 'text-white', heightPct: 96, label: '25 kg' },
  { weight: 20, color: 'bg-blue-600', borderColor: 'border-blue-400', textColor: 'text-white', heightPct: 92, label: '20 kg' },
  { weight: 15, color: 'bg-yellow-500', borderColor: 'border-yellow-300', textColor: 'text-zinc-950', heightPct: 82, label: '15 kg' },
  { weight: 10, color: 'bg-emerald-600', borderColor: 'border-emerald-400', textColor: 'text-white', heightPct: 72, label: '10 kg' },
  { weight: 5, color: 'bg-zinc-200 dark:bg-zinc-300', borderColor: 'border-zinc-400', textColor: 'text-zinc-900', heightPct: 60, label: '5 kg' },
  { weight: 2.5, color: 'bg-zinc-800 dark:bg-zinc-900', borderColor: 'border-zinc-600', textColor: 'text-zinc-100', heightPct: 50, label: '2.5 kg' },
  { weight: 1.25, color: 'bg-zinc-400 dark:bg-zinc-500', borderColor: 'border-zinc-300', textColor: 'text-zinc-950', heightPct: 40, label: '1.25 kg' }
];

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  isOpen,
  onClose,
  initialWeight,
  onApplyWeight
}) => {
  const [targetWeight, setTargetWeight] = useState<number>(() => {
    const parsed = typeof initialWeight === 'number' ? initialWeight : 60;
    return parsed > 0 ? parsed : 60;
  });

  const [barWeight, setBarWeight] = useState<number>(20); // 20kg default Olympic bar

  // Calculate plate distribution for one side
  const calculation = useMemo(() => {
    if (targetWeight <= barWeight) {
      return {
        platesPerSide: [],
        weightPerSide: 0,
        remainder: 0,
        totalCalculated: barWeight
      };
    }

    const netWeight = targetWeight - barWeight;
    let targetPerSide = netWeight / 2;
    const platesPerSide: { plate: PlateConfig; count: number }[] = [];

    let remaining = targetPerSide;

    for (const p of AVAILABLE_PLATES) {
      if (remaining >= p.weight) {
        const count = Math.floor(remaining / p.weight);
        platesPerSide.push({ plate: p, count });
        remaining = Math.round((remaining - count * p.weight) * 100) / 100;
      }
    }

    const loadedPerSide = targetPerSide - remaining;
    const totalCalculated = barWeight + loadedPerSide * 2;

    return {
      platesPerSide,
      weightPerSide: loadedPerSide,
      remainder: remaining * 2, // remainder for whole bar
      totalCalculated
    };
  }, [targetWeight, barWeight]);

  if (!isOpen) return null;

  const handleAdjust = (delta: number) => {
    setTargetWeight(prev => Math.max(barWeight, Math.round((prev + delta) * 10) / 10));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-lg rounded-3xl liquid-glass border border-zinc-200/90 dark:border-white/10 shadow-2xl p-5 sm:p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/60 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Olimpik Plaka Hesaplayıcı
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Her iki tarafa takılacak ağırlık plakalarını hesaplayın
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bar Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            Kullanılan Bar Tipi
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[
              { val: 20, name: '20 kg (Standart)' },
              { val: 15, name: '15 kg (Kadın/Teknik)' },
              { val: 10, name: '10 kg (EZ Bar)' },
              { val: 0, name: '0 kg (Dambıl/Smith)' }
            ].map(b => (
              <button
                key={b.val}
                type="button"
                onClick={() => {
                  setBarWeight(b.val);
                  if (targetWeight < b.val) setTargetWeight(b.val);
                }}
                className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer text-center leading-tight ${
                  barWeight === b.val
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : 'bg-zinc-100/80 dark:bg-white/5 border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        {/* Target Weight Controller */}
        <div className="p-4 rounded-2xl bg-zinc-100/70 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
              Hedef Toplam Ağırlık
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-numbers">
              Tek Taraf: {calculation.weightPerSide} kg
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleAdjust(-5)}
              className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-sm flex items-center justify-center hover:bg-zinc-50 shadow-2xs cursor-pointer active:scale-95"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => handleAdjust(-1.25)}
              className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs flex items-center justify-center hover:bg-zinc-50 shadow-2xs cursor-pointer active:scale-95"
            >
              -1.25
            </button>

            <div className="flex items-baseline gap-1 mx-2">
              <input
                type="number"
                step="0.5"
                min={barWeight}
                max={500}
                value={targetWeight}
                onChange={e => {
                  const val = parseFloat(e.target.value);
                  setTargetWeight(isNaN(val) ? barWeight : val);
                }}
                className="w-24 text-center text-3xl font-black text-zinc-900 dark:text-zinc-100 bg-transparent focus:outline-none tabular-numbers"
              />
              <span className="text-base font-bold text-zinc-400">kg</span>
            </div>

            <button
              type="button"
              onClick={() => handleAdjust(1.25)}
              className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs flex items-center justify-center hover:bg-zinc-50 shadow-2xs cursor-pointer active:scale-95"
            >
              +1.25
            </button>
            <button
              type="button"
              onClick={() => handleAdjust(5)}
              className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-sm flex items-center justify-center hover:bg-zinc-50 shadow-2xs cursor-pointer active:scale-95"
            >
              +5
            </button>
          </div>
        </div>

        {/* Visual Barbell Loading Illustration */}
        <div className="p-4 rounded-2xl bg-zinc-900 text-white overflow-hidden shadow-inner space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-medium">
            <span>Barbell Görsel Yükü (Bir Taraf)</span>
            <span>{calculation.platesPerSide.reduce((s, p) => s + p.count, 0)} Plaka</span>
          </div>

          <div className="relative h-28 flex items-center justify-start pl-4 pt-2">
            {/* Bar shaft */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-4 bg-gradient-to-r from-zinc-500 via-zinc-400 to-zinc-600 rounded-l-md border border-zinc-400/50 shadow-sm" />

            {/* Bar Collar (Stopper) */}
            <div className="relative z-10 w-4 h-20 bg-gradient-to-b from-zinc-300 via-zinc-400 to-zinc-500 rounded-sm border-r-2 border-zinc-700 shadow-md shrink-0 mr-1" />

            {/* Loaded Plates (inside to outside) */}
            <div className="relative z-10 flex items-center gap-1 overflow-x-auto py-1">
              {calculation.platesPerSide.length === 0 ? (
                <span className="text-xs text-zinc-500 pl-4">Yalnızca boş bar ({barWeight} kg)</span>
              ) : (
                calculation.platesPerSide.flatMap(item =>
                  Array.from({ length: item.count }).map((_, i) => (
                    <div
                      key={`${item.plate.weight}-${i}`}
                      style={{ height: `${item.plate.heightPct * 0.9}px` }}
                      className={`w-5 sm:w-6 rounded-md ${item.plate.color} border-2 ${item.plate.borderColor} flex flex-col items-center justify-center shrink-0 shadow-md transition-all`}
                      title={`${item.plate.weight} kg`}
                    >
                      <span
                        className={`text-[9px] font-black tracking-tighter transform -rotate-90 select-none ${item.plate.textColor}`}
                      >
                        {item.plate.weight}
                      </span>
                    </div>
                  ))
                )
              )}

              {/* End Collar Pin */}
              {calculation.platesPerSide.length > 0 && (
                <div className="w-3 h-10 bg-zinc-300 rounded-xs border border-zinc-400 shrink-0 ml-1 shadow-xs" />
              )}
            </div>
          </div>
        </div>

        {/* Per-Side Plate Breakdown Pills */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
            Tek Tarafa Takılacak Plakalar:
          </span>

          {calculation.platesPerSide.length === 0 ? (
            <div className="text-xs text-zinc-400 italic">
              Plaka gerekmez, yalnızca {barWeight} kg bar.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {calculation.platesPerSide.map(item => (
                <div
                  key={item.plate.weight}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100/90 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 shadow-2xs"
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full ${item.plate.color} border ${item.plate.borderColor} shrink-0`}
                  />
                  <span className="text-xs font-extrabold text-zinc-900 dark:text-white tabular-numbers">
                    {item.count}×
                  </span>
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {item.plate.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {calculation.remainder > 0 && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              * Mevcut plakalarla +{calculation.remainder} kg fark kalmaktadır.
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/60 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="btn-liquid-secondary px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Kapat
          </button>

          {onApplyWeight && (
            <button
              type="button"
              onClick={() => {
                onApplyWeight(targetWeight);
                onClose();
              }}
              className="btn-liquid-primary px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Check className="w-4 h-4" />
              <span>{targetWeight} kg'yi Sete Aktar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
