import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Timer,
  CheckCircle2,
  X,
  Dumbbell,
  Clock,
  RotateCcw,
  Save,
  Info,
  Youtube,
  AlertCircle,
  Sliders,
  Flame,
  Scale,
  Sparkles,
  Disc,
  Watch,
  Zap
} from 'lucide-react';
import { triggerCelebrationConfetti } from '../lib/confetti';
import {
  WorkoutSession,
  WorkoutExerciseRecord,
  WorkoutSetRecord,
  ProgramDay,
  ProgramVersion,
  RirValue,
  BodyMeasurement
} from '../types';
import {
  saveWorkoutSession,
  saveActiveWorkoutDraft,
  clearActiveWorkoutDraft,
  getPreviousExercisePerformance,
  saveBodyMeasurement,
  getLatestBodyWeight
} from '../lib/storage';
import {
  calculateSessionVolume,
  countCompletedSets,
  compareExerciseWithPrevious
} from '../lib/analytics';
import { RestTimerFloating } from '../components/RestTimerFloating';
import { NumberScrollModal } from '../components/NumberScrollModal';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { BluetoothWatchModal } from '../components/BluetoothWatchModal';
import { calculateOverloadRecommendation } from '../lib/overloadEngine';
import { EXERCISE_LIBRARY } from '../data/canonicalProgram';

interface WorkoutViewProps {
  activeSession: WorkoutSession | null;
  activeProgram: ProgramVersion;
  onSessionUpdated: (session: WorkoutSession | null) => void;
  onWorkoutCompleted: (session: WorkoutSession) => void;
  onStartDaySession: (day: ProgramDay) => void;
}

