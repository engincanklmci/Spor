import React, { useState, useMemo } from 'react';
import {
  Droplets,
  Flame,
  Plus,
  Minus,
  Trash2,
  Settings,
  Utensils,
  Sparkles,
  Check,
  X,
  Bell,
  Coffee,
  Sun,
  Moon,
  Dumbbell
} from 'lucide-react';
import {
  HydrationDayLog,
  HydrationSettings,
  CalorieDayLog,
  CalorieGoals,
  MealType
} from '../types';
import {
  getTodayDateStr,
  getHydrationForDate,
  getHydrationSettings,
  saveHydrationSettings,
  addHydrationEntry,
  removeHydrationEntry,
  getCalorieLogForDate,
  getCalorieGoals,
  saveCalorieGoals,
  addCalorieEntry,
  removeCalorieEntry,
  getWorkoutSessions
} from '../lib/storage';

const QUICK_FOOD_PRESETS: Array<{
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}> = [
  { name: 'Yulaf (80g) + 3 Yumurta', mealType: 'breakfast', calories: 510, proteinG: 29, carbsG: 54, fatG: 18 },
  { name: 'Tavuk Göğsü (200g) + Pirinç Pilavı', mealType: 'lunch', calories: 560, proteinG: 48, carbsG: 68, fatG: 8 },
  { name: 'Whey Protein Shake (1 Ölçek)', mealType: 'pre_post', calories: 130, proteinG: 25, carbsG: 3, fatG: 2 },
  { name: 'Izgara Somon (180g) + Salata', mealType: 'dinner', calories: 470, proteinG: 38, carbsG: 12, fatG: 28 },
  { name: 'Ton Balıklı Sandviç / Salata', mealType: 'lunch', calories: 380, proteinG: 34, carbsG: 35, fatG: 10 },
  { name: 'Muz + 25g Çiğ Badem', mealType: 'snack', calories: 255, proteinG: 6, carbsG: 30, fatG: 13 }
];

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Kahvaltı',
  lunch: 'Öğle',
  dinner: 'Akşam',
  snack: 'Ara Öğün',
  pre_post: 'Antrenman Önü/Sonrası'
};

