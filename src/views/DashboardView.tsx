import React, { useState, useEffect } from 'react';
import {
  Play,
  Scale,
  Flame,
  Dumbbell,
  Plus,
  Droplets,
  LayoutGrid,
  Disc,
  Camera,
  ChevronRight
} from 'lucide-react';
import { ProgramVersion, WorkoutSession, ProgramDay, UserWidgetConfig } from '../types';
import { TabType } from '../components/Navbar';
import {
  getWorkoutSessions,
  getLatestBodyWeight,
  saveBodyMeasurement,
  getActiveWorkoutDraft,
  getUserWidgets,
  addHydrationEntry,
  getTodayDateStr
} from '../lib/storage';
import { calculateWeeklyCompletion, calculateSessionVolume } from '../lib/analytics';
import { buildWidgetSnapshot, syncWidgetSnapshotToBridge, WidgetSnapshotPayload } from '../lib/widgetBridge';
import { SportsScienceWidget } from '../components/SportsScienceWidget';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { TransformationCompareModal } from '../components/TransformationCompareModal';
import { WidgetRenderer } from '../components/WidgetRenderer';

interface DashboardViewProps {
  activeProgram: ProgramVersion;
  onStartWorkout: (day: ProgramDay) => void;
  onNavigateToTab: (tab: TabType) => void;
}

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
  const [newWeightInput, setNewWeightInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'upper' | 'lower'>('all');

  const [pinnedWidgets, setPinnedWidgets] = useState<UserWidgetConfig[]>(() =>
    getUserWidgets().filter(w => w.pinnedToDashboard)
  );
  const [snapshot, setSnapshot] = useState<WidgetSnapshotPayload>(() => buildWidgetSnapshot());

  useEffect(() => {
    const refreshWidgets = () => {
      setPinnedWidgets(getUserWidgets().filter(w => w.pinnedToDashboard));
      setSnapshot(buildWidgetSnapshot());
    };
    window.addEventListener('iron-journal-widget-sync', refreshWidgets);
    return () => window.removeEventListener('iron-journal-widget-sync', refreshWidgets);
  }, []);

  const handleQuickWater = (ml: number) => {
    addHydrationEntry(ml, getTodayDateStr());
    syncWidgetSnapshotToBridge();
    setSnapshot(buildWidgetSnapshot());
  };

  const now = new Date();
  const dayIndex = now.getDay();
  const programDayOrder = dayIndex === 0 ? 7 : dayIndex;
  const todayProgramDay =
    activeProgram.days.find(d => d.dayOrder === programDayOrder) || activeProgram.days[0];
  const isRestDay = todayProgramDay?.isRestDay ?? false;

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

  const trainingDays = activeProgram.days.filter(d => !d.isRestDay);
  const hasUpperOrLower = trainingDays.some(
    d => d.dayType.includes('upper') || d.dayType.includes('lower')
  );

  const filteredDays = trainingDays.filter(d => {
    if (selectedFilter === 'upper') return d.dayType.includes('upper');
    if (selectedFilter === 'lower') return d.dayType.includes('lower');
    return true;
  });

  const ratePct = weeklyStats.ratePct || 0;

  return (
    <div className="space-y-6 pb-40 max-w-5xl mx-auto">
      {/* Draft Resume Alert */}
      {activeDraft && activeDraft.status === 'draft' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[#FF650B]/40 text-[var(--text-main)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FF650B] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#FF650B] uppercase tracking-wider">
                Devam Eden Seans
              </div>
              <div className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                {activeDraft.dayName.split(':')[0]}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('workout')}
            className="px-5 py-2.5 min-h-[44px] bg-[#FF650B] hover:bg-[#E55500] text-white font-bold text-xs rounded-xl transition-all cursor-pointer active:scale-95 shadow-xs whitespace-nowrap"
          >
            Antrenmana Devam Et
          </button>
        </div>
      )}

      {/* Header: Date & Weight Quick Entry */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div>
          <span className="text-xs font-bold text-[#FF650B] uppercase tracking-wider block">
            {new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wider text-[var(--text-main)] mt-0.5">
            PERFORMANS ÖZETİ<span className="text-[#FF650B]">.</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowWeightModal(true)}
          className="btn-titanium-secondary px-4 py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer active:scale-95 flex items-center gap-2"
        >
          <Scale className="w-4 h-4 text-[#FF650B]" />
          <span className="tabular-numbers">{latestWeight ? `${latestWeight.weight} kg` : 'Tartı Gir'}</span>
          <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
        </button>
      </div>

      {/* Quick Power Tools Strip (Spacious 2x2 / 4-col Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setShowPlateModal(true)}
          className="titanium-card p-3.5 sm:p-4 min-h-[56px] rounded-2xl flex items-center gap-3 hover:border-[#FF650B]/40 cursor-pointer active:scale-95 transition-all group shadow-2xs text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FF650B]/10 text-[#FF650B] flex items-center justify-center shrink-0 border border-[#FF650B]/20">
            <Disc className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[var(--text-main)] group-hover:text-[#FF650B] block truncate">
              Plaka Hesapla
            </span>
            <span className="text-[10px] text-[var(--text-muted)] block truncate">Barbell dağılımı</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowTransformationModal(true)}
          className="titanium-card p-3.5 sm:p-4 min-h-[56px] rounded-2xl flex items-center gap-3 hover:border-[#FF650B]/40 cursor-pointer active:scale-95 transition-all group shadow-2xs text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F59B38]/10 text-[#F59B38] flex items-center justify-center shrink-0 border border-[#F59B38]/20">
            <Camera className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[var(--text-main)] group-hover:text-[#FF650B] block truncate">
              Form Albümü
            </span>
            <span className="text-[10px] text-[var(--text-muted)] block truncate">Gelişim fotoğrafları</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToTab('wellness')}
          className="titanium-card p-3.5 sm:p-4 min-h-[56px] rounded-2xl flex items-center gap-3 hover:border-[#FF650B]/40 cursor-pointer active:scale-95 transition-all group shadow-2xs text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-[#299B68]/12 text-[#299B68] dark:text-[#36B878] flex items-center justify-center shrink-0 border border-[#299B68]/25">
            <Droplets className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[var(--text-main)] group-hover:text-[#FF650B] block truncate">
              Su & Kalori
            </span>
            <span className="text-[10px] text-[var(--text-muted)] tabular-numbers block truncate">
              {snapshot.hydration.consumedMl} ml · {snapshot.calories.consumedKcal} kcal
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToTab('widgets')}
          className="titanium-card p-3.5 sm:p-4 min-h-[56px] rounded-2xl flex items-center gap-3 hover:border-[#FF650B]/40 cursor-pointer active:scale-95 transition-all group shadow-2xs text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] text-[#FF650B] flex items-center justify-center shrink-0 border border-[var(--border-subtle)]">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[var(--text-main)] group-hover:text-[#FF650B] block truncate">
              Widget Ayarları
            </span>
            <span className="text-[10px] text-[var(--text-muted)] block truncate">Önizle & özelleştir</span>
          </div>
        </button>
      </div>

      {/* Top Cards: Arc Gauge & Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Elevated Glowing Arc Progress Gauge */}
        <div className="titanium-card p-5 sm:p-6 rounded-2xl flex flex-col justify-between shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
            <span className="font-semibold text-[var(--text-main)]">Haftalık Tamamlama</span>
            <span className="tabular-numbers px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] font-bold">
              {weeklyStats.completedThisWeek} / {weeklyStats.totalPlannedThisWeek} Seans
            </span>
          </div>

          <div className="flex flex-col items-center justify-center my-4">
            <div className="relative w-44 h-24 flex items-end justify-center">
              <svg className="w-44 h-24 overflow-visible" viewBox="0 0 140 80">
                <defs>
                  <linearGradient id="dashboardArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FF650B" />
                    <stop offset="70%" stopColor="#F59B38" />
                    <stop offset="100%" stopColor="#FF650B" />
                  </linearGradient>
                  <filter id="dashboardArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#FF650B" floodOpacity="0.4" />
                  </filter>
                </defs>
                <path
                  d="M 15 72 A 55 55 0 0 1 125 72"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                  className="text-[var(--border-subtle)] opacity-70"
                />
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
                <span className="text-4xl font-display italic text-[var(--text-main)] tracking-tight tabular-numbers">
                  %{ratePct}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${ratePct >= 100 ? 'bg-[#299B68]' : 'bg-[#FF650B] animate-pulse'}`} />
                  <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider font-body">Hedef</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center text-xs font-body">
            {ratePct >= 100 ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#299B68]/10 text-[#299B68] dark:text-[#36B878] border border-[#299B68]/25 font-bold shadow-2xs">
                Tebrikler! Haftalık hedefin tamamlandı.
              </span>
            ) : (
              <span className="text-[var(--text-secondary)]">
                {Math.max(0, weeklyStats.totalPlannedThisWeek - weeklyStats.completedThisWeek)} antrenman daha planlandı
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Dual Stat Tiles */}
        <div className="grid grid-rows-2 gap-3 font-body">
          <div className="titanium-card p-5 rounded-2xl flex items-center justify-between shadow-2xs hover:border-[#FF650B]/30 transition-all">
            <div>
              <div className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider">Son Seans Hacmi</div>
              <div className="text-2xl sm:text-3xl font-display italic text-[var(--text-main)] mt-0.5 tabular-numbers">
                {lastVolume > 0 ? `${lastVolume.toLocaleString('tr-TR')} kg` : '0 kg'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-medium">
                {lastSession ? lastSession.dayName.split(':')[0] : 'Kayıt bulunamadı'}
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#FF650B]/10 text-[#FF650B] flex items-center justify-center border border-[#FF650B]/20 shadow-2xs shrink-0">
              <Flame className="w-5 h-5" />
            </div>
          </div>

          <div className="titanium-card p-5 rounded-2xl flex items-center justify-between shadow-2xs hover:border-[#FF650B]/30 transition-all">
            <div>
              <div className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider">Vücut Ağırlığı</div>
              <div className="text-2xl sm:text-3xl font-display italic text-[var(--text-main)] mt-0.5 tabular-numbers">
                {latestWeight ? `${latestWeight.weight} kg` : '-- kg'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-medium">
                {latestWeight ? latestWeight.date : 'Henüz tartı girilmedi'}
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] flex items-center justify-center border border-[var(--border-subtle)] shadow-2xs shrink-0">
              <Scale className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Live Pinned Widgets Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl tracking-wide text-[var(--text-main)]">
              CANLI WIDGETLARINIZ<span className="text-[#FF650B]">.</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Su, kalori, antrenman ve motivasyon widgetlarınızı özelleştirip ana/kilit ekranı için senkronize edin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('widgets')}
            className="btn-titanium-secondary px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>Widget Ayarları</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {pinnedWidgets.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {pinnedWidgets.map(widget => (
              <WidgetRenderer
                key={widget.id}
                widget={widget}
                snapshot={snapshot}
                onQuickWaterAdd={handleQuickWater}
                onStartTodayWorkout={() => {
                  if (todayProgramDay && !todayProgramDay.isRestDay) {
                    onStartWorkout(todayProgramDay);
                  } else {
                    onNavigateToTab('workout');
                  }
                }}
                onNavigateTab={onNavigateToTab}
              />
            ))}
          </div>
        ) : (
          <div className="titanium-card p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[var(--text-secondary)]">
              Ana sayfanıza sabitlenmiş widget bulunmuyor. Widget Ayarlarından su, kalori, antrenman veya söz widgetları seçip sabitleyebilirsiniz.
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('widgets')}
              className="btn-titanium-primary px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Widget Ayarlarını Aç
            </button>
          </div>
        )}
      </div>

      {/* Today's Workout Hero Banner */}
      {todayProgramDay && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] shadow-lg relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-[#FF650B]/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold text-[#FF650B] uppercase tracking-wider">
                {isRestDay ? 'Dinlenme Günü' : 'Günün Planı'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide mt-1">
                {todayProgramDay.dayName.split(':')[1]?.trim() || todayProgramDay.dayName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xl">
                {todayProgramDay.targetMuscles}
              </p>
            </div>

            {!isRestDay ? (
              <button
                type="button"
                onClick={() => onStartWorkout(todayProgramDay)}
                className="px-6 py-3.5 min-h-[46px] rounded-xl btn-titanium-primary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-md"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Antrenmana Başla</span>
              </button>
            ) : (
              <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] px-4 py-3 rounded-xl border border-[var(--border-subtle)] font-medium">
                Bugün aktif toparlanma ve dinlenme günü
              </div>
            )}
          </div>
        </div>
      )}

      {/* 10-Minute Scientific Sports & Hypertrophy Research Digest */}
      <SportsScienceWidget />

      {/* Week Timeline Strip */}
      <div className="titanium-card p-5 rounded-2xl space-y-3 shadow-md">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--text-main)]">Haftalık Takvim</span>
          <span className="text-[var(--text-secondary)] font-medium truncate max-w-[200px]">
            {activeProgram.versionName}
          </span>
        </div>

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
                      ? 'bg-gradient-to-br from-[#FF650B] to-[#F59B38] text-white font-bold shadow-xs border-[#FF650B]/40'
                      : d.isToday
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-main)] font-black ring-2 ring-[#FF650B] border-[#FF650B]/60 shadow-md'
                      : isRest
                      ? 'bg-[var(--bg-elevated)]/60 text-[var(--text-muted)] border-[var(--border-subtle)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  <span className="text-xs font-bold tabular-numbers">
                    {d.isCompleted ? '✓' : isRest ? 'R' : d.dateStr.split('-')[2]}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    d.isToday ? 'text-[#FF650B] font-black' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {d.dayName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workouts List Section */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl tracking-wide text-[var(--text-main)]">
            PROGRAM GÜNLERİ<span className="text-[#FF650B]">.</span>
          </h2>
          <span className="text-xs text-[var(--text-secondary)] font-medium">
            {trainingDays.length} Antrenman Günü
          </span>
        </div>

        {hasUpperOrLower && (
          <div className="inline-flex p-1 bg-[var(--bg-elevated)] rounded-xl gap-1 border border-[var(--border-subtle)] shadow-xs">
            {[
              { id: 'all', label: 'Tüm Günler' },
              { id: 'upper', label: 'Upper' },
              { id: 'lower', label: 'Lower' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedFilter(tab.id as any)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedFilter === tab.id
                    ? 'bg-[var(--bg-card)] text-[#FF650B] shadow-xs font-bold border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredDays.map(day => {
            const isToday = day.id === todayProgramDay?.id;
            const coverPhoto =
              WORKOUT_COVER_PHOTOS[day.dayType] ||
              '/src/assets/images/incline_db_press_1792766805960.jpg';

            return (
              <div
                key={day.id}
                className="p-4 sm:p-5 rounded-2xl titanium-card hover:border-[#FF650B]/40 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={coverPhoto}
                    alt={day.dayName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)] shadow-xs"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      <span>{day.targetMuscles.split(',')[0]}</span>
                      {isToday && (
                        <>
                          <span className="mx-1.5 text-[var(--border-strong)]">·</span>
                          <span className="font-bold text-[#FF650B]">Bugün</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)] mt-0.5 truncate">
                      {day.dayName.split(':')[1]?.trim() || day.dayName}
                    </h3>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-numbers">
                      {day.exercises.length} egzersiz · {day.exercises.reduce((s, e) => s + e.targetSets, 0)} set
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartWorkout(day)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl btn-titanium-primary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-xs shrink-0"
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
          <div className="bg-[var(--bg-card)] w-full max-w-sm rounded-2xl p-6 shadow-xl border border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg tracking-wide text-[var(--text-main)]">
                VÜCUT AĞIRLIĞI KAYDET<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowWeightModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm font-semibold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveWeight} className="space-y-4">
              <div>
                <label className="text-xs text-[var(--text-secondary)] font-medium">Ağırlık (kg)</label>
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
                    className="w-full px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B] tabular-numbers"
                  />
                  <span className="absolute right-4 top-3.5 text-xs text-[var(--text-muted)] font-medium">kg</span>
                </div>
                {weightError && (
                  <p className="text-[11px] text-[#D94E4E] font-medium mt-1.5">{weightError}</p>
                )}
              </div>

              <div className="flex items-center gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowWeightModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl text-xs font-bold btn-titanium-primary cursor-pointer shadow-xs"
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
    </div>
  );
};