interface ActiveScrollPickerState {
  isOpen: boolean;
  exIndex: number;
  setIndex: number;
  field: 'weightKg' | 'reps';
  title: string;
  subtitle: string;
  unit: 'kg' | 'tekrar';
  min: number;
  max: number;
  step: number;
  value: number | '';
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  activeSession,
  activeProgram,
  onSessionUpdated,
  onWorkoutCompleted,
  onStartDaySession
}) => {
  const [session, setSession] = useState<WorkoutSession | null>(activeSession);
  const [expandedExercises, setExpandedExercises] = useState<Record<string, boolean>>({});
  const [activeTimerSeconds, setActiveTimerSeconds] = useState<number | null>(null);
  const [showTimer, setShowTimer] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  // Smartwatch Calories & Bodyweight state
  const [caloriesBurnedInput, setCaloriesBurnedInput] = useState<string>(() =>
    activeSession?.caloriesBurned !== undefined && activeSession?.caloriesBurned !== ''
      ? String(activeSession.caloriesBurned)
      : ''
  );
  const [bodyWeightInput, setBodyWeightInput] = useState<string>(() => {
    if (activeSession?.bodyWeightKg !== undefined && activeSession?.bodyWeightKg !== '') {
      return String(activeSession.bodyWeightKg);
    }
    const latest = getLatestBodyWeight();
    return latest ? String(latest.weight) : '';
  });

  // Modal 0-200 Scroll / Slider Picker State
  const [scrollPicker, setScrollPicker] = useState<ActiveScrollPickerState>({
    isOpen: false,
    exIndex: 0,
    setIndex: 0,
    field: 'weightKg',
    title: '',
    subtitle: '',
    unit: 'kg',
    min: 0,
    max: 200,
    step: 0.5,
    value: 0
  });

  // Plate Calculator Modal State
  const [plateCalcModal, setPlateCalcModal] = useState<{
    isOpen: boolean;
    weight: number;
    targetSet: { exIndex: number; setIndex: number } | null;
  }>({
    isOpen: false,
    weight: 60,
    targetSet: null
  });

  // Bluetooth & QCY Watch Modal State
  const [showBluetoothModal, setShowBluetoothModal] = useState(false);

  // Session ID ref to PREVENT wiping expanded state during user typing!
  const lastSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeSession) {
      setSession(null);
      lastSessionIdRef.current = null;
      return;
    }

    // Only reset expanded state if this is a genuinely NEW or DIFFERENT session
    if (activeSession.id !== lastSessionIdRef.current) {
      lastSessionIdRef.current = activeSession.id;
      setSession(activeSession);

      const initialMap: Record<string, boolean> = {};
      activeSession.exercises.forEach((e, idx) => {
        initialMap[e.id] = idx === 0 || idx === 1;
      });
      setExpandedExercises(initialMap);

      if (activeSession.caloriesBurned !== undefined && activeSession.caloriesBurned !== '') {
        setCaloriesBurnedInput(String(activeSession.caloriesBurned));
      }
      if (activeSession.bodyWeightKg !== undefined && activeSession.bodyWeightKg !== '') {
        setBodyWeightInput(String(activeSession.bodyWeightKg));
      }
    }
  }, [activeSession]);

  // Synchronous immediate save to local device storage without collapsing accordions
  const persistSessionDirectly = (updatedSession: WorkoutSession) => {
    setSession(updatedSession);
    saveActiveWorkoutDraft(updatedSession);
    onSessionUpdated(updatedSession);
  };

  const toggleExpand = (exId: string) => {
    setExpandedExercises(prev => ({ ...prev, [exId]: !prev[exId] }));
  };

  const handleUpdateSet = (
    exIndex: number,
    setIndex: number,
    field: keyof WorkoutSetRecord,
    value: any
  ) => {
    if (!session) return;
    const updatedExercises = [...session.exercises];
    const targetEx = { ...updatedExercises[exIndex] };
    const targetSets = [...targetEx.sets];
    targetSets[setIndex] = { ...targetSets[setIndex], [field]: value };

    targetEx.sets = targetSets;
    updatedExercises[exIndex] = targetEx;
    persistSessionDirectly({ ...session, exercises: updatedExercises });
  };

  const handleNudgeSet = (
    exIndex: number,
    setIndex: number,
    field: 'weightKg' | 'reps',
    delta: number
  ) => {
    if (!session) return;
    const currentVal = session.exercises[exIndex]?.sets[setIndex]?.[field];
    const numericCurrent = typeof currentVal === 'number' && !isNaN(currentVal) ? currentVal : 0;
    const nextVal = Math.max(0, Math.round((numericCurrent + delta) * 10) / 10);
    handleUpdateSet(exIndex, setIndex, field, nextVal === 0 ? '' : nextVal);
  };

  const openScrollPickerForSet = (
    exIndex: number,
    setIndex: number,
    field: 'weightKg' | 'reps'
  ) => {
    if (!session) return;
    const ex = session.exercises[exIndex];
    const set = ex.sets[setIndex];
    const currentValue = set[field];

    setScrollPicker({
      isOpen: true,
      exIndex,
      setIndex,
      field,
      title: field === 'weightKg' ? 'Ağırlık Kaydır / Yaz' : 'Tekrar Sayısı Kaydır / Yaz',
      subtitle: `${ex.name} · Set ${set.setIndex}`,
      unit: field === 'weightKg' ? 'kg' : 'tekrar',
      min: 0,
      max: field === 'weightKg' ? 200 : 100,
      step: field === 'weightKg' ? 0.5 : 1,
      value: currentValue
    });
  };

  const handleConfirmScrollPicker = (val: number | '') => {
    handleUpdateSet(scrollPicker.exIndex, scrollPicker.setIndex, scrollPicker.field, val);
  };

  const handleCaloriesChange = (valStr: string) => {
    setCaloriesBurnedInput(valStr);
    if (!session) return;
    const parsed = valStr.trim() === '' ? '' : parseInt(valStr, 10);
    const updated = {
      ...session,
      caloriesBurned: isNaN(parsed as number) ? '' : (parsed as number | '')
    };
    persistSessionDirectly(updated);
  };

  const handleBodyWeightChange = (valStr: string) => {
    setBodyWeightInput(valStr);
    if (!session) return;
    const parsed = valStr.trim() === '' ? '' : parseFloat(valStr);
    const updated = {
      ...session,
      bodyWeightKg: isNaN(parsed as number) ? '' : (parsed as number | '')
    };
    persistSessionDirectly(updated);
  };

  const handleManualSave = () => {
    if (!session) return;
    saveActiveWorkoutDraft(session);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleAddSet = (exIndex: number) => {
    if (!session) return;
    const updatedExercises = [...session.exercises];
    const targetEx = { ...updatedExercises[exIndex] };
    const lastSet = targetEx.sets[targetEx.sets.length - 1];

    const newSet: WorkoutSetRecord = {
      id: `set-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      setIndex: targetEx.sets.length + 1,
      weightKg: lastSet?.weightKg ?? '',
      reps: lastSet?.reps ?? '',
      targetRir: lastSet?.targetRir || '1-2',
      actualRir: '',
      isCompleted: false
    };

    targetEx.sets = [...targetEx.sets, newSet];
    updatedExercises[exIndex] = targetEx;
    persistSessionDirectly({ ...session, exercises: updatedExercises });
  };

  const handleDeleteSet = (exIndex: number, setIdx: number) => {
    if (!session) return;
    const updatedExercises = [...session.exercises];
    const targetEx = { ...updatedExercises[exIndex] };
    if (targetEx.sets.length <= 1) return;

    targetEx.sets = targetEx.sets.filter((_, i) => i !== setIdx).map((s, idx) => ({
      ...s,
      setIndex: idx + 1
    }));
    updatedExercises[exIndex] = targetEx;
    persistSessionDirectly({ ...session, exercises: updatedExercises });
  };

  const handleResetWorkout = () => {
    clearActiveWorkoutDraft();
    setSession(null);
    onSessionUpdated(null);
    setShowResetConfirm(false);
  };

  const handleFinishWorkout = () => {
    if (!session) return;
    const completedSets = countCompletedSets(session);
    if (completedSets === 0) {
      setValidationNotice('Lütfen en az bir seti tamamlayıp yeşil tik ikonuna basarak onaylayın.');
      setTimeout(() => setValidationNotice(null), 4000);
      return;
    }

    const startTimeMs = new Date(session.startTime).getTime();
    const durationSeconds = Math.max(60, Math.round((Date.now() - startTimeMs) / 1000));

    // Parse latest calories and bodyweight
    const parsedCalories = caloriesBurnedInput.trim() !== '' ? parseInt(caloriesBurnedInput, 10) : '';
    const parsedWeight = bodyWeightInput.trim() !== '' ? parseFloat(bodyWeightInput) : '';

    const finishedSession: WorkoutSession = {
      ...session,
      status: 'completed',
      endTime: new Date().toISOString(),
      durationSeconds,
      caloriesBurned: isNaN(parsedCalories as number) ? '' : (parsedCalories as number | ''),
      bodyWeightKg: isNaN(parsedWeight as number) ? '' : (parsedWeight as number | '')
    };

    // Save body measurement if weight was entered
    if (typeof parsedWeight === 'number' && !isNaN(parsedWeight) && parsedWeight > 0) {
      const measurementRecord: BodyMeasurement = {
        id: `meas-${Date.now()}`,
        measurementDate: finishedSession.sessionDate,
        weightKg: parsedWeight,
        notes: `Antrenman seansı ile otomatik kaydedildi (${finishedSession.dayName})`,
        createdAt: new Date().toISOString()
      };
      saveBodyMeasurement(measurementRecord);
    }

    saveWorkoutSession(finishedSession);
    clearActiveWorkoutDraft();
    triggerCelebrationConfetti();
    setSession(finishedSession);
    setShowFinishModal(true);
  };

  // Helper to retrieve target rep range for an exercise
  const getExerciseRepRange = (exercise: WorkoutExerciseRecord): string => {
    if (exercise.repRange) return exercise.repRange;
    for (const day of activeProgram.days) {
      const found = day.exercises.find(
        e => e.id === exercise.exerciseTemplateId || e.name.toLowerCase() === exercise.name.toLowerCase()
      );
      if (found?.repRange) return found.repRange;
    }
    const libFound = EXERCISE_LIBRARY.find(
      e => e.id === exercise.exerciseTemplateId || e.name.toLowerCase() === exercise.name.toLowerCase()
    );
    if (libFound?.repRange) return libFound.repRange;
    return '8–12';
  };

  // If no active session, show clean workout selection screen
  if (!session) {
    return (
      <div className="space-y-6 pb-44 max-w-2xl mx-auto">
        <div className="pt-1">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Antrenman Kaydı
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Antrenmana Başla
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Programınızdaki günlerden birini seçin, setlerinizi doğrudan bu cihaza kaydedin.
          </p>
        </div>

        <div className="space-y-3">
          {activeProgram.days
            .filter(d => !d.isRestDay)
            .map(day => (
              <div
                key={day.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#15181F] border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {day.targetMuscles}
                  </div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {day.dayName}
                  </h3>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-numbers">
                    {day.exercises.length} egzersiz · {day.exercises.reduce((s, e) => s + e.targetSets, 0)} set
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartDaySession(day)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  Seansı Başlat
                </button>
              </div>
            ))}
        </div>
      </div>
    );
  }

  const totalVolume = calculateSessionVolume(session);
  const completedSetsCount = countCompletedSets(session);
  const totalSetsCount = session.exercises.reduce((sum, e) => sum + e.sets.length, 0);

  return (
    <div className="space-y-5 pb-52 max-w-2xl mx-auto">
      {/* Sticky Top Status Bar (Responsive, Never Cuts Off Finish Button) */}
      <div className="sticky top-16 z-20 py-3 px-3.5 sm:px-5 rounded-3xl liquid-glass shadow-md flex items-center justify-between gap-2 transition-all">
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 truncate max-w-[140px] sm:max-w-xs">
            {session.dayName.split(':')[1]?.trim() || session.dayName}
          </h2>
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-numbers">
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {completedSetsCount}/{totalSetsCount} Set
            </span>
            <span>·</span>
            <span>{totalVolume.toLocaleString('tr-TR')} kg</span>
          </div>
        </div>

        {validationNotice && (
          <div className="absolute top-full left-0 right-0 mt-2 p-3 rounded-2xl bg-rose-50/95 dark:bg-rose-950/90 backdrop-blur-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 shadow-lg z-30 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{validationNotice}</span>
          </div>
        )}

        {/* Action Buttons: Kaydet, Sıfırla, Bitir */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Explicit Sıfırla (Reset) Button */}
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="p-2 sm:px-3 sm:py-2 text-xs text-zinc-500 hover:text-rose-500 dark:text-zinc-400 dark:hover:text-rose-400 font-semibold transition-all cursor-pointer rounded-2xl hover:bg-zinc-100/80 dark:hover:bg-white/5 active:scale-95 flex items-center gap-1"
            title="Antrenmanı Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sıfırla</span>
          </button>

          {/* Explicit Kaydet (Save) Button */}
          <button
            type="button"
            onClick={handleManualSave}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-2xl transition-all cursor-pointer ${
              savedFeedback
                ? 'bg-emerald-500 text-white shadow-md'
                : 'btn-liquid-secondary'
            }`}
            title="Lokal Olarak Cihaza Kaydet"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savedFeedback ? 'Kaydedildi' : 'Kaydet'}</span>
          </button>

          {/* Highly Prominent Bitir (Finish) Button in Top Bar */}
          <button
            type="button"
            onClick={handleFinishWorkout}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-2xl btn-liquid-primary font-extrabold text-xs cursor-pointer whitespace-nowrap shadow-md"
            title="Antrenmanı Tamamla ve Bitir"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.3]" />
            <span>Bitir</span>
          </button>
        </div>
      </div>

      {/* Smartwatch Metrics Card (Calories Burned & Bodyweight Tracking) */}
      <div className="p-5 rounded-3xl liquid-glass shadow-md space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-500/15 dark:bg-orange-500/25 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-xs">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-zinc-900 dark:text-white tracking-tight">
                Akıllı Saat & Seans Metrikleri
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Saatinizdeki aktif kaloriyi ve bugünkü kilonuzu kaydedin
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* Active Calories Input */}
          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-black/20 border border-white/60 dark:border-white/5 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-4 h-4 text-orange-500 shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-200 block truncate">
                  Harcanan Kalori
                </span>
                <span className="text-[10px] text-zinc-400">QCY / Akıllı Saat</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowBluetoothModal(true)}
                className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/25 transition-all cursor-pointer"
                title="QCY & Bluetooth Saat Eşleme (Canlı Nabız / Kalori)"
              >
                <Watch className="w-3.5 h-3.5" />
              </button>

              <input
                type="number"
                step="10"
                min="0"
                max="3000"
                placeholder="450"
                value={caloriesBurnedInput}
                onChange={e => handleCaloriesChange(e.target.value)}
                className="w-16 text-center text-xs font-black bg-white dark:bg-zinc-800/90 border border-zinc-200 dark:border-zinc-700 rounded-xl py-1.5 text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-numbers shadow-2xs"
              />
              <span className="text-xs font-bold text-zinc-400">kcal</span>
            </div>
          </div>

          {/* Session Bodyweight Input */}
          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-black/20 border border-white/60 dark:border-white/5 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Scale className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-200 block truncate">
                  Vücut Ağırlığı
                </span>
                <span className="text-[10px] text-zinc-400">Günün Kilosu</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <input
                type="number"
                step="0.1"
                min="30"
                max="250"
                placeholder="80.0"
                value={bodyWeightInput}
                onChange={e => handleBodyWeightChange(e.target.value)}
                className="w-16 text-center text-xs font-black bg-white dark:bg-zinc-800/90 border border-zinc-200 dark:border-zinc-700 rounded-xl py-1.5 text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-numbers shadow-2xs"
              />
              <span className="text-xs font-bold text-zinc-400">kg</span>
            </div>
          </div>
        </div>
      </div>

      {/* Exercises Cards */}
      <div className="space-y-4">
        {session.exercises.map((exercise, exIndex) => {
          const isExpanded = expandedExercises[exercise.id] ?? false;
          const previousPerformance = getPreviousExercisePerformance(exercise.name, session.id);
          const comparison = compareExerciseWithPrevious(exercise, previousPerformance);
          const completedExSets = exercise.sets.filter(s => s.isCompleted).length;
          const isAllCompleted = completedExSets === exercise.sets.length && exercise.sets.length > 0;
          const targetRepRange = getExerciseRepRange(exercise);

          const libraryExercise = EXERCISE_LIBRARY.find(
            e => e.id === exercise.exerciseTemplateId || e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim()
          );
          const displayImageUrl = (exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images'))
            ? exercise.imageUrl
            : (libraryExercise?.imageUrl || exercise.imageUrl);

          return (
            <div
              key={exercise.id}
              className={`rounded-3xl border transition-all duration-200 overflow-hidden ${
                isAllCompleted
                  ? 'liquid-glass border-emerald-500/40 ring-1 ring-emerald-500/30 shadow-md'
                  : 'liquid-glass hover:border-zinc-300 dark:hover:border-zinc-700 shadow-sm'
              }`}
            >
              {/* Card Header */}
              <div
                onClick={() => toggleExpand(exercise.id)}
                className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <div className="flex items-center gap-3">
                  {displayImageUrl ? (
                    <img
                      src={displayImageUrl}
                      alt={exercise.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-zinc-200 dark:border-zinc-700/80 shadow-xs"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isAllCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {isAllCompleted ? '✓' : exIndex + 1}
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                      {exercise.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-numbers">
                      <span>{exercise.sets.length} Set</span>
                      <span>·</span>
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">{targetRepRange} Tekrar</span>
                      <span>·</span>
                      <span>{exercise.restSeconds} sn Dinlenme</span>
                      {comparison.hasPrevious && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium hidden sm:inline">
                          (Önceki: {comparison.prevMaxWeight}kg × {comparison.prevMaxReps})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* YouTube Tutorial Link */}
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' form execution tutorial')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    title={`${exercise.name} YouTube form videosunu izle`}
                    aria-label="YouTube Form Videosu"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>

                  {/* Timer button (User taps ONLY if they want rest timer) */}
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setActiveTimerSeconds(exercise.restSeconds);
                      setShowTimer(true);
                    }}
                    className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
                    title="Sayacı Başlat (İsteğe Bağlı)"
                  >
                    <Timer className="w-4 h-4" />
                  </button>
                  <div className="text-zinc-400">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Expanded Card Body */}
              {isExpanded && (
                <div className="px-3 sm:px-4 pb-5 pt-1 space-y-3 border-t border-zinc-100 dark:border-zinc-800/80">
                  {/* Progressive Overload Smart Suggestion Engine */}
                  {(() => {
                    const prevWeight = comparison.prevMaxWeight || 0;
                    const prevReps = comparison.prevMaxReps || 0;
                    const prevRir =
                      previousPerformance?.exercise.sets.find(s => s.isCompleted)?.actualRir ?? '';

                    const overloadRec = calculateOverloadRecommendation(
                      exercise.name,
                      targetRepRange,
                      exercise.sets[0]?.targetRir || '2',
                      prevWeight,
                      prevReps,
                      prevRir
                    );

                    if (!overloadRec) return null;

                    return (
                      <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                            <Zap className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                                Overload Hedefi:
                              </span>
                              <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-numbers">
                                {overloadRec.targetWeightKg} kg × {overloadRec.repRangeLabel}
                              </span>
                              {overloadRec.strategy === 'weight' && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                  +{overloadRec.predictedVolumeGainPct}% Hacim
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                              {overloadRec.reason}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const targetIdx = exercise.sets.findIndex(s => !s.isCompleted);
                            const applyIdx = targetIdx >= 0 ? targetIdx : 0;
                            handleUpdateSet(exIndex, applyIdx, 'weightKg', overloadRec.targetWeightKg);
                            handleUpdateSet(
                              exIndex,
                              applyIdx,
                              'reps',
                              typeof overloadRec.targetReps === 'number' ? overloadRec.targetReps : 10
                            );
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 self-start sm:self-auto cursor-pointer shadow-2xs transition-all active:scale-95 whitespace-nowrap"
                          title="Bu hedefi ilk tamamlanmamış sete aktar"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Sete Uygula</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* Subtle 1-line form cue */}
                  {exercise.formCues && (
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-2 border border-zinc-200/60 dark:border-zinc-800/60">
                      <Info className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{exercise.formCues}</span>
                    </div>
                  )}

                  {/* Clean Spacious Set Rows with Stepper, Slider and Direct Inputs */}
                  <div className="space-y-2.5">
                    {exercise.sets.map((set, setIdx) => (
                      <div
                        key={set.id}
                        className={`p-3 rounded-2xl border transition-all flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 ${
                          set.isCompleted
                            ? 'bg-emerald-500/[0.05] dark:bg-emerald-500/[0.07] border-emerald-500/35'
                            : 'bg-zinc-50/70 dark:bg-zinc-900/40 border-zinc-200/80 dark:border-zinc-800/80'
                        }`}
                      >
                        {/* Set badge & Target RIR + Reps */}
                        <div className="flex items-center gap-2.5 min-w-[120px]">
                          <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800/90 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center font-bold text-xs text-zinc-900 dark:text-zinc-100 tabular-numbers shrink-0 shadow-2xs">
                            {set.setIndex}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-numbers leading-tight">
                              Hedef: {set.targetRir} RIR
                            </span>
                            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-numbers leading-tight mt-0.5">
                              {targetRepRange} tekrar
                            </span>
                          </div>
                        </div>

                        {/* Interactive Weight (kg) & Reps Controls (Direct Type + Steppers + Slider 0-200) */}
                        <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
                          {/* Weight (kg) Control */}
                          <div className="flex items-center gap-0.5 bg-white dark:bg-[#15181F] border border-zinc-200 dark:border-zinc-700/80 p-1 rounded-xl shadow-2xs">
                            <button
                              type="button"
                              onClick={() => handleNudgeSet(exIndex, setIdx, 'weightKg', -2.5)}
                              className="w-6 h-7 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                              title="-2.5 kg"
                            >
                              -
                            </button>

                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="300"
                              placeholder="0"
                              value={set.weightKg}
                              onChange={e => {
                                const val = e.target.value;
                                if (val === '') {
                                  handleUpdateSet(exIndex, setIdx, 'weightKg', '');
                                } else {
                                  const parsed = parseFloat(val);
                                  handleUpdateSet(exIndex, setIdx, 'weightKg', isNaN(parsed) ? '' : parsed);
                                }
                              }}
                              className="w-12 text-center text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none tabular-numbers bg-transparent"
                            />
                            <span className="text-[11px] text-zinc-400 font-medium mr-1">kg</span>

                            <button
                              type="button"
                              onClick={() => handleNudgeSet(exIndex, setIdx, 'weightKg', 2.5)}
                              className="w-6 h-7 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                              title="+2.5 kg"
                            >
                              +
                            </button>

                            {/* Open 0-200 Slider / Scroll Wheel */}
                            <button
                              type="button"
                              onClick={() => openScrollPickerForSet(exIndex, setIdx, 'weightKg')}
                              className="p-1 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer ml-0.5"
                              title="0-200 Ağırlık Kaydırıcı (Scroll / Slider)"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                            </button>

                            {/* Open Olympic Barbell Plate Calculator */}
                            <button
                              type="button"
                              onClick={() => {
                                const numericW = typeof set.weightKg === 'number' ? set.weightKg : 60;
                                setPlateCalcModal({
                                  isOpen: true,
                                  weight: numericW > 0 ? numericW : 60,
                                  targetSet: { exIndex, setIndex: setIdx }
                                });
                              }}
                              className="p-1 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                              title="Plaka Hesaplayıcı (Hangi olimpik plakaları takacağını gör)"
                            >
                              <Disc className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-zinc-400 font-bold text-xs">×</span>

                          {/* Reps Control */}
                          <div className="flex items-center gap-0.5 bg-white dark:bg-[#15181F] border border-zinc-200 dark:border-zinc-700/80 p-1 rounded-xl shadow-2xs">
                            <button
                              type="button"
                              onClick={() => handleNudgeSet(exIndex, setIdx, 'reps', -1)}
                              className="w-6 h-7 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                              title="-1 tekrar"
                            >
                              -
                            </button>

                            <input
                              type="number"
                              min="0"
                              max="150"
                              placeholder="0"
                              value={set.reps}
                              onChange={e => {
                                const val = e.target.value;
                                if (val === '') {
                                  handleUpdateSet(exIndex, setIdx, 'reps', '');
                                } else {
                                  const parsed = parseInt(val, 10);
                                  handleUpdateSet(exIndex, setIdx, 'reps', isNaN(parsed) ? '' : parsed);
                                }
                              }}
                              className="w-10 text-center text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none tabular-numbers bg-transparent"
                            />
                            <span className="text-[11px] text-zinc-400 font-medium mr-1">tkr</span>

                            <button
                              type="button"
                              onClick={() => handleNudgeSet(exIndex, setIdx, 'reps', 1)}
                              className="w-6 h-7 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                              title="+1 tekrar"
                            >
                              +
                            </button>

                            {/* Open 0-100 Slider / Scroll Wheel */}
                            <button
                              type="button"
                              onClick={() => openScrollPickerForSet(exIndex, setIdx, 'reps')}
                              className="p-1 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer ml-0.5"
                              title="Tekrar Kaydırıcı (Scroll / Slider)"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* RIR Selection & Completion */}
                        <div className="flex items-center justify-between md:justify-end gap-2 pt-1 md:pt-0">
                          {/* RIR selector */}
                          <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200/80 dark:border-zinc-700/70">
                            <span className="text-[10px] text-zinc-400 px-1 font-semibold">RIR:</span>
                            {([0, 1, 2, 3, '4+'] as RirValue[]).map(val => (
                              <button
                                key={String(val)}
                                type="button"
                                onClick={() => handleUpdateSet(exIndex, setIdx, 'actualRir', val)}
                                className={`w-6 h-7 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                  set.actualRir === val
                                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-white/60 dark:hover:bg-zinc-700/60'
                                }`}
                              >
                                {val}
                              </button>
                            ))}
                          </div>

                          {/* 44px Checkmark trigger */}
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSet(exIndex, setIdx, 'isCompleted', !set.isCompleted)
                            }
                            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                              set.isCompleted
                                ? 'bg-emerald-600 text-white font-bold shadow-xs ring-2 ring-emerald-500/30'
                                : 'bg-white dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
                            }`}
                            title="Seti Tamamla"
                          >
                            <Check className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add / Remove Set */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddSet(exIndex)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Set Ekle</span>
                    </button>

                    {exercise.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSet(exIndex, exercise.sets.length - 1)}
                        className="text-xs text-rose-500 hover:underline cursor-pointer"
                      >
                        Son Seti Sil
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Prominent Bottom Action Box with Finish & Save */}
      <div className="pt-4 space-y-3">
        <button
          type="button"
          onClick={handleFinishWorkout}
          className="w-full py-4 rounded-3xl btn-liquid-primary font-black text-sm sm:text-base shadow-xl flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5 stroke-[2.3]" />
          <span>Antrenmanı Tamamla ve Bitir ({completedSetsCount}/{totalSetsCount} Set)</span>
        </button>

        <div className="flex items-center justify-center gap-4 text-xs text-zinc-400">
          <span>💡 Her set sonrası tik ikonuna basarak seti tamamlayabilirsiniz.</span>
        </div>
      </div>

      {/* Floating Rest Timer (Controlled by user tap only) */}
      <RestTimerFloating
        initialSeconds={activeTimerSeconds || 120}
        isOpen={showTimer}
        onClose={() => setShowTimer(false)}
      />

      {/* Number 0-200 Scroll / Slider Modal */}
      <NumberScrollModal
        isOpen={scrollPicker.isOpen}
        onClose={() => setScrollPicker(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmScrollPicker}
        initialValue={scrollPicker.value}
        title={scrollPicker.title}
        subtitle={scrollPicker.subtitle}
        unit={scrollPicker.unit}
        min={scrollPicker.min}
        max={scrollPicker.max}
        step={scrollPicker.step}
      />

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15181F] w-full max-w-sm rounded-2xl p-6 shadow-xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Antrenmanı Sıfırla
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Mevcut seanstaki tüm girişler sıfırlanacak ve taslak temizlenecektir. Devam etmek istiyor musunuz?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleResetWorkout}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workout Finished Celebration & Summary Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#121622] w-full max-w-md rounded-3xl p-6 shadow-2xl border border-zinc-200/80 dark:border-white/10 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9 stroke-[2.3]" />
            </div>

            <div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Tebrikler!
              </span>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-0.5">
                Antrenman Başarıyla Kaydedildi
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Tüm setler, ağırlıklar ve metrikler cihazınıza güvenle kaydedildi.
              </p>
            </div>

            {/* Performance Stats Grid */}
            <div className="grid grid-cols-3 gap-2 py-1">
              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/60 dark:border-white/5">
                <div className="text-[10px] text-zinc-400 uppercase font-semibold">Toplam Hacim</div>
                <div className="text-base font-extrabold text-zinc-900 dark:text-white mt-0.5 tabular-numbers">
                  {totalVolume.toLocaleString('tr-TR')} kg
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/60 dark:border-white/5">
                <div className="text-[10px] text-zinc-400 uppercase font-semibold">Biten Set</div>
                <div className="text-base font-extrabold text-zinc-900 dark:text-white mt-0.5 tabular-numbers">
                  {completedSetsCount} / {totalSetsCount}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/60 dark:border-white/5">
                <div className="text-[10px] text-zinc-400 uppercase font-semibold">Harcanan Kalori</div>
                <div className="text-base font-extrabold text-orange-500 mt-0.5 tabular-numbers">
                  {caloriesBurnedInput ? `${caloriesBurnedInput} kcal` : '—'}
                </div>
              </div>
            </div>

            {/* Bodyweight confirmation if recorded */}
            {bodyWeightInput && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-2">
                <Scale className="w-4 h-4 text-emerald-500" />
                <span>
                  Günün kilosu ({bodyWeightInput} kg) İlerleme grafiğinize otomatik işlendi.
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowFinishModal(false);
                if (session) onWorkoutCompleted(session);
              }}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-all active:scale-95 cursor-pointer shadow-md"
            >
              İlerlemeyi ve Grafikleri Görüntüle
            </button>
          </div>
        </div>
      )}

      {/* Plate Calculator Modal */}
      {plateCalcModal.isOpen && (
        <PlateCalculatorModal
          isOpen={plateCalcModal.isOpen}
          onClose={() => setPlateCalcModal(prev => ({ ...prev, isOpen: false }))}
          initialWeight={plateCalcModal.weight}
          onApplyWeight={newW => {
            if (plateCalcModal.targetSet) {
              handleUpdateSet(
                plateCalcModal.targetSet.exIndex,
                plateCalcModal.targetSet.setIndex,
                'weightKg',
                newW
              );
            }
          }}
        />
      )}

      {/* Bluetooth & QCY Watch Modal */}
      {showBluetoothModal && (
        <BluetoothWatchModal
          isOpen={showBluetoothModal}
          onClose={() => setShowBluetoothModal(false)}
          currentCalories={session?.caloriesBurned}
          bodyWeightKg={
            session?.bodyWeightKg
              ? typeof session.bodyWeightKg === 'number'
                ? session.bodyWeightKg
                : parseFloat(session.bodyWeightKg)
              : 80
          }
          workoutDurationMinutes={
            session?.startTime
              ? Math.max(1, Math.round((Date.now() - new Date(session.startTime).getTime()) / 60000))
              : 45
          }
          onApplyCalories={cal => handleCaloriesChange(String(cal))}
        />
      )}
    </div>
  );
};
