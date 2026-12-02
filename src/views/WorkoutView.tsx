import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Timer,
  CheckCircle2,
  X,
  Dumbbell,
  RotateCcw,
  Save,
  Info,
  Youtube,
  AlertCircle,
  Sliders,
  Flame,
  Scale,
  Disc,
  Zap,
  StickyNote,
  Search,
  Sparkles
} from 'lucide-react';
import { triggerCelebrationConfetti } from '../lib/confetti';
import {
  WorkoutSession,
  WorkoutExerciseRecord,
  WorkoutSetRecord,
  ProgramDay,
  ProgramVersion,
  RirValue,
  BodyMeasurement,
  MuscleGroup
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

  // Mid-workout Add Exercise Modal
  const [showAddToSessionModal, setShowAddToSessionModal] = useState(false);
  const [addMode, setAddMode] = useState<'library' | 'custom'>('library');
  const [libSearch, setLibSearch] = useState('');
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('chest');
  const [customSets, setCustomSets] = useState(3);
  const [customRepRange, setCustomRepRange] = useState('8–12');
  const [customRir, setCustomRir] = useState('2');
  const [customRest, setCustomRest] = useState(90);
  const [customNote, setCustomNote] = useState('');

  // Session Calories & Bodyweight state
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

  const lastSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeSession) {
      setSession(null);
      lastSessionIdRef.current = null;
      return;
    }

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

  const handleUpdateExerciseNote = (exIndex: number, noteText: string) => {
    if (!session) return;
    const updatedExercises = [...session.exercises];
    updatedExercises[exIndex] = {
      ...updatedExercises[exIndex],
      personalNote: noteText
    };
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

    targetEx.sets = targetEx.sets
      .filter((_, i) => i !== setIdx)
      .map((s, idx) => ({
        ...s,
        setIndex: idx + 1
      }));
    updatedExercises[exIndex] = targetEx;
    persistSessionDirectly({ ...session, exercises: updatedExercises });
  };

  const handleAppendExerciseToSession = (params: {
    templateId: string;
    name: string;
    muscleGroup: MuscleGroup;
    formCues?: string;
    personalNote?: string;
    restSeconds: number;
    imageUrl?: string;
    isUnilateral?: boolean;
    repRange: string;
    targetSets: number;
    targetRir: string;
  }) => {
    if (!session) return;
    const rirParts = params.targetRir.split('/').map(s => s.trim());
    const sets: WorkoutSetRecord[] = Array.from({ length: Math.max(1, params.targetSets) }, (_, i) => ({
      id: `set-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      setIndex: i + 1,
      side: params.isUnilateral ? ('both' as const) : undefined,
      weightKg: '',
      reps: '',
      targetRir: rirParts[i] || rirParts[rirParts.length - 1] || '2',
      actualRir: '',
      isCompleted: false
    }));

    const newRecord: WorkoutExerciseRecord = {
      id: `exrec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      exerciseTemplateId: params.templateId,
      name: params.name,
      muscleGroup: params.muscleGroup,
      formCues: params.formCues || '',
      personalNote: params.personalNote || '',
      restSeconds: params.restSeconds,
      imageUrl: params.imageUrl,
      isUnilateral: params.isUnilateral,
      repRange: params.repRange,
      sets
    };

    const updated = {
      ...session,
      exercises: [...session.exercises, newRecord]
    };
    persistSessionDirectly(updated);
    setExpandedExercises(prev => ({ ...prev, [newRecord.id]: true }));
    setShowAddToSessionModal(false);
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
      setValidationNotice('Lütfen en az bir seti tamamlayıp onay butonuna basın.');
      setTimeout(() => setValidationNotice(null), 4000);
      return;
    }

    const startTimeMs = new Date(session.startTime).getTime();
    const durationSeconds = Math.max(60, Math.round((Date.now() - startTimeMs) / 1000));

    const parsedCalories =
      caloriesBurnedInput.trim() !== '' ? parseInt(caloriesBurnedInput, 10) : '';
    const parsedWeight = bodyWeightInput.trim() !== '' ? parseFloat(bodyWeightInput) : '';

    const finishedSession: WorkoutSession = {
      ...session,
      status: 'completed',
      endTime: new Date().toISOString(),
      durationSeconds,
      caloriesBurned: isNaN(parsedCalories as number) ? '' : (parsedCalories as number | ''),
      bodyWeightKg: isNaN(parsedWeight as number) ? '' : (parsedWeight as number | '')
    };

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

  const getExerciseRepRange = (exercise: WorkoutExerciseRecord): string => {
    if (exercise.repRange) return exercise.repRange;
    for (const day of activeProgram.days) {
      const found = day.exercises.find(
        e =>
          e.id === exercise.exerciseTemplateId ||
          e.name.toLowerCase() === exercise.name.toLowerCase()
      );
      if (found?.repRange) return found.repRange;
    }
    const libFound = EXERCISE_LIBRARY.find(
      e =>
        e.id === exercise.exerciseTemplateId ||
        e.name.toLowerCase() === exercise.name.toLowerCase()
    );
    if (libFound?.repRange) return libFound.repRange;
    return '8–12';
  };

  if (!session) {
    return (
      <div className="space-y-6 pb-40 max-w-4xl mx-auto">
        <div className="pt-1">
          <span className="text-[11px] font-bold text-[#FF650B] uppercase tracking-widest font-body">
            GÜNLÜK ANTRENMAN KAYDI
          </span>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)]">
            ANTRENMANA BAŞLA<span className="text-[#FF650B]">.</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-body">
            Programınızdaki günlerden birini seçin, setlerinizi doğrudan bu cihaza kaydedin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {activeProgram.days
            .filter(d => !d.isRestDay)
            .map(day => (
              <div
                key={day.id}
                className="p-5 rounded-2xl titanium-card shadow-xs flex flex-col justify-between gap-4 hover:border-[#FF650B]/40 transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-[#FF650B] font-body uppercase tracking-wider">
                    {day.targetMuscles}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[var(--text-main)] mt-1 font-body">
                    {day.dayName}
                  </h3>
                  <div className="text-xs text-[var(--text-secondary)] mt-1 tabular-numbers font-body">
                    {day.exercises.length} egzersiz · {day.exercises.reduce((s, e) => s + e.targetSets, 0)} set
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartDaySession(day)}
                  className="w-full px-5 py-3 min-h-[44px] rounded-xl btn-titanium-primary font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap font-body"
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
    <div className="space-y-5 pb-44 max-w-4xl mx-auto">
      {/* Sticky Top Status Bar */}
      <div className="sticky top-16 z-20 py-3 px-4 sm:px-5 rounded-2xl titanium-card shadow-md flex flex-wrap items-center justify-between gap-3 transition-all">
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-bold text-[var(--text-main)] truncate max-w-[190px] sm:max-w-sm font-body uppercase tracking-wider">
            {session.dayName.split(':')[1]?.trim() || session.dayName}
          </h2>
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mt-0.5 tabular-numbers font-body">
            <span className="font-bold text-[#FF650B]">
              {completedSetsCount}/{totalSetsCount} Set
            </span>
            <span>·</span>
            <span>{totalVolume.toLocaleString('tr-TR')} kg</span>
          </div>
        </div>

        {validationNotice && (
          <div className="absolute top-full left-0 right-0 mt-2 p-3 rounded-2xl bg-[var(--bg-card)] border border-[#D94E4E]/50 text-[#D94E4E] text-xs font-semibold flex items-center gap-2 shadow-lg z-30">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationNotice}</span>
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="min-h-[40px] px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-[#D94E4E] font-semibold transition-all cursor-pointer rounded-xl hover:bg-[var(--bg-elevated)] active:scale-95 flex items-center gap-1.5 font-body"
            title="Antrenmanı Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sıfırla</span>
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer font-body ${
              savedFeedback
                ? 'bg-[#299B68] text-white shadow-md'
                : 'btn-titanium-secondary'
            }`}
            title="Taslağı Kaydet"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savedFeedback ? 'Kaydedildi' : 'Kaydet'}</span>
          </button>

          <button
            type="button"
            onClick={handleFinishWorkout}
            className="min-h-[40px] flex items-center gap-1.5 px-4 py-2 rounded-xl btn-titanium-primary font-bold text-xs cursor-pointer whitespace-nowrap shadow-md font-body"
            title="Antrenmanı Tamamla ve Bitir"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.3]" />
            <span>Bitir</span>
          </button>
        </div>
      </div>

      {/* Session Metrics Card (Calories & Bodyweight) */}
      <div className="p-4 sm:p-5 rounded-2xl titanium-card shadow-xs space-y-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FF650B]/12 text-[#FF650B] border border-[#FF650B]/25 flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[var(--text-main)]">
              Seans Metrikleri (Kalori & Tartı)
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Seans sırasında yakılan kaloriyi ve bugünkü vücut ağırlığınızı kaydedin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-4 h-4 text-[#FF650B] shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-[var(--text-main)] block truncate">
                  Harcanan Kalori
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">Seans içi tahmini</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <input
                type="number"
                step="10"
                min="0"
                max="3000"
                placeholder="450"
                value={caloriesBurnedInput}
                onChange={e => handleCaloriesChange(e.target.value)}
                className="w-20 text-center text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl py-2 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B] tabular-numbers"
              />
              <span className="text-xs font-bold text-[var(--text-muted)]">kcal</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Scale className="w-4 h-4 text-[#299B68] dark:text-[#36B878] shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-[var(--text-main)] block truncate">
                  Vücut Ağırlığı
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">Günün kilosu</span>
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
                className="w-20 text-center text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl py-2 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B] tabular-numbers"
              />
              <span className="text-xs font-bold text-[var(--text-muted)]">kg</span>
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
          const isAllCompleted =
            completedExSets === exercise.sets.length && exercise.sets.length > 0;
          const targetRepRange = getExerciseRepRange(exercise);

          const libraryExercise = EXERCISE_LIBRARY.find(
            e =>
              e.id === exercise.exerciseTemplateId ||
              e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim()
          );
          const displayImageUrl =
            exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images')
              ? exercise.imageUrl
              : libraryExercise?.imageUrl || exercise.imageUrl;

          return (
            <div
              key={exercise.id}
              className={`rounded-2xl transition-all duration-200 overflow-hidden titanium-card ${
                isAllCompleted
                  ? 'border-[#299B68]/60 ring-1 ring-[#299B68]/30 shadow-xs'
                  : 'hover:border-[#FF650B]/40 shadow-xs'
              }`}
            >
              {/* Card Header */}
              <div
                onClick={() => toggleExpand(exercise.id)}
                className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {displayImageUrl ? (
                    <img
                      src={displayImageUrl}
                      alt={exercise.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)] shadow-xs"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isAllCompleted
                          ? 'bg-[#299B68] text-white border-[#299B68]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-main)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {isAllCompleted ? '✓' : exIndex + 1}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)] truncate">
                      {exercise.name}
                    </h3>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)] mt-0.5 tabular-numbers">
                      <span>{exercise.sets.length} Set</span>
                      <span>·</span>
                      <span className="font-semibold text-[var(--text-main)]">{targetRepRange} Tekrar</span>
                      <span>·</span>
                      <span>{exercise.restSeconds} sn</span>
                      {comparison.hasPrevious && (
                        <span className="text-[#FF650B] font-medium hidden sm:inline">
                          (Önceki: {comparison.prevMaxWeight}kg × {comparison.prevMaxReps})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                      exercise.name + ' form execution tutorial'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="p-2 rounded-xl text-[#D94E4E] hover:bg-[#D94E4E]/10 transition-colors"
                    title={`${exercise.name} YouTube form videosunu izle`}
                    aria-label="YouTube Form Videosu"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setActiveTimerSeconds(exercise.restSeconds);
                      setShowTimer(true);
                    }}
                    className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                    title="Dinlenme Sayacını Başlat"
                  >
                    <Timer className="w-4 h-4" />
                  </button>
                  <div className="text-[var(--text-muted)] p-1">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Expanded Card Body */}
              {isExpanded && (
                <div className="px-4 sm:px-5 pb-5 pt-3 space-y-3.5 border-t border-[var(--border-subtle)]">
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
                      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#FF650B]/10 via-[#F59B38]/5 to-transparent border border-[#FF650B]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-[#FF650B]/15 text-[#FF650B] flex items-center justify-center shrink-0 border border-[#FF650B]/30">
                            <Zap className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-[var(--text-main)]">
                                Overload Hedefi:
                              </span>
                              <span className="font-display italic text-sm text-[#FF650B] tabular-numbers">
                                {overloadRec.targetWeightKg} kg × {overloadRec.repRangeLabel}
                              </span>
                              {overloadRec.strategy === 'weight' && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30">
                                  +{overloadRec.predictedVolumeGainPct}% Hacim
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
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
                          className="btn-titanium-primary px-3.5 py-2 rounded-xl font-bold text-[11px] flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-xs whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Sete Uygula</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* Form Cue */}
                  {exercise.formCues && (
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] flex items-start gap-2.5 border border-[var(--border-subtle)]">
                      <Info className="w-4 h-4 shrink-0 text-[#FF650B] mt-0.5" />
                      <span>{exercise.formCues}</span>
                    </div>
                  )}

                  {/* Per-Exercise Personal Note Input */}
                  <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[#FF650B]/25 space-y-1.5">
                    <label className="text-[11px] font-bold text-[#FF650B] flex items-center gap-1.5">
                      <StickyNote className="w-3.5 h-3.5" />
                      <span>Hareket Notu</span>
                    </label>
                    <input
                      type="text"
                      value={exercise.personalNote || ''}
                      onChange={e => handleUpdateExerciseNote(exIndex, e.target.value)}
                      placeholder="Bu harekete özel küçük bir not yaz (koltuk ayarı, his, hedef vb.)..."
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>

                  {/* Spacious Set Rows */}
                  <div className="space-y-3">
                    {exercise.sets.map((set, setIdx) => (
                      <div
                        key={set.id}
                        className={`p-3.5 rounded-2xl border transition-all flex flex-col gap-3 ${
                          set.isCompleted
                            ? 'bg-[#299B68]/8 border-[#299B68]/45'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {/* Top Sub-Row: Set Badge + Weight + Reps */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-[115px]">
                            <div className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center font-bold text-xs text-[var(--text-main)] tabular-numbers shrink-0">
                              {set.setIndex}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-[#FF650B] tabular-numbers leading-tight">
                                Hedef: {set.targetRir} RIR
                              </span>
                              <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-numbers leading-tight mt-0.5">
                                {targetRepRange} tekrar
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Weight (kg) Group */}
                            <div className="flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => handleNudgeSet(exIndex, setIdx, 'weightKg', -2.5)}
                                className="w-8 h-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] text-sm font-bold cursor-pointer"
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
                                    handleUpdateSet(
                                      exIndex,
                                      setIdx,
                                      'weightKg',
                                      isNaN(parsed) ? '' : parsed
                                    );
                                  }
                                }}
                                className="w-14 text-center text-sm font-bold text-[var(--text-main)] focus:outline-none tabular-numbers bg-transparent"
                              />
                              <span className="text-[11px] text-[var(--text-muted)] font-medium mr-0.5">
                                kg
                              </span>

                              <button
                                type="button"
                                onClick={() => handleNudgeSet(exIndex, setIdx, 'weightKg', 2.5)}
                                className="w-8 h-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] text-sm font-bold cursor-pointer"
                                title="+2.5 kg"
                              >
                                +
                              </button>

                              <button
                                type="button"
                                onClick={() => openScrollPickerForSet(exIndex, setIdx, 'weightKg')}
                                className="w-8 h-9 rounded-lg text-[#FF650B] hover:bg-[#FF650B]/10 flex items-center justify-center cursor-pointer"
                                title="0-200 Ağırlık Kaydırıcı"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </button>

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
                                className="w-8 h-9 rounded-lg text-[#F59B38] hover:bg-[#F59B38]/10 flex items-center justify-center cursor-pointer"
                                title="Plaka Hesaplayıcı"
                              >
                                <Disc className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Reps Group */}
                            <div className="flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => handleNudgeSet(exIndex, setIdx, 'reps', -1)}
                                className="w-8 h-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] text-sm font-bold cursor-pointer"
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
                                    handleUpdateSet(
                                      exIndex,
                                      setIdx,
                                      'reps',
                                      isNaN(parsed) ? '' : parsed
                                    );
                                  }
                                }}
                                className="w-12 text-center text-sm font-bold text-[var(--text-main)] focus:outline-none tabular-numbers bg-transparent"
                              />
                              <span className="text-[11px] text-[var(--text-muted)] font-medium mr-0.5">
                                tkr
                              </span>

                              <button
                                type="button"
                                onClick={() => handleNudgeSet(exIndex, setIdx, 'reps', 1)}
                                className="w-8 h-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] text-sm font-bold cursor-pointer"
                                title="+1 tekrar"
                              >
                                +
                              </button>

                              <button
                                type="button"
                                onClick={() => openScrollPickerForSet(exIndex, setIdx, 'reps')}
                                className="w-8 h-9 rounded-lg text-[#FF650B] hover:bg-[#FF650B]/10 flex items-center justify-center cursor-pointer"
                                title="Tekrar Kaydırıcı"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Sub-Row: RIR Selector + 44px Checkmark */}
                        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--border-subtle)]/60">
                          <div className="flex items-center gap-1 bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--border-subtle)]">
                            <span className="text-[10px] text-[var(--text-muted)] px-1.5 font-bold uppercase">
                              RIR:
                            </span>
                            {([0, 1, 2, 3, '4+'] as RirValue[]).map(val => (
                              <button
                                key={String(val)}
                                type="button"
                                onClick={() => handleUpdateSet(exIndex, setIdx, 'actualRir', val)}
                                className={`min-w-[32px] h-9 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                  set.actualRir === val
                                    ? 'bg-[#FF650B] text-white font-bold shadow-xs'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)]'
                                }`}
                              >
                                {val}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSet(exIndex, setIdx, 'isCompleted', !set.isCompleted)
                            }
                            className={`min-w-[48px] h-11 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 text-xs font-bold ${
                              set.isCompleted
                                ? 'bg-[#299B68] text-white shadow-xs ring-2 ring-[#299B68]/30'
                                : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#FF650B] hover:text-[#FF650B]'
                            }`}
                            title="Seti Tamamla"
                          >
                            <Check className="w-4 h-4 stroke-[2.5]" />
                            <span className="hidden xs:inline">
                              {set.isCompleted ? 'Tamam' : 'Onayla'}
                            </span>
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
                      className="flex items-center gap-1.5 text-xs font-bold text-[#FF650B] hover:underline cursor-pointer py-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Set Ekle</span>
                    </button>

                    {exercise.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSet(exIndex, exercise.sets.length - 1)}
                        className="text-xs font-semibold text-[#D94E4E] hover:underline cursor-pointer py-1"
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

        {/* Add Exercise Mid-Workout Button */}
        <button
          type="button"
          onClick={() => {
            setAddMode('library');
            setShowAddToSessionModal(true);
          }}
          className="w-full py-3.5 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)]/60 hover:border-[#FF650B] text-xs font-bold text-[var(--text-secondary)] hover:text-[#FF650B] flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Bu Seansa Yeni / Özel Hareket Ekle</span>
        </button>
      </div>

      {/* Prominent Bottom Action Box */}
      <div className="pt-3 space-y-3">
        <button
          type="button"
          onClick={handleFinishWorkout}
          className="w-full py-4 rounded-2xl btn-titanium-primary font-display italic text-base sm:text-lg tracking-wide uppercase shadow-lg flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5 stroke-[2.3]" />
          <span>
            Antrenmanı Tamamla ve Bitir ({completedSetsCount}/{totalSetsCount} Set)
          </span>
        </button>

        <div className="flex items-center justify-center text-xs text-[var(--text-muted)]">
          <span>Her set sonrası Onayla butonuna basarak seti tamamlayabilirsiniz.</span>
        </div>
      </div>

      {/* Floating Rest Timer */}
      <RestTimerFloating
        initialSeconds={activeTimerSeconds || 120}
        isOpen={showTimer}
        onClose={() => setShowTimer(false)}
      />

      {/* Number Scroll Modal */}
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

      {/* Mid-Workout Add Exercise Modal */}
      {showAddToSessionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[86vh] flex flex-col rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="font-display text-xl tracking-wide text-[var(--text-main)] uppercase">
                SEANSA HAREKET EKLE<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddToSessionModal(false)}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex gap-2">
              <button
                type="button"
                onClick={() => setAddMode('library')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  addMode === 'library'
                    ? 'bg-[#FF650B] text-white'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Kütüphaneden Seç</span>
              </button>
              <button
                type="button"
                onClick={() => setAddMode('custom')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  addMode === 'custom'
                    ? 'bg-[#FF650B] text-white'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Özel Hareket Yaz</span>
              </button>
            </div>

            {addMode === 'library' ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-[var(--border-subtle)]">
                  <input
                    type="text"
                    placeholder="Hareket ara..."
                    value={libSearch}
                    onChange={e => setLibSearch(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {EXERCISE_LIBRARY.filter(ex =>
                    ex.name.toLowerCase().includes(libSearch.toLowerCase())
                  ).map(ex => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() =>
                        handleAppendExerciseToSession({
                          templateId: ex.id,
                          name: ex.name,
                          muscleGroup: ex.muscleGroup,
                          formCues: ex.formCues,
                          personalNote: ex.personalNote,
                          restSeconds: ex.restSeconds,
                          imageUrl: ex.imageUrl,
                          isUnilateral: ex.isUnilateral,
                          repRange: ex.repRange,
                          targetSets: ex.targetSets,
                          targetRir: ex.targetRir
                        })
                      }
                      className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] hover:border-[#FF650B] hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-3 cursor-pointer transition-all"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-main)] truncate">
                          {ex.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {ex.targetSets} set × {ex.repRange} · {ex.equipment}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#FF650B] shrink-0">+ Ekle</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!customName.trim()) return;
                  handleAppendExerciseToSession({
                    templateId: `custom-sess-${Date.now()}`,
                    name: customName.trim(),
                    muscleGroup: customMuscle,
                    personalNote: customNote.trim(),
                    restSeconds: customRest,
                    repRange: customRepRange,
                    targetSets: customSets,
                    targetRir: customRir
                  });
                  setCustomName('');
                  setCustomNote('');
                }}
                className="p-5 space-y-3.5 text-xs overflow-y-auto flex-1"
              >
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Hareket Adı *
                  </label>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    placeholder="örn: Cable Rear Delt Fly"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">Set</label>
                    <input
                      type="number"
                      min={1}
                      value={customSets}
                      onChange={e => setCustomSets(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">Tekrar</label>
                    <input
                      type="text"
                      value={customRepRange}
                      onChange={e => setCustomRepRange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">RIR</label>
                    <input
                      type="text"
                      value={customRir}
                      onChange={e => setCustomRir(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">Dinl. (sn)</label>
                    <input
                      type="number"
                      min={15}
                      value={customRest}
                      onChange={e => setCustomRest(parseInt(e.target.value, 10) || 60)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Kas Grubu
                  </label>
                  <select
                    value={customMuscle}
                    onChange={e => setCustomMuscle(e.target.value as MuscleGroup)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold"
                  >
                    <option value="chest">Göğüs</option>
                    <option value="back">Sırt</option>
                    <option value="shoulders">Omuz</option>
                    <option value="biceps">Biceps</option>
                    <option value="triceps">Triceps</option>
                    <option value="quads">Ön Bacak</option>
                    <option value="hamstrings">Arka Bacak</option>
                    <option value="glutes">Kalça</option>
                    <option value="calves">Kalf</option>
                    <option value="core">Karın</option>
                  </select>
                </div>
                <div>
                  <label className="text-[#FF650B] font-semibold block mb-1">Küçük Not</label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={e => setCustomNote(e.target.value)}
                    placeholder="İsteğe bağlı not..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddToSessionModal(false)}
                    className="px-4 py-2 rounded-xl font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl btn-titanium-primary font-bold cursor-pointer"
                  >
                    Seansa Ekle
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-card)] w-full max-w-sm rounded-2xl p-6 shadow-xl border border-[var(--border-subtle)] space-y-4">
            <h3 className="text-base font-bold text-[var(--text-main)]">Antrenmanı Sıfırla</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Mevcut seanstaki tüm girişler sıfırlanacak ve taslak temizlenecektir. Devam etmek istiyor musunuz?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleResetWorkout}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#D94E4E] hover:opacity-90 text-white cursor-pointer shadow-xs"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workout Finished Celebration Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="titanium-card w-full max-w-md p-6 shadow-2xl text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-[#FF650B]/15 text-[#FF650B] mx-auto flex items-center justify-center shadow-xs border border-[#FF650B]/30">
              <CheckCircle2 className="w-9 h-9 stroke-[2.3]" />
            </div>

            <div>
              <span className="text-xs font-semibold text-[#FF650B] uppercase tracking-wider">
                Tebrikler!
              </span>
              <h3 className="text-2xl font-display italic uppercase text-[var(--text-main)] tracking-tight mt-0.5">
                ANTRENMAN BAŞARIYLA KAYDEDİLDİ.
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Tüm setler, ağırlıklar ve metrikler cihazınıza güvenle kaydedildi.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1">
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">Toplam Hacim</div>
                <div className="text-base font-display italic text-[var(--text-main)] mt-0.5 tabular-numbers">
                  {totalVolume.toLocaleString('tr-TR')} kg
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">Biten Set</div>
                <div className="text-base font-display italic text-[var(--text-main)] mt-0.5 tabular-numbers">
                  {completedSetsCount} / {totalSetsCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">Harcanan Kalori</div>
                <div className="text-base font-display italic text-[#FF650B] mt-0.5 tabular-numbers">
                  {caloriesBurnedInput ? `${caloriesBurnedInput} kcal` : '—'}
                </div>
              </div>
            </div>

            {bodyWeightInput && (
              <div className="p-3 rounded-xl bg-[#299B68]/10 border border-[#299B68]/25 text-xs text-[#299B68] dark:text-[#36B878] flex items-center justify-center gap-2">
                <Scale className="w-4 h-4" />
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
              className="btn-titanium-primary w-full py-3.5 rounded-xl font-display italic text-sm tracking-wide uppercase cursor-pointer shadow-md"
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
    </div>
  );
};
