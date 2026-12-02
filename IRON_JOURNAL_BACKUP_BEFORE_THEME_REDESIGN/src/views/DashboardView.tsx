import React, { useState } from 'react';
import {
  Play,
  Scale,
  Flame,
  Dumbbell,
  Plus,
  ArrowRight,
  TrendingUp,
  Calendar,
  Activity,
  CheckCircle2,
  Edit2,
  Disc,
  Camera,
  Watch
} from 'lucide-react';
import { ProgramVersion, WorkoutSession, ProgramDay } from '../types';
import {
  getWorkoutSessions,
  getLatestBodyWeight,
  saveBodyMeasurement,
  getActiveWorkoutDraft,
  saveProgramVersion
} from '../lib/storage';
import { calculateWeeklyCompletion, calculateSessionVolume } from '../lib/analytics';
import { SportsScienceWidget } from '../components/SportsScienceWidget';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { TransformationCompareModal } from '../components/TransformationCompareModal';
import { BluetoothWatchModal } from '../components/BluetoothWatchModal';

interface DashboardViewProps {
  activeProgram: ProgramVersion;
  onStartWorkout: (day: ProgramDay) => void;
  onNavigateToTab: (tab: 'dashboard' | 'program' | 'workout' | 'progress' | 'archive') => void;
}