export const WellnessView: React.FC = () => {
  const todayStr = getTodayDateStr();
  const [hydrationDay, setHydrationDay] = useState<HydrationDayLog>(() => getHydrationForDate(todayStr));
  const [hydSettings, setHydSettings] = useState<HydrationSettings>(() => getHydrationSettings());
  const [customWaterMl, setCustomWaterMl] = useState('300');

  const [calorieDay, setCalorieDay] = useState<CalorieDayLog>(() => getCalorieLogForDate(todayStr));
  const [calGoals, setCalGoals] = useState<CalorieGoals>(() => getCalorieGoals());

  // Custom Food Entry Form
  const [foodName, setFoodName] = useState('');
  const [foodMealType, setFoodMealType] = useState<MealType>('lunch');
  const [foodKcal, setFoodKcal] = useState('');
  const [foodProtein, setFoodProtein] = useState('');
  const [foodCarbs, setFoodCarbs] = useState('');
  const [foodFat, setFoodFat] = useState('');

  // Goal Modals
  const [showHydGoalModal, setShowHydGoalModal] = useState(false);
  const [showCalGoalModal, setShowCalGoalModal] = useState(false);

  const todayBurnedKcal = useMemo(() => {
    const sessions = getWorkoutSessions();
    return sessions
      .filter(s => s.status === 'completed' && s.sessionDate === todayStr)
      .reduce((sum, s) => sum + (typeof s.caloriesBurned === 'number' ? s.caloriesBurned : 0), 0);
  }, [todayStr]);

  // Water metrics
  const waterTotalMl = hydrationDay.entries.reduce((sum, e) => sum + e.amountMl, 0);
  const waterGoalMl = hydSettings.dailyGoalMl || 3000;
  const waterPct = Math.min(100, Math.round((waterTotalMl / waterGoalMl) * 100));

  // Calorie metrics
  const consumedKcal = calorieDay.entries.reduce((sum, e) => sum + e.calories, 0);
  const consumedProtein = calorieDay.entries.reduce((sum, e) => sum + e.proteinG, 0);
  const consumedCarbs = calorieDay.entries.reduce((sum, e) => sum + e.carbsG, 0);
  const consumedFat = calorieDay.entries.reduce((sum, e) => sum + e.fatG, 0);

  const effectiveKcalGoal = calGoals.includeWorkoutBurn
    ? calGoals.dailyKcal + todayBurnedKcal
    : calGoals.dailyKcal;
  const remainingKcal = effectiveKcalGoal - consumedKcal;
  const calPct = Math.min(100, Math.round((consumedKcal / Math.max(1, effectiveKcalGoal)) * 100));

  const handleAddWater = (ml: number) => {
    if (ml <= 0) return;
    const updated = addHydrationEntry(ml, todayStr);
    setHydrationDay(updated);
  };

  const handleRemoveWater = (id: string) => {
    const updated = removeHydrationEntry(id, todayStr);
    setHydrationDay(updated);
  };

  const handleSaveHydSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveHydrationSettings(hydSettings);
    setHydrationDay(getHydrationForDate(todayStr));
    setShowHydGoalModal(false);
  };

  const handleAddCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const kcalNum = parseInt(foodKcal, 10);
    if (!foodName.trim() || isNaN(kcalNum) || kcalNum <= 0) return;

    const updated = addCalorieEntry(
      {
        name: foodName.trim(),
        mealType: foodMealType,
        calories: kcalNum,
        proteinG: parseInt(foodProtein, 10) || 0,
        carbsG: parseInt(foodCarbs, 10) || 0,
        fatG: parseInt(foodFat, 10) || 0
      },
      todayStr
    );
    setCalorieDay(updated);
    setFoodName('');
    setFoodKcal('');
    setFoodProtein('');
    setFoodCarbs('');
    setFoodFat('');
  };

  const handleQuickPresetAdd = (preset: (typeof QUICK_FOOD_PRESETS)[number]) => {
    const updated = addCalorieEntry(preset, todayStr);
    setCalorieDay(updated);
  };

  const handleRemoveMeal = (id: string) => {
    const updated = removeCalorieEntry(id, todayStr);
    setCalorieDay(updated);
  };

  const handleSaveCalGoals = (e: React.FormEvent) => {
    e.preventDefault();
    saveCalorieGoals(calGoals);
    setShowCalGoalModal(false);
  };

  return (
    <div className="space-y-6 pb-44 max-w-5xl mx-auto font-body">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] font-bold text-[#FF650B] uppercase tracking-widest">
            HİDRASYON & BESLENME KONTROLÜ
          </span>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)] mt-0.5">
            SU & KALORİ TAKİBİ<span className="text-[#FF650B]">.</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Günlük su tüketiminizi, kalori dengenizi ve makro hedeflerinizi ferah bir ekrandan yönetin.
          </p>
        </div>
      </div>

      {/* Main 2-Column Spacious Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: HYDRATION (5 cols) */}
        <div className="lg:col-span-5 titanium-card p-5 sm:p-6 space-y-5 shadow-md">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center border border-sky-500/25">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl italic uppercase text-[var(--text-main)]">
                  SU TAKİBİ.
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Hatırlatma: {hydSettings.reminderEnabled ? `Her ${hydSettings.reminderIntervalMinutes} dk` : 'Kapalı'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHydGoalModal(true)}
              className="btn-titanium-secondary px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#FF650B]" />
              <span>Hedef</span>
            </button>
          </div>

          {/* Water Ring & Big Metric */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Bugün İçilen
              </span>
              <div className="font-display text-4xl italic text-[var(--text-main)] mt-1 tabular-numbers">
                {(waterTotalMl / 1000).toFixed(2)} <span className="text-lg text-sky-500">L</span>
              </div>
              <span className="text-xs text-[var(--text-secondary)] tabular-numbers">
                Hedef: {(waterGoalMl / 1000).toFixed(1)} L ({Math.max(0, waterGoalMl - waterTotalMl)} ml kaldı)
              </span>
            </div>

            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-[var(--border-subtle)]"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={163.36}
                  strokeDashoffset={163.36 - (163.36 * waterPct) / 100}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-sm font-black tabular-numbers text-[var(--text-main)]">
                %{waterPct}
              </span>
            </div>
          </div>

          {/* Quick Add Water Presets (Minimum 44px touch targets) */}
          <div className="space-y-2.5">
            <span className="text-xs font-bold text-[var(--text-secondary)] block">
              Hızlı Su Ekle
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
              {[
                { label: '+200 ml (Bardak)', amount: 200 },
                { label: '+330 ml (Kutu)', amount: 330 },
                { label: '+500 ml (Şişe)', amount: 500 },
                { label: '+1000 ml (1 Litre)', amount: 1000 }
              ].map(preset => (
                <button
                  key={preset.amount}
                  type="button"
                  onClick={() => handleAddWater(preset.amount)}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            {/* Custom Water Input */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min="50"
                max="3000"
                step="50"
                value={customWaterMl}
                onChange={e => setCustomWaterMl(e.target.value)}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm font-bold text-[var(--text-main)] tabular-numbers focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                placeholder="Özel ml (örn: 400)"
              />
              <button
                type="button"
                onClick={() => handleAddWater(parseInt(customWaterMl, 10) || 250)}
                className="min-h-[44px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold cursor-pointer whitespace-nowrap active:scale-95 transition-all"
              >
                + Özel Ekle
              </button>
            </div>
          </div>

          {/* Today's Water Timeline */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-main)]">Bugünkü Kayıtlar</span>
              <span className="text-[var(--text-muted)] tabular-numbers">{hydrationDay.entries.length} kayıt</span>
            </div>

            {hydrationDay.entries.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                Henüz bugün su eklenmedi. Yukarıdaki butonlarla hemen başlayın.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {hydrationDay.entries.map(entry => (
                  <div
                    key={entry.id}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Droplets className="w-3.5 h-3.5 text-sky-400" />
                      <span className="font-bold tabular-numbers text-[var(--text-main)]">
                        +{entry.amountMl} ml
                      </span>
                      <span className="text-[var(--text-muted)] tabular-numbers">· {entry.time}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveWater(entry.id)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#D94E4E] hover:bg-[#D94E4E]/10 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CALORIE & MACRO TRACKER (7 cols) */}
        <div className="lg:col-span-7 titanium-card p-5 sm:p-6 space-y-5 shadow-md">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF650B]/15 text-[#FF650B] flex items-center justify-center border border-[#FF650B]/25">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl italic uppercase text-[var(--text-main)]">
                  KALORİ & MAKRO HESABI.
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Hedef: {effectiveKcalGoal.toLocaleString('tr-TR')} kcal {todayBurnedKcal > 0 && calGoals.includeWorkoutBurn ? `(+${todayBurnedKcal} kcal antrenman)` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCalGoalModal(true)}
              className="btn-titanium-secondary px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#FF650B]" />
              <span>Hedefler</span>
            </button>
          </div>

          {/* Calorie Summary & Macro Progress Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Kalan Kalori
                </span>
                <span className="text-xs font-bold text-[#FF650B] tabular-numbers">%{calPct}</span>
              </div>
              <div className={`font-display text-4xl italic tabular-numbers ${remainingKcal < 0 ? 'text-[#D94E4E]' : 'text-[var(--text-main)]'}`}>
                {remainingKcal.toLocaleString('tr-TR')} <span className="text-base text-[#FF650B]">kcal</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    remainingKcal < 0 ? 'bg-[#D94E4E]' : 'bg-gradient-to-r from-[#FF650B] to-[#F59B38]'
                  }`}
                  style={{ width: `${calPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-numbers">
                <span>Alınan: <strong className="text-[var(--text-main)]">{consumedKcal}</strong> kcal</span>
                <span>Hedef: <strong className="text-[var(--text-main)]">{effectiveKcalGoal}</strong> kcal</span>
              </div>
            </div>

            {/* 3 Macro Bars */}
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
              {[
                { label: 'Protein', val: consumedProtein, goal: calGoals.proteinG, color: 'bg-[#FF650B]' },
                { label: 'Karbonhidrat', val: consumedCarbs, goal: calGoals.carbsG, color: 'bg-[#F59B38]' },
                { label: 'Sağlıklı Yağ', val: consumedFat, goal: calGoals.fatG, color: 'bg-[#299B68]' }
              ].map(m => {
                const mPct = Math.min(100, Math.round((m.val / Math.max(1, m.goal)) * 100));
                return (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-main)]">{m.label}</span>
                      <span className="tabular-numbers text-[var(--text-secondary)] font-bold">
                        {m.val}g <span className="font-normal text-[var(--text-muted)]">/ {m.goal}g</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                      <div className={`h-full rounded-full ${m.color} transition-all`} style={{ width: `${mPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Meal Templates */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-[var(--text-secondary)] block">
              Tek Dokunuşla Öğün Ekle
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_FOOD_PRESETS.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleQuickPresetAdd(p)}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:border-[#FF650B]/50 border border-[var(--border-subtle)] text-left flex items-center justify-between gap-2 cursor-pointer transition-all active:scale-[0.98]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-main)] truncate">{p.name}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] tabular-numbers mt-0.5">
                      {p.calories} kcal · P:{p.proteinG}g · K:{p.carbsG}g · Y:{p.fatG}g
                    </div>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[#FF650B]/15 text-[#FF650B] flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Meal Entry Form */}
          <form
            onSubmit={handleAddCustomMeal}
            className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3"
          >
            <div className="text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5 text-[#FF650B]" />
              <span>Özel Öğün / Besin Ekle</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Besin adı (örn: Köfte + Salata)"
                value={foodName}
                onChange={e => setFoodName(e.target.value)}
                required
                className="sm:col-span-2 min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]/40"
              />
              <select
                value={foodMealType}
                onChange={e => setFoodMealType(e.target.value as MealType)}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-main)] focus:outline-none"
              >
                {Object.entries(MEAL_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1">Kalori (kcal) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="450"
                  value={foodKcal}
                  onChange={e => setFoodKcal(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]/40"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1">Protein (g)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="35"
                  value={foodProtein}
                  onChange={e => setFoodProtein(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1">Karb (g)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="45"
                  value={foodCarbs}
                  onChange={e => setFoodCarbs(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1">Yağ (g)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="12"
                  value={foodFat}
                  onChange={e => setFoodFat(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-titanium-primary px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                + Öğüne Kaydet
              </button>
            </div>
          </form>

          {/* Today's Food Log */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-main)]">Bugün Eklenen Öğünler</span>
              <span className="text-[var(--text-muted)] tabular-numbers">{calorieDay.entries.length} öğün</span>
            </div>

            {calorieDay.entries.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                Henüz öğün kaydı girilmedi. Hızlı öğünlerden veya özel formdan ekleyebilirsiniz.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {calorieDay.entries.map(entry => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--text-main)] truncate">{entry.name}</span>
                        <span className="text-[10px] font-semibold text-[#FF650B]">
                          {MEAL_LABELS[entry.mealType]}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] tabular-numbers mt-0.5">
                        {entry.calories} kcal · P:{entry.proteinG}g · K:{entry.carbsG}g · Y:{entry.fatG}g · {entry.time}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMeal(entry.id)}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[#D94E4E] hover:bg-[#D94E4E]/10 cursor-pointer shrink-0"
                      title="Öğünü Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hydration Goal & Reminder Settings Modal */}
      {showHydGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm titanium-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="font-display text-lg uppercase text-[var(--text-main)]">
                SU HEDEFİ & HATIRLATICI<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowHydGoalModal(false)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHydSettings} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">
                  Günlük Su Hedefi (ml)
                </label>
                <input
                  type="number"
                  min="1000"
                  max="8000"
                  step="250"
                  value={hydSettings.dailyGoalMl}
                  onChange={e => setHydSettings({ ...hydSettings, dailyGoalMl: parseInt(e.target.value, 10) || 3000 })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] tabular-numbers"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">
                  Hatırlatma Aralığı
                </label>
                <select
                  value={hydSettings.reminderIntervalMinutes}
                  onChange={e => setHydSettings({ ...hydSettings, reminderIntervalMinutes: parseInt(e.target.value, 10) })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                >
                  <option value={45}>Her 45 dakikada bir</option>
                  <option value={60}>Her 1 saatte bir</option>
                  <option value={90}>Her 90 dakikada bir</option>
                  <option value={120}>Her 2 saatte bir</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hydSettings.reminderEnabled}
                  onChange={e => setHydSettings({ ...hydSettings, reminderEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#FF650B]"
                />
                <span className="font-semibold text-[var(--text-main)]">Su içme bildirimleri aktif olsun</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHydGoalModal(false)}
                  className="btn-titanium-secondary px-4 py-2 rounded-xl text-xs cursor-pointer"
                >
                  İptal
                </button>
                <button type="submit" className="btn-titanium-primary px-5 py-2 rounded-xl text-xs cursor-pointer">
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Calorie & Macro Goals Modal */}
      {showCalGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md titanium-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="font-display text-lg uppercase text-[var(--text-main)]">
                KALORİ & MAKRO HEDEFLERİ<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCalGoalModal(false)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCalGoals} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Günlük Kalori (kcal)</label>
                  <input
                    type="number"
                    min="1000"
                    max="7000"
                    value={calGoals.dailyKcal}
                    onChange={e => setCalGoals({ ...calGoals, dailyKcal: parseInt(e.target.value, 10) || 2500 })}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold tabular-numbers text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min="30"
                    max="400"
                    value={calGoals.proteinG}
                    onChange={e => setCalGoals({ ...calGoals, proteinG: parseInt(e.target.value, 10) || 160 })}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold tabular-numbers text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Karbonhidrat (g)</label>
                  <input
                    type="number"
                    min="20"
                    max="800"
                    value={calGoals.carbsG}
                    onChange={e => setCalGoals({ ...calGoals, carbsG: parseInt(e.target.value, 10) || 280 })}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold tabular-numbers text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Yağ (g)</label>
                  <input
                    type="number"
                    min="20"
                    max="250"
                    value={calGoals.fatG}
                    onChange={e => setCalGoals({ ...calGoals, fatG: parseInt(e.target.value, 10) || 70 })}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold tabular-numbers text-[var(--text-main)]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={calGoals.includeWorkoutBurn}
                  onChange={e => setCalGoals({ ...calGoals, includeWorkoutBurn: e.target.checked })}
                  className="w-4 h-4 accent-[#FF650B]"
                />
                <span className="font-semibold text-[var(--text-main)]">
                  Antrenmanda yakılan kaloriyi günlük bütçeye ekle
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCalGoalModal(false)}
                  className="btn-titanium-secondary px-4 py-2 rounded-xl text-xs cursor-pointer"
                >
                  İptal
                </button>
                <button type="submit" className="btn-titanium-primary px-5 py-2 rounded-xl text-xs cursor-pointer">
                  Hedefleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
