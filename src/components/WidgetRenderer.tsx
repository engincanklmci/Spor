import React from 'react';
import {
  Dumbbell,
  Droplets,
  Flame,
  Quote,
  Newspaper,
  Plus,
  Play,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { UserWidgetConfig } from '../types';
import { WidgetSnapshotPayload } from '../lib/widgetBridge';

interface WidgetRendererProps {
  widget: UserWidgetConfig;
  snapshot: WidgetSnapshotPayload;
  onQuickWaterAdd?: (ml: number) => void;
  onStartTodayWorkout?: () => void;
  onNavigateTab?: (tab: any) => void;
  isLockScreenPreview?: boolean;
  compactMode?: boolean;
}

export const WidgetRenderer: React.FC<WidgetRendererProps> = ({
  widget,
  snapshot,
  onQuickWaterAdd,
  onStartTodayWorkout,
  onNavigateTab,
  isLockScreenPreview = false,
  compactMode = false
}) => {
  const radiusClass = widget.rounded === 'sharp' ? 'rounded-xl' : 'rounded-2xl';

  const padClass = compactMode
    ? 'p-3.5'
    : widget.size === 'compact'
    ? 'p-3.5'
    : widget.size === 'wide'
    ? 'p-4 sm:p-5'
    : 'p-4';

  const getThemeClasses = () => {
    if (isLockScreenPreview || widget.theme === 'frosted_lock') {
      return 'bg-[#17191C]/75 backdrop-blur-xl text-[#F4F5F6] border border-white/15 shadow-lg';
    }
    if (widget.theme === 'orange_accent') {
      return 'bg-gradient-to-br from-[#FF650B] to-[#E55500] text-white border border-white/20 shadow-md';
    }
    if (widget.theme === 'titanium_light') {
      return 'bg-white text-[#292B2E] border border-[#E5E6E8] shadow-sm';
    }
    return 'bg-[#202328] text-[#F4F5F6] border border-[#3A3F46] shadow-md';
  };

  const isOrangeTheme = widget.theme === 'orange_accent' && !isLockScreenPreview;
  const isLightTheme = widget.theme === 'titanium_light' && !isLockScreenPreview;

  const mutedText = isOrangeTheme
    ? 'text-white/80'
    : isLightTheme
    ? 'text-[#73777D]'
    : 'text-[#A6ADB5]';

  const subSurface = isOrangeTheme
    ? 'bg-black/15 border-white/15'
    : isLightTheme
    ? 'bg-[#F4F4F5] border-[#E5E6E8]'
    : 'bg-[#17191C]/70 border-[#3A3F46]';

  const accentText = isOrangeTheme ? 'text-white' : 'text-[#FF650B]';
  const barTrack = isOrangeTheme
    ? 'bg-black/25'
    : isLightTheme
    ? 'bg-[#E5E6E8]'
    : 'bg-[#17191C]';
  const barFill = isOrangeTheme ? 'bg-white' : 'bg-[#FF650B]';

  const opacityStyle = { opacity: Math.max(0.55, Math.min(1, (widget.opacityPct || 95) / 100)) };

  // Render Workout Category Variants
  if (widget.category === 'workout') {
    const pct = snapshot.workout.weeklyRatePct;

    if (widget.variant === 'weekly_ring') {
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} flex items-center justify-between gap-3`}
        >
          <div className="min-w-0 flex-1">
            <div className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
              {widget.title}
            </div>
            <div className="font-display text-2xl italic tracking-wide mt-0.5 tabular-numbers">
              %{pct} TAMAMLANDI
            </div>
            <div className={`text-[11px] mt-0.5 ${mutedText} tabular-numbers`}>
              {snapshot.workout.weeklyCompleted} / {snapshot.workout.weeklyPlanned} seans bu hafta
            </div>
            {widget.showProgressBar && (
              <div className={`w-full h-1.5 rounded-full overflow-hidden mt-2 ${barTrack}`}>
                <div className={`h-full rounded-full transition-all ${barFill}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
            )}
          </div>
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" strokeWidth="5" className="opacity-20" />
              <circle
                cx="24"
                cy="24"
                r="19"
                fill="none"
                stroke={isOrangeTheme ? '#FFFFFF' : '#FF650B'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={119.4}
                strokeDashoffset={119.4 - (119.4 * Math.min(100, pct)) / 100}
              />
            </svg>
            <Dumbbell className={`w-4 h-4 absolute ${accentText}`} />
          </div>
        </div>
      );
    }

    if (widget.variant === 'tomorrow_preview') {
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
              {widget.title || 'Yarınki Plan'}
            </span>
            <Dumbbell className={`w-3.5 h-3.5 ${mutedText}`} />
          </div>
          <div className="text-sm font-bold truncate">
            {snapshot.workout.tomorrowDayName}
          </div>
          <div className={`text-[11px] truncate ${mutedText}`}>
            {snapshot.workout.tomorrowIsRest
              ? 'Aktif dinlenme ve toparlanma günü'
              : snapshot.workout.tomorrowTargetMuscles}
          </div>
          {widget.showProgressBar && (
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrack}`}>
              <div
                className={`h-full rounded-full transition-all ${barFill}`}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
          )}
        </div>
      );
    }

    // Default: next_session
    return (
      <div
        style={opacityStyle}
        className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2.5`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Dumbbell className={`w-3.5 h-3.5 ${accentText}`} />
              <span className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
                {widget.title}
              </span>
            </div>
            <div className="text-sm font-bold truncate mt-1">
              {snapshot.workout.todayDayName.split(':')[1]?.trim() || snapshot.workout.todayDayName}
            </div>
            <div className={`text-[11px] mt-0.5 tabular-numbers ${mutedText}`}>
              {snapshot.workout.todayIsRest
                ? 'Dinlenme Günü · Toparlanma'
                : `${snapshot.workout.todayExerciseCount} hareket · Haftalık %${pct}`}
            </div>
          </div>
          {!snapshot.workout.todayIsRest && onStartTodayWorkout && (
            <button
              type="button"
              onClick={onStartTodayWorkout}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95 ${
                isOrangeTheme
                  ? 'bg-white text-[#FF650B]'
                  : 'bg-[#FF650B] text-white hover:bg-[#E55500]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Başla</span>
            </button>
          )}
        </div>

        {widget.showProgressBar && (
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrack}`}>
            <div
              className={`h-full rounded-full transition-all ${barFill}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
        )}
      </div>
    );
  }

  // Render Hydration Category Variants
  if (widget.category === 'hydration') {
    const pct = snapshot.hydration.pct;
    const liters = (snapshot.hydration.consumedMl / 1000).toFixed(2);
    const goalLiters = (snapshot.hydration.goalMl / 1000).toFixed(1);

    if (widget.variant === 'water_bottle') {
      const cups = Math.min(8, Math.round((snapshot.hydration.consumedMl / Math.max(1, snapshot.hydration.goalMl)) * 8));
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2.5`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-bold">{widget.title}</span>
            </div>
            <span className="text-xs font-bold tabular-numbers text-sky-400">
              {snapshot.hydration.consumedMl} ml
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-5 rounded-md transition-all ${
                  idx < cups ? 'bg-sky-400 shadow-xs' : `${barTrack}`
                }`}
              />
            ))}
          </div>
          {widget.showProgressBar && (
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrack}`}>
              <div className="h-full bg-sky-400 rounded-full transition-all" style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          )}
          <div className="flex items-center justify-between text-[11px]">
            <span className={mutedText}>Hedef: {goalLiters} L (%{pct})</span>
            {onQuickWaterAdd && (
              <button
                type="button"
                onClick={() => onQuickWaterAdd(250)}
                className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-400 hover:bg-sky-500/30 font-bold cursor-pointer"
              >
                +250 ml
              </button>
            )}
          </div>
        </div>
      );
    }

    if (widget.variant === 'water_lock_bar') {
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2`}
        >
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="flex items-center gap-1.5 font-bold truncate">
              <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">{widget.title}: {liters}L / {goalLiters}L</span>
            </span>
            <span className="font-bold text-sky-400 tabular-numbers shrink-0">%{pct}</span>
          </div>
          {widget.showProgressBar && (
            <div className={`w-full h-2 rounded-full overflow-hidden ${barTrack}`}>
              <div className="h-full bg-sky-400 rounded-full transition-all" style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          )}
        </div>
      );
    }

    // Default: water_ring
    return (
      <div
        style={opacityStyle}
        className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2.5`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
              <span className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                {widget.title}
              </span>
            </div>
            <div className="font-display text-2xl italic tracking-wide mt-0.5 tabular-numbers">
              {liters} <span className="text-sm font-normal">L</span>
            </div>
            <div className={`text-[11px] tabular-numbers ${mutedText}`}>
              Hedef {goalLiters} L (%{pct})
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {onQuickWaterAdd ? (
              <button
                type="button"
                onClick={() => onQuickWaterAdd(250)}
                className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>250ml</span>
              </button>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center font-bold text-xs tabular-numbers">
                %{pct}
              </div>
            )}
          </div>
        </div>
        {widget.showProgressBar && (
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrack}`}>
            <div className="h-full bg-sky-400 rounded-full transition-all" style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        )}
      </div>
    );
  }

  // Render Calories Category Variants
  if (widget.category === 'calories') {
    const pct = Math.min(100, Math.round((snapshot.calories.consumedKcal / Math.max(1, snapshot.calories.goalKcal)) * 100));

    if (widget.variant === 'calorie_compact') {
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2`}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
                {widget.title || 'Kalan Kalori'}
              </div>
              <div className="font-display text-2xl italic tabular-numbers">
                {snapshot.calories.remainingKcal.toLocaleString('tr-TR')} kcal
              </div>
            </div>
            <div className={`text-right text-[11px] tabular-numbers ${mutedText}`}>
              <div>Alınan: {snapshot.calories.consumedKcal}</div>
              <div>Hedef: {snapshot.calories.goalKcal}</div>
            </div>
          </div>
          {widget.showProgressBar && (
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrack}`}>
              <div className={`h-full rounded-full transition-all ${barFill}`} style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
      );
    }

    // Default: macro_gauge
    return (
      <div
        style={opacityStyle}
        onClick={() => onNavigateTab && onNavigateTab('wellness')}
        className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2.5 ${onNavigateTab ? 'cursor-pointer hover:border-[#FF650B]/50' : ''}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Flame className={`w-4 h-4 ${accentText}`} />
            <span className="text-xs font-bold">{widget.title}</span>
          </div>
          <span className={`text-xs font-bold tabular-numbers ${accentText}`}>
            {snapshot.calories.consumedKcal} / {snapshot.calories.goalKcal} kcal
          </span>
        </div>

        {widget.showProgressBar && (
          <div className={`w-full h-2 rounded-full overflow-hidden ${barTrack}`}>
            <div className={`h-full rounded-full transition-all ${barFill}`} style={{ width: `${pct}%` }} />
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-0.5 text-center">
          <div className={`p-1.5 rounded-lg border ${subSurface}`}>
            <div className={`text-[9px] uppercase font-bold ${mutedText}`}>Protein</div>
            <div className="text-xs font-bold tabular-numbers">{snapshot.calories.proteinG}g</div>
          </div>
          <div className={`p-1.5 rounded-lg border ${subSurface}`}>
            <div className={`text-[9px] uppercase font-bold ${mutedText}`}>Karb</div>
            <div className="text-xs font-bold tabular-numbers">{snapshot.calories.carbsG}g</div>
          </div>
          <div className={`p-1.5 rounded-lg border ${subSurface}`}>
            <div className={`text-[9px] uppercase font-bold ${mutedText}`}>Yağ</div>
            <div className="text-xs font-bold tabular-numbers">{snapshot.calories.fatG}g</div>
          </div>
        </div>
      </div>
    );
  }

  // Render Quotes Category
  if (widget.category === 'quotes') {
    if (widget.variant === 'daily_focus') {
      return (
        <div
          style={opacityStyle}
          className={`${radiusClass} ${getThemeClasses()} ${padClass} flex items-start gap-3`}
        >
          <div className={`w-8 h-8 rounded-xl border ${subSurface} flex items-center justify-center shrink-0 mt-0.5`}>
            <Quote className={`w-4 h-4 ${accentText}`} />
          </div>
          <div className="min-w-0 space-y-1">
            <div className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
              {widget.title}
            </div>
            <p className="text-xs font-semibold leading-snug italic">
              “{snapshot.quote.text}”
            </p>
            <div className={`text-[10px] font-medium ${mutedText}`}>
              — {snapshot.quote.author}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        style={opacityStyle}
        className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-2`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${accentText}`}>
            <Quote className="w-3.5 h-3.5" />
            {widget.title}
          </span>
        </div>
        <p className="text-xs sm:text-sm font-medium leading-relaxed italic">
          “{snapshot.quote.text}”
        </p>
        <div className={`text-[10px] font-semibold ${mutedText}`}>
          — {snapshot.quote.author}
        </div>
      </div>
    );
  }

  // Render News Category
  if (widget.category === 'news') {
    return (
      <div
        style={opacityStyle}
        className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-1.5`}
      >
        <div className="flex items-center gap-1.5">
          <Newspaper className={`w-3.5 h-3.5 ${accentText}`} />
          <span className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
            {widget.title}
          </span>
        </div>
        <div className="text-xs font-bold leading-snug">{snapshot.news.title}</div>
        <p className={`text-[11px] leading-relaxed line-clamp-2 ${mutedText}`}>
          {snapshot.news.summary}
        </p>
      </div>
    );
  }

  // Render Customizable Multi-Module Widget
  const modules = widget.customModules && widget.customModules.length > 0
    ? widget.customModules
    : ['workout', 'hydration', 'calories'];

  const calPct = Math.min(100, Math.round((snapshot.calories.consumedKcal / Math.max(1, snapshot.calories.goalKcal)) * 100));

  return (
    <div
      style={opacityStyle}
      className={`${radiusClass} ${getThemeClasses()} ${padClass} space-y-3`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-display italic uppercase tracking-wide flex items-center gap-1.5 ${accentText}`}>
          <Sparkles className="w-3.5 h-3.5" />
          {widget.title || 'Özel Pano'}
        </span>
        <span className={`text-[10px] uppercase font-bold ${mutedText}`}>
          {widget.placement === 'lock' ? 'Kilit Ekranı' : widget.placement === 'home' ? 'Ana Ekran' : 'Çoklu'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {modules.includes('workout') && (
          <div className={`p-2.5 rounded-xl border ${subSurface} flex items-center justify-between gap-2`}>
            <div className="min-w-0">
              <div className={`text-[10px] uppercase font-bold ${mutedText}`}>Antrenman</div>
              <div className="text-xs font-bold truncate">
                {snapshot.workout.todayDayName.split(':')[1]?.trim() || snapshot.workout.todayDayName}
              </div>
            </div>
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${accentText}`} />
          </div>
        )}

        {modules.includes('hydration') && (
          <div className={`p-2.5 rounded-xl border ${subSurface} space-y-1.5`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={`text-[10px] uppercase font-bold ${mutedText}`}>Su</div>
                <div className="text-xs font-bold tabular-numbers">
                  {snapshot.hydration.consumedMl} / {snapshot.hydration.goalMl} ml
                </div>
              </div>
              {onQuickWaterAdd ? (
                <button
                  type="button"
                  onClick={() => onQuickWaterAdd(250)}
                  className="px-2 py-1 rounded-lg bg-sky-500/20 text-sky-400 text-[10px] font-bold cursor-pointer"
                >
                  +250
                </button>
              ) : (
                <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
              )}
            </div>
            {widget.showProgressBar && (
              <div className={`w-full h-1 rounded-full overflow-hidden ${barTrack}`}>
                <div className="h-full bg-sky-400 rounded-full" style={{ width: `${Math.min(100, snapshot.hydration.pct)}%` }} />
              </div>
            )}
          </div>
        )}

        {modules.includes('calories') && (
          <div className={`p-2.5 rounded-xl border ${subSurface} space-y-1.5`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={`text-[10px] uppercase font-bold ${mutedText}`}>Kalori</div>
                <div className="text-xs font-bold tabular-numbers">
                  {snapshot.calories.consumedKcal} / {snapshot.calories.goalKcal} kcal
                </div>
              </div>
              <Flame className={`w-4 h-4 shrink-0 ${accentText}`} />
            </div>
            {widget.showProgressBar && (
              <div className={`w-full h-1 rounded-full overflow-hidden ${barTrack}`}>
                <div className={`h-full rounded-full ${barFill}`} style={{ width: `${calPct}%` }} />
              </div>
            )}
          </div>
        )}

        {modules.includes('macros') && (
          <div className={`p-2.5 rounded-xl border ${subSurface}`}>
            <div className={`text-[10px] uppercase font-bold ${mutedText}`}>Makrolar</div>
            <div className="text-xs font-bold tabular-numbers">
              P:{snapshot.calories.proteinG}g · K:{snapshot.calories.carbsG}g · Y:{snapshot.calories.fatG}g
            </div>
          </div>
        )}
      </div>

      {modules.includes('quote') && (
        <div className={`p-2.5 rounded-xl border ${subSurface} text-[11px] italic leading-snug`}>
          “{snapshot.quote.text}”
        </div>
      )}

      {modules.includes('news') && (
        <div className={`p-2.5 rounded-xl border ${subSurface} text-[11px]`}>
          <span className={`font-bold ${accentText}`}>Haber: </span>
          {snapshot.news.title}
        </div>
      )}
    </div>
  );
};