// Authentic AI-generated bodybuilding photography for each training split
const WORKOUT_COVER_PHOTOS: Record<string, string> = {
  upper_a: '/src/assets/images/incline_db_press_1792766805960.jpg',
  lower_a: '/src/assets/images/romanian_deadlift_rdl_1792766807353.jpg',
  upper_b: '/src/assets/images/lat_pulldown_form_1792766806192.jpg',
  lower_b: '/src/assets/images/barbell_squat_form_1792766806941.jpg',
  rest: '/src/assets/images/dumbbell_lateral_raise_1792766807720.jpg'
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeProgram,
  onStartWorkout,
  onNavigateToTab
}) => {
  const sessions = getWorkoutSessions();
  const [latestWeight, setLatestWeight] = useState(() => getLatestBodyWeight());
  const activeDraft = getActiveWorkoutDraft();
  const weeklyStats = calculateWeeklyCompletion(sessions);

  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showPlateModal, setShowPlateModal] = useState(false);
  const [showTransformationModal, setShowTransformationModal] = useState(false);
  const [showBluetoothModal, setShowBluetoothModal] = useState(false);
  const [newWeightInput, setNewWeightInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'upper' | 'lower'>('all');

  const now = new Date();
  const dayIndex = now.getDay();
  const programDayOrder = dayIndex === 0 ? 7 : dayIndex;
  const todayProgramDay =
    activeProgram.days.find(d => d.dayOrder === programDayOrder) || activeProgram.days[0];
  const isRestDay = todayProgramDay.isRestDay;

  // Last completed workout
  const completedSessions = sessions.filter(s => s.status === 'completed');
  const lastSession: WorkoutSession | undefined = completedSessions[0];
  const lastVolume = lastSession ? calculateSessionVolume(lastSession) : 0;

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    setWeightError(null);
    const normalized = newWeightInput.replace(',', '.').trim();
    const weight = parseFloat(normalized);
    if (isNaN(weight) || weight < 20 || weight > 300) {
      setWeightError('Lütfen geçerli bir ağırlık girin (örn: 78.5)');
      return;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    saveBodyMeasurement({
      id: `bm-${Date.now()}`,
      measurementDate: todayStr,
      weightKg: weight,
      createdAt: new Date().toISOString()
    });
    setLatestWeight({ date: todayStr, weight });
    setShowWeightModal(false);
    setNewWeightInput('');
  };

  const filteredDays = activeProgram.days.filter(d => {
    if (d.isRestDay) return false;
    if (selectedFilter === 'upper') return d.dayType.includes('upper');
    if (selectedFilter === 'lower') return d.dayType.includes('lower');
    return true;
  });

  const ratePct = weeklyStats.ratePct || 0;

  return (
    <div className="space-y-6 pb-44 max-w-2xl mx-auto">
      {/* Draft Resume Alert */}
      {activeDraft && activeDraft.status === 'draft' && (
        <div className="p-4 rounded-2xl bg-neutral-900 dark:bg-[#18181B] border border-neutral-800 dark:border-neutral-700 text-white flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                Devam Eden Seans
              </div>
              <div className="text-sm font-semibold text-white">{activeDraft.dayName.split(':')[0]}</div>
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab('workout')}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs rounded-xl transition-all cursor-pointer active:scale-95"
          >
            Devam Et
          </button>
        </div>
      )}

      {/* Header: Date & Quick Actions */}
      <div className="flex items-baseline justify-between pt-1">
        <div>
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            {new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(now)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Performans Özeti
          </h1>
        </div>

        <button
          onClick={() => setShowWeightModal(true)}
          className="btn-liquid-secondary px-3.5 py-2 rounded-2xl text-xs font-semibold cursor-pointer active:scale-95 flex items-center gap-2"
        >
          <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span className="tabular-numbers">{latestWeight ? `${latestWeight.weight} kg` : 'Tartı Gir'}</span>
          <Plus className="w-3.5 h-3.5 text-zinc-400" />
        </button>
      </div>

      {/* Quick Power Tools Bar (Plaka, Form, QCY Saat) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setShowPlateModal(true)}
          className="liquid-glass p-3 rounded-2xl flex items-center justify-center gap-2 hover:border-emerald-500/40 cursor-pointer active:scale-95 transition-all group shadow-2xs"
        >
          <div className="w-7 h-7 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20">
            <Disc className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-emerald-500 truncate">
            Plaka Hesapla
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowTransformationModal(true)}
          className="liquid-glass p-3 rounded-2xl flex items-center justify-center gap-2 hover:border-emerald-500/40 cursor-pointer active:scale-95 transition-all group shadow-2xs"
        >
          <div className="w-7 h-7 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <Camera className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-emerald-500 truncate">
            Form Albümü
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowBluetoothModal(true)}
          className="liquid-glass p-3 rounded-2xl flex items-center justify-center gap-2 hover:border-emerald-500/40 cursor-pointer active:scale-95 transition-all group shadow-2xs"
        >
          <div className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
            <Watch className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-emerald-500 truncate">
            QCY / Saat
          </span>
        </button>
      </div>

      {/* Top Cards: Arc Gauge & Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Elevated Glowing Arc Progress Gauge */}
        <div className="liquid-glass p-5 rounded-3xl flex flex-col justify-between shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-medium">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">Haftalık Tamamlama</span>
            <span className="tabular-numbers px-2.5 py-0.5 rounded-lg bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 font-bold">
              {weeklyStats.completedThisWeek} / {weeklyStats.totalPlannedThisWeek} Seans
            </span>
          </div>

          <div className="flex flex-col items-center justify-center my-3">
            <div className="relative w-44 h-24 flex items-end justify-center">
              <svg className="w-44 h-24 overflow-visible" viewBox="0 0 140 80">
                <defs>
                  <linearGradient id="dashboardArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="50%" stopColor="#059669" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                  <filter id="dashboardArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#10B981" floodOpacity="0.45" />
                  </filter>
                </defs>
                {/* Background arc track */}
                <path
                  d="M 15 72 A 55 55 0 0 1 125 72"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                  className="text-zinc-200/70 dark:text-zinc-800/80"
                />
                {/* Active progress arc with luminous gradient and glow */}
                <path
                  d="M 15 72 A 55 55 0 0 1 125 72"
                  fill="none"
                  stroke="url(#dashboardArcGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="173"
                  strokeDashoffset={173 - (173 * Math.min(100, Math.max(0, ratePct))) / 100}
                  filter="url(#dashboardArcGlow)"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute bottom-1 flex flex-col items-center">
                <span className="text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight tabular-numbers">
                  %{ratePct}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${ratePct >= 100 ? 'bg-emerald-400' : 'bg-emerald-500 animate-pulse'}`} />
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">Hedef</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center text-xs">
            {ratePct >= 100 ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-bold shadow-2xs">
                ✨ Tebrikler! Haftalık hedefin tamamlandı.
              </span>
            ) : (
              <span className="text-zinc-500 dark:text-zinc-400">
                {weeklyStats.totalPlannedThisWeek - weeklyStats.completedThisWeek} antrenman daha planlandı
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Dual Stat Tiles */}
        <div className="grid grid-rows-2 gap-3">
          {/* Tile 1: Last Workout Volume */}
          <div className="liquid-glass p-4.5 rounded-3xl flex items-center justify-between shadow-2xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Son Seans Hacmi</div>
              <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-numbers">
                {lastVolume > 0 ? `${lastVolume.toLocaleString('tr-TR')} kg` : '0 kg'}
              </div>
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 font-medium">
                {lastSession ? lastSession.dayName.split(':')[0] : 'Kayıt bulunamadı'}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shadow-2xs">
              <Flame className="w-5 h-5" />
            </div>
          </div>

          {/* Tile 2: Body Weight */}
          <div className="liquid-glass p-4.5 rounded-3xl flex items-center justify-between shadow-2xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Vücut Ağırlığı</div>
              <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-numbers">
                {latestWeight ? `${latestWeight.weight} kg` : '-- kg'}
              </div>
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 font-medium">
                {latestWeight ? latestWeight.date : 'Henüz tartı girilmedi'}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center border border-zinc-200/80 dark:border-white/10 shadow-2xs">
              <Scale className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* 10-Minute Scientific Sports & Hypertrophy Research Digest */}
      <SportsScienceWidget />

      {/* Week Timeline Strip */}
      <div className="liquid-glass p-5 rounded-3xl space-y-3 shadow-md">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-zinc-900 dark:text-zinc-100">Haftalık Takvim</span>
          <span className="text-zinc-500 dark:text-zinc-400 font-medium">Hypertrophy Plan</span>
        </div>

        {/* 7 Days Row */}
        <div className="grid grid-cols-7 gap-2 items-center pt-1">
          {weeklyStats.weekDates.map((d, i) => {
            const dayOrder = i + 1;
            const programDay = activeProgram.days.find(p => p.dayOrder === dayOrder);
            const isRest = programDay?.isRestDay ?? false;

            return (
              <div key={d.dateStr} className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-full h-12 rounded-xl transition-all flex flex-col items-center justify-center border ${
                    d.isCompleted
                      ? 'bg-gradient-to-br from-emerald-600 to-emerald-700 text-white font-bold shadow-xs border-emerald-500/40'
                      : d.isToday
                      ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-zinc-100 font-bold ring-2 ring-emerald-500 border-emerald-500/50 shadow-md'
                      : isRest
                      ? 'bg-zinc-100/70 dark:bg-zinc-800/40 text-zinc-400 border-zinc-200/40 dark:border-white/5'
                      : 'bg-zinc-50 dark:bg-zinc-800/20 text-zinc-600 dark:text-zinc-400 border-zinc-200/60 dark:border-white/5'
                  }`}
                >
                  <span className="text-xs font-bold tabular-numbers">
                    {d.isCompleted ? '✓' : isRest ? 'R' : d.dateStr.split('-')[2]}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    d.isToday
                      ? 'text-emerald-600 dark:text-emerald-400 font-black'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {d.dayName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Workout Hero Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 dark:from-[#111520] dark:via-[#131926] dark:to-[#0b0e17] border border-white/10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
              {isRestDay ? 'Dinlenme Günü' : 'Günün Planı'}
            </div>
            <h2 className="text-xl sm:text-2xl font-black mt-1 tracking-tight">
              {todayProgramDay.dayName.split(':')[1]?.trim() || todayProgramDay.dayName}
            </h2>
            <p className="text-xs text-zinc-300 mt-1 max-w-md">
              {todayProgramDay.targetMuscles}
            </p>
          </div>

          {!isRestDay ? (
            <button
              type="button"
              onClick={() => onStartWorkout(todayProgramDay)}
              className="px-6 py-3.5 rounded-2xl btn-liquid-primary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Antrenmana Başla</span>
            </button>
          ) : (
            <div className="text-xs text-zinc-400 bg-white/5 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10">
              Bugün aktif toparlanma ve dinlenme günü
            </div>
          )}
        </div>
      </div>

      {/* Workouts List Section */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Program Günleri
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">4 Günlük Split</span>
        </div>

        {/* Filter Segmented Control */}
        <div className="inline-flex p-1 bg-zinc-100 dark:bg-white/5 rounded-2xl gap-1 border border-zinc-200/80 dark:border-white/10 shadow-xs">
          {[
            { id: 'all', label: 'Tüm Günler' },
            { id: 'upper', label: 'Upper' },
            { id: 'lower', label: 'Lower' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                selectedFilter === tab.id
                  ? 'bg-white text-zinc-900 dark:bg-emerald-500/25 dark:text-emerald-400 shadow-xs font-bold border border-zinc-200/90 dark:border-emerald-500/40'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Workout Cards */}
        <div className="space-y-3">
          {filteredDays.map(day => {
            const isToday = day.id === todayProgramDay.id;
            const coverPhoto =
              WORKOUT_COVER_PHOTOS[day.dayType] ||
              '/src/assets/images/incline_db_press_1792766805960.jpg';

            return (
              <div
                key={day.id}
                className="p-4 sm:p-5 rounded-3xl liquid-glass hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={coverPhoto}
                    alt={day.dayName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/60 dark:border-white/10 shadow-xs"
                    loading="lazy"
                  />
                  <div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{day.targetMuscles.split(',')[0]}</span>
                      {isToday && (
                        <>
                          <span className="mx-1.5 text-zinc-300 dark:text-zinc-600">·</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Bugün</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      {day.dayName.split(':')[1]?.trim() || day.dayName}
                    </h3>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-numbers">
                      {day.exercises.length} egzersiz · {day.exercises.reduce((s, e) => s + e.targetSets, 0)} set · ~60 dk
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartWorkout(day)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl btn-liquid-primary font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Başla</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Body Weight Input Modal */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15181F] w-full max-w-sm rounded-2xl p-6 shadow-xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Vücut Ağırlığı Kaydet
              </h3>
              <button
                onClick={() => setShowWeightModal(false)}
                className="text-zinc-400 hover:text-zinc-600 text-sm font-semibold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveWeight} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Ağırlık (kg)</label>
                <div className="relative mt-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="örn: 82.5 veya 82,5"
                    value={newWeightInput}
                    onChange={e => {
                      setNewWeightInput(e.target.value);
                      if (weightError) setWeightError(null);
                    }}
                    autoFocus
                    className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-numbers"
                  />
                  <span className="absolute right-4 top-3 text-xs text-zinc-400 font-medium">kg</span>
                </div>
                {weightError && (
                  <p className="text-[11px] text-rose-500 font-medium mt-1.5">{weightError}</p>
                )}
              </div>

              <div className="flex items-center gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowWeightModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-xs"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Plate Calculator Modal */}
      {showPlateModal && (
        <PlateCalculatorModal
          isOpen={showPlateModal}
          onClose={() => setShowPlateModal(false)}
          initialWeight={latestWeight?.weight || 60}
        />
      )}

      {/* Transformation Form Albümü Modal */}
      {showTransformationModal && (
        <TransformationCompareModal
          isOpen={showTransformationModal}
          onClose={() => setShowTransformationModal(false)}
          latestWeight={latestWeight?.weight || ''}
        />
      )}

      {/* Bluetooth & QCY Watch Modal */}
      {showBluetoothModal && (
        <BluetoothWatchModal
          isOpen={showBluetoothModal}
          onClose={() => setShowBluetoothModal(false)}
          bodyWeightKg={latestWeight?.weight || 80}
        />
      )}
    </div>
  );
};
