import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Edit2,
  X,
  Play,
  Clock,
  Dumbbell,
  Search,
  LayoutGrid,
  Table as TableIcon,
  Layers,
  Youtube,
  StickyNote,
  Copy,
  Sparkles,
  Check
} from 'lucide-react';
import { ProgramVersion, ProgramDay, ExerciseTemplate, MuscleGroup } from '../types';
import {
  getProgramVersions,
  getActiveProgramVersion,
  saveProgramVersion,
  deleteProgramVersion
} from '../lib/storage';
import { EXERCISE_LIBRARY } from '../data/canonicalProgram';

interface ProgramViewProps {
  activeProgram: ProgramVersion;
  onProgramChanged: (updated: ProgramVersion) => void;
  onStartWorkout?: (day: ProgramDay) => void;
}

const DAY_NAMES_TR = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar'
];

const MUSCLE_OPTIONS: Array<{ value: MuscleGroup; label: string }> = [
  { value: 'chest', label: 'Göğüs' },
  { value: 'back', label: 'Sırt' },
  { value: 'shoulders', label: 'Omuz' },
  { value: 'biceps', label: 'Biceps' },
  { value: 'triceps', label: 'Triceps' },
  { value: 'quads', label: 'Ön Bacak' },
  { value: 'hamstrings', label: 'Arka Bacak' },
  { value: 'glutes', label: 'Kalça' },
  { value: 'calves', label: 'Kalf' },
  { value: 'core', label: 'Karın' },
  { value: 'full_body', label: 'Tüm Vücut' }
];

const MUSCLE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  MUSCLE_OPTIONS.map(m => [m.value, m.label])
);

export const ProgramView: React.FC<ProgramViewProps> = ({
  activeProgram,
  onProgramChanged,
  onStartWorkout
}) => {
  const versions = getProgramVersions();
  const [selectedDayId, setSelectedDayId] = useState<string>(
    activeProgram.days[0]?.id || ''
  );

  useEffect(() => {
    if (!activeProgram.days.some(d => d.id === selectedDayId) && activeProgram.days[0]) {
      setSelectedDayId(activeProgram.days[0].id);
    }
  }, [activeProgram, selectedDayId]);

  const selectedDay =
    activeProgram.days.find(d => d.id === selectedDayId) || activeProgram.days[0];

  // Program version modal state (create scratch or clone)
  const [isEditingVersionModal, setIsEditingVersionModal] = useState(false);
  const [createProgramMode, setCreateProgramMode] = useState<'scratch' | 'clone'>('scratch');
  const [newVersionName, setNewVersionName] = useState('');
  const [newVersionSummary, setNewVersionSummary] = useState('');
  const [scratchDaysCount, setScratchDaysCount] = useState<number>(4);
  const [scratchDayDrafts, setScratchDayDrafts] = useState<
    Array<{ name: string; muscles: string; isRest: boolean }>
  >(() =>
    DAY_NAMES_TR.map((d, idx) => ({
      name: `${d}: Antrenman ${idx + 1}`,
      muscles: idx % 2 === 0 ? 'Üst Vücut' : 'Alt Vücut',
      isRest: idx >= 4
    }))
  );
  const [programToDelete, setProgramToDelete] = useState<ProgramVersion | null>(null);

  // Add Exercise modal state (library vs custom)
  const [showAddExModal, setShowAddExModal] = useState(false);
  const [addExTab, setAddExTab] = useState<'library' | 'custom'>('library');
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');
  const [libraryMuscleFilter, setLibraryMuscleFilter] = useState<string>('all');

  // Custom Exercise form state
  const [customExName, setCustomExName] = useState('');
  const [customExMuscle, setCustomExMuscle] = useState<MuscleGroup>('chest');
  const [customExEquipment, setCustomExEquipment] = useState('Dumbbell');
  const [customExSets, setCustomExSets] = useState(3);
  const [customExRepRange, setCustomExRepRange] = useState('8–12');
  const [customExRir, setCustomExRir] = useState('2');
  const [customExRest, setCustomExRest] = useState(90);
  const [customExUnilateral, setCustomExUnilateral] = useState(false);
  const [customExFormCues, setCustomExFormCues] = useState('');
  const [customExPersonalNote, setCustomExPersonalNote] = useState('');

  // Edit exercise, delete exercise, inline note
  const [editingEx, setEditingEx] = useState<ExerciseTemplate | null>(null);
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'drawers' | 'table' | 'cards'>('drawers');
  const [openDrawerIds, setOpenDrawerIds] = useState<Record<string, boolean>>({});
  const [filterMuscle, setFilterMuscle] = useState<string>('all');
  const [exerciseToDelete, setExerciseToDelete] = useState<{ id: string; name: string } | null>(null);
  const [inlineNoteDrafts, setInlineNoteDrafts] = useState<Record<string, string>>({});
  const [savedNoteExId, setSavedNoteExId] = useState<string | null>(null);

  // Day Name & Notes editing state
  const [isEditingDayModal, setIsEditingDayModal] = useState(false);
  const [dayEditName, setDayEditName] = useState('');
  const [dayEditNotes, setDayEditNotes] = useState('');
  const [dayEditMuscles, setDayEditMuscles] = useState('');
  const [dayEditIsRest, setDayEditIsRest] = useState(false);

  const toggleDrawer = (id: string) => {
    setOpenDrawerIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllDrawers = () => {
    if (!selectedDay) return;
    const allOpen = selectedDay.exercises.every(e => openDrawerIds[e.id]);
    const nextMap: Record<string, boolean> = {};
    if (!allOpen) {
      selectedDay.exercises.forEach(e => {
        nextMap[e.id] = true;
      });
    }
    setOpenDrawerIds(nextMap);
  };

  const handleSaveDayEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dayEditName.trim() || !selectedDay) return;

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return {
          ...day,
          dayName: dayEditName.trim(),
          notes: dayEditNotes.trim(),
          targetMuscles: dayEditMuscles.trim() || day.targetMuscles,
          isRestDay: dayEditIsRest
        };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setIsEditingDayModal(false);
  };

  const handleAddNewDay = () => {
    const nextOrder = activeProgram.days.length + 1;
    const defaultLabel = DAY_NAMES_TR[(nextOrder - 1) % 7] || `Gün ${nextOrder}`;
    const newDay: ProgramDay = {
      id: `day-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      dayOrder: nextOrder,
      dayType: 'custom',
      dayName: `${defaultLabel}: Özel Antrenman ${nextOrder}`,
      targetMuscles: 'Hedef Kas Grupları',
      isRestDay: false,
      notes: '',
      exercises: []
    };

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: [...activeProgram.days, newDay]
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setSelectedDayId(newDay.id);
  };

  const handleDeleteSelectedDay = () => {
    if (!selectedDay || activeProgram.days.length <= 1) return;
    const remaining = activeProgram.days
      .filter(d => d.id !== selectedDay.id)
      .map((d, idx) => ({ ...d, dayOrder: idx + 1 }));

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: remaining
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setSelectedDayId(remaining[0].id);
    setIsEditingDayModal(false);
  };

  // Calculated day metrics
  const dayStats = useMemo(() => {
    if (!selectedDay || selectedDay.isRestDay) {
      return { totalSets: 0, estMinutes: 0, exerciseCount: 0, avgRest: 0 };
    }
    const totalSets = selectedDay.exercises.reduce((acc, ex) => acc + (ex.targetSets || 0), 0);
    const estMinutes = Math.round(totalSets * 2.8 + selectedDay.exercises.length * 2);
    const avgRest =
      selectedDay.exercises.length > 0
        ? Math.round(
            selectedDay.exercises.reduce((acc, ex) => acc + ex.restSeconds, 0) /
              selectedDay.exercises.length
          )
        : 0;
    return {
      totalSets,
      estMinutes,
      exerciseCount: selectedDay.exercises.length,
      avgRest
    };
  }, [selectedDay]);

  const displayedExercises = useMemo(() => {
    if (!selectedDay || selectedDay.isRestDay) return [];
    if (filterMuscle === 'all') return selectedDay.exercises;
    return selectedDay.exercises.filter(ex => ex.muscleGroup === filterMuscle);
  }, [selectedDay, filterMuscle]);

  const filteredLibrary = useMemo(() => {
    return EXERCISE_LIBRARY.filter(ex => {
      const matchesSearch =
        ex.name.toLowerCase().includes(librarySearchQuery.toLowerCase()) ||
        ex.equipment.toLowerCase().includes(librarySearchQuery.toLowerCase());
      const matchesMuscle =
        libraryMuscleFilter === 'all' || ex.muscleGroup === libraryMuscleFilter;
      return matchesSearch && matchesMuscle;
    });
  }, [librarySearchQuery, libraryMuscleFilter]);

  const handleSelectVersion = (versionId: string) => {
    const found = versions.find(v => v.id === versionId);
    if (found) {
      const updated = { ...found, isActive: true };
      saveProgramVersion(updated, false);
      onProgramChanged(updated);
      if (updated.days[0]) setSelectedDayId(updated.days[0].id);
    }
  };

  const handleCreateNewVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionName.trim()) return;

    const timestamp = Date.now();
    let daysToUse: ProgramDay[];

    if (createProgramMode === 'clone') {
      daysToUse = JSON.parse(JSON.stringify(activeProgram.days));
    } else {
      daysToUse = scratchDayDrafts.slice(0, scratchDaysCount).map((draft, idx) => ({
        id: `day-${timestamp}-${idx + 1}`,
        dayOrder: idx + 1,
        dayType: draft.isRest ? 'rest' : 'custom',
        dayName: draft.name.trim() || `${DAY_NAMES_TR[idx] || `Gün ${idx + 1}`}`,
        targetMuscles: draft.isRest ? 'Dinlenme ve Toparlanma' : (draft.muscles.trim() || 'Özel Plan'),
        isRestDay: draft.isRest,
        notes: '',
        exercises: []
      }));
    }

    const newVer: ProgramVersion = {
      id: `prog-ver-${timestamp}`,
      versionNumber: versions.length + 1,
      versionName: newVersionName.trim(),
      changeSummary:
        newVersionSummary.trim() ||
        (createProgramMode === 'scratch' ? 'Sıfırdan özel program' : 'Kopyalanmış program sürümü'),
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      days: daysToUse
    };

    saveProgramVersion(newVer, true);
    onProgramChanged(newVer);
    if (newVer.days[0]) setSelectedDayId(newVer.days[0].id);
    setIsEditingVersionModal(false);
    setNewVersionName('');
    setNewVersionSummary('');
  };

  const handleConfirmDeleteProgram = () => {
    if (!programToDelete || versions.length <= 1) return;
    deleteProgramVersion(programToDelete.id);
    const nextActive = getActiveProgramVersion();
    onProgramChanged(nextActive);
    if (nextActive.days[0]) setSelectedDayId(nextActive.days[0].id);
    setProgramToDelete(null);
  };

  const confirmDeleteExercise = () => {
    if (!exerciseToDelete || !selectedDay) return;
    const exId = exerciseToDelete.id;

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return {
          ...day,
          exercises: day.exercises.filter(e => e.id !== exId)
        };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setExerciseToDelete(null);
  };

  const handleMoveExercise = (index: number, direction: 'up' | 'down') => {
    if (!selectedDay) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= selectedDay.exercises.length) return;

    const newExercises = [...selectedDay.exercises];
    const temp = newExercises[index];
    newExercises[index] = newExercises[targetIndex];
    newExercises[targetIndex] = temp;

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return { ...day, exercises: newExercises };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
  };

  const handleAddExerciseToDay = (template: ExerciseTemplate) => {
    if (!selectedDay) return;
    const newEx: ExerciseTemplate = {
      ...template,
      id: `ex-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return {
          ...day,
          exercises: [...day.exercises, newEx]
        };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setShowAddExModal(false);
  };

  const handleCreateCustomExerciseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customExName.trim()) return;

    const newEx: ExerciseTemplate = {
      id: `ex-custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: customExName.trim(),
      muscleGroup: customExMuscle,
      equipment: customExEquipment.trim() || 'Serbest Ağırlık',
      targetSets: Math.max(1, customExSets || 3),
      repRange: customExRepRange.trim() || '8–12',
      targetRir: customExRir.trim() || '2',
      restSeconds: Math.max(15, customExRest || 90),
      isUnilateral: customExUnilateral,
      formCues: customExFormCues.trim(),
      personalNote: customExPersonalNote.trim()
    };

    handleAddExerciseToDay(newEx);

    setCustomExName('');
    setCustomExFormCues('');
    setCustomExPersonalNote('');
    setCustomExSets(3);
    setCustomExRepRange('8–12');
    setCustomExRir('2');
    setCustomExRest(90);
    setCustomExUnilateral(false);
  };

  const handleSaveEditedExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEx || !selectedDay) return;

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return {
          ...day,
          exercises: day.exercises.map(ex => (ex.id === editingEx.id ? editingEx : ex))
        };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setEditingEx(null);
  };

  const handleSaveInlineNote = (exerciseId: string) => {
    if (!selectedDay) return;
    const noteText = inlineNoteDrafts[exerciseId] ?? '';

    const updatedDays = activeProgram.days.map(day => {
      if (day.id === selectedDay.id) {
        return {
          ...day,
          exercises: day.exercises.map(ex =>
            ex.id === exerciseId ? { ...ex, personalNote: noteText.trim() } : ex
          )
        };
      }
      return day;
    });

    const updatedVersion: ProgramVersion = {
      ...activeProgram,
      updatedAt: new Date().toISOString(),
      days: updatedDays
    };

    saveProgramVersion(updatedVersion, false);
    onProgramChanged(updatedVersion);
    setSavedNoteExId(exerciseId);
    setTimeout(() => setSavedNoteExId(null), 1600);
  };

  if (!selectedDay) {
    return null;
  }

  return (
    <div className="space-y-6 pb-40 max-w-5xl mx-auto">
      {/* Top Header & Program Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#FF650B] font-body">
            <Layers className="w-3.5 h-3.5" />
            <span className="tracking-widest uppercase">ÖZEL ANTRENMAN MİMARİSİ</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)] mt-0.5">
            PROGRAM MATRİSİ<span className="text-[#FF650B]">.</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-body">
            {activeProgram.versionName} · {activeProgram.changeSummary}
          </p>
        </div>

        {/* Spacious Action Bar */}
        <div className="flex flex-wrap items-center gap-2 font-body">
          {/* Program Version Selector */}
          <div className="flex items-center gap-1.5">
            <select
              value={activeProgram.id}
              onChange={e => handleSelectVersion(e.target.value)}
              className="px-3 py-2 min-h-[42px] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B] shadow-xs cursor-pointer max-w-[200px]"
            >
              {versions.map(v => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber}: {v.versionName}
                </option>
              ))}
            </select>

            {versions.length > 1 && (
              <button
                type="button"
                onClick={() => setProgramToDelete(activeProgram)}
                className="min-w-[40px] min-h-[40px] p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[#D94E4E] hover:border-[#D94E4E]/40 transition-colors cursor-pointer flex items-center justify-center"
                title="Bu Programı Sil"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-subtle)] shadow-xs shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('drawers')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'drawers'
                  ? 'bg-[var(--bg-card)] text-[#FF650B] shadow-xs font-bold border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
              title="Çekmece Görünümü"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Çekmece</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'table'
                  ? 'bg-[var(--bg-card)] text-[#FF650B] shadow-xs font-bold border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
              title="Tablo Görünümü"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tablo</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'cards'
                  ? 'bg-[var(--bg-card)] text-[#FF650B] shadow-xs font-bold border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
              title="Kart Görünümü"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kart</span>
            </button>
          </div>

          {/* New Program Button */}
          <button
            type="button"
            onClick={() => {
              setCreateProgramMode('scratch');
              setIsEditingVersionModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] btn-titanium-primary rounded-xl text-xs font-bold shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Program</span>
          </button>
        </div>
      </div>

      {/* Day Selector Segmented Bar + Add Day Button */}
      <div className="overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
        <div className="flex items-center gap-2.5 min-w-max py-0.5">
          {activeProgram.days.map(day => {
            const isSelected = day.id === selectedDay.id;
            const dayParts = day.dayName.split(':');
            const dayTitle = dayParts[0]?.trim() || day.dayName;
            const daySubtitle =
              dayParts[1]?.trim() || (day.isRestDay ? 'Dinlenme' : 'Antrenman');

            return (
              <button
                key={day.id}
                type="button"
                onClick={() => {
                  setSelectedDayId(day.id);
                  setFilterMuscle('all');
                }}
                className={`flex flex-col text-left px-4 py-3 rounded-2xl text-xs transition-all duration-200 cursor-pointer min-w-[140px] sm:min-w-[155px] border active:scale-95 ${
                  isSelected
                    ? 'bg-[var(--bg-card)] text-[var(--text-main)] border-[#FF650B] shadow-md ring-2 ring-[#FF650B]/25'
                    : 'bg-[var(--bg-card)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)] shadow-xs hover:border-[#FF650B]/50'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <span className={`font-extrabold text-xs ${isSelected ? 'text-[#FF650B]' : 'text-[var(--text-main)]'}`}>
                    {dayTitle}
                  </span>
                  {day.isRestDay ? (
                    <span className="text-[10px] text-[var(--text-muted)]">Dinlenme</span>
                  ) : (
                    <span
                      className={`text-[10px] font-semibold tabular-numbers ${
                        isSelected ? 'text-[#FF650B]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {day.exercises.length} hareket
                    </span>
                  )}
                </div>
                <span className="text-[11px] truncate mt-1 text-[var(--text-secondary)] max-w-[140px]">
                  {daySubtitle}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleAddNewDay}
            className="flex items-center justify-center gap-1.5 px-4 py-3 min-h-[60px] rounded-2xl border border-dashed border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] hover:text-[#FF650B] hover:border-[#FF650B] bg-[var(--bg-elevated)]/60 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Gün Ekle</span>
          </button>
        </div>
      </div>

      {/* Selected Day Stats & Actions */}
      <div className="p-4 sm:p-5 rounded-2xl titanium-card shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-[var(--border-subtle)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-display italic uppercase text-[var(--text-main)] tracking-tight">
                {selectedDay.dayName}
              </h2>
              {selectedDay.isRestDay ? (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Dinlenme Günü
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30">
                  {selectedDay.exercises.length} Egzersiz
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setDayEditName(selectedDay.dayName);
                  setDayEditNotes(selectedDay.notes || '');
                  setDayEditMuscles(selectedDay.targetMuscles || '');
                  setDayEditIsRest(selectedDay.isRestDay || false);
                  setIsEditingDayModal(true);
                }}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                title="Günün Adını, Hedef Kaslarını ve Notunu Düzenle"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {selectedDay.targetMuscles}
              {selectedDay.notes ? ` · ${selectedDay.notes}` : ''}
            </p>
          </div>

          {!selectedDay.isRestDay && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onStartWorkout && (
                <button
                  type="button"
                  onClick={() => onStartWorkout(selectedDay)}
                  className="flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl btn-titanium-primary font-bold text-xs cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Antrenmanı Başlat</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAddExTab('library');
                  setShowAddExModal(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl btn-titanium-secondary text-xs font-bold cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Plus className="w-4 h-4 text-[#FF650B]" />
                <span>Egzersiz / Özel Hareket Ekle</span>
              </button>
            </div>
          )}
        </div>

        {/* Day Density Metric Chips */}
        {!selectedDay.isRestDay && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-2xs">
              <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                Toplam Hacim
              </span>
              <div className="text-base font-extrabold text-[var(--text-main)] tabular-numbers mt-0.5">
                {dayStats.totalSets} <span className="text-xs font-normal text-[var(--text-muted)]">Set</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-2xs">
              <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                Tahmini Seans
              </span>
              <div className="text-base font-extrabold text-[var(--text-main)] tabular-numbers mt-0.5">
                ~{dayStats.estMinutes} <span className="text-xs font-normal text-[var(--text-muted)]">dk</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-2xs">
              <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                Ortalama Dinlenme
              </span>
              <div className="text-base font-extrabold text-[var(--text-main)] tabular-numbers mt-0.5">
                {dayStats.avgRest} <span className="text-xs font-normal text-[var(--text-muted)]">sn</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-2xs">
              <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                Yoğunluk Profili
              </span>
              <div className="text-base font-extrabold text-[var(--text-main)] mt-0.5">
                RIR 1–2 <span className="text-xs font-normal text-[var(--text-muted)]">Hipertrofi</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      {selectedDay.isRestDay ? (
        <div className="p-8 sm:p-12 rounded-2xl titanium-card text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto text-[#FF650B]">
            <Clock className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-lg font-bold text-[var(--text-main)]">
              Dinlenme ve Kas Toparlanması
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Kas gelişimi ve sinir sistemi adaptasyonu dinlenme günlerinde gerçekleşir. Dilerseniz gün düzenleme ikonuyla bu günü antrenman gününe çevirebilirsiniz.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-4 text-xs text-[var(--text-secondary)]">
            <span>💧 3–4 Litre Su</span>
            <span>·</span>
            <span>💤 8+ Saat Kaliteli Uyku</span>
            <span>·</span>
            <span>🚶 6.000–8.000 Aktif Adım</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Muscle Filter & Drawer Expand All */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs -mx-1 px-1">
              <span className="text-[var(--text-muted)] text-[11px] font-medium hidden sm:inline">Filtre:</span>
              {['all', ...MUSCLE_OPTIONS.map(m => m.value)].map(mg => {
                const label = mg === 'all' ? 'Tümü' : MUSCLE_LABEL_MAP[mg] || mg;
                const hasExercises =
                  mg === 'all' || selectedDay.exercises.some(e => e.muscleGroup === mg);
                if (!hasExercises && mg !== 'all') return null;

                return (
                  <button
                    key={mg}
                    type="button"
                    onClick={() => setFilterMuscle(mg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filterMuscle === mg
                        ? 'bg-[#FF650B] text-white font-semibold shadow-xs'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-main)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              {viewMode === 'drawers' && selectedDay.exercises.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAllDrawers}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-[#FF650B]" />
                  <span>
                    {selectedDay.exercises.every(e => openDrawerIds[e.id])
                      ? 'Tümünü Kapat'
                      : 'Tümünü Aç'}
                  </span>
                </button>
              )}
              <span className="text-[11px] text-[var(--text-muted)] tabular-numbers whitespace-nowrap">
                {displayedExercises.length} / {selectedDay.exercises.length} hareket
              </span>
            </div>
          </div>

          {selectedDay.exercises.length === 0 ? (
            <div className="p-8 rounded-2xl titanium-card text-center space-y-4">
              <Dumbbell className="w-8 h-8 text-[#FF650B] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[var(--text-main)]">
                  Bu güne henüz hareket eklenmemiş
                </h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                  Kütüphaneden hazır hareket seçebilir veya kendi hareket adınızı, set, tekrar ve RIR değerlerinizi sıfırdan yazabilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddExTab('custom');
                  setShowAddExModal(true);
                }}
                className="btn-titanium-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>İlk Hareketi Ekle</span>
              </button>
            </div>
          ) : viewMode === 'drawers' ? (
            <div className="space-y-2.5">
              {displayedExercises.map((exercise, index) => {
                const isOpen = openDrawerIds[exercise.id] ?? false;
                const currentNote =
                  inlineNoteDrafts[exercise.id] !== undefined
                    ? inlineNoteDrafts[exercise.id]
                    : exercise.personalNote || '';

                return (
                  <div
                    key={exercise.id}
                    className="rounded-2xl titanium-card shadow-xs hover:border-[#FF650B]/40 transition-all overflow-hidden"
                  >
                    {/* Drawer Header */}
                    <div
                      onClick={() => toggleDrawer(exercise.id)}
                      className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] font-bold text-xs flex items-center justify-center shrink-0 tabular-numbers">
                          {index + 1}
                        </div>

                        {(() => {
                          const libEx = EXERCISE_LIBRARY.find(
                            e =>
                              e.id === exercise.id ||
                              e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim()
                          );
                          const img =
                            exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images')
                              ? exercise.imageUrl
                              : libEx?.imageUrl || exercise.imageUrl;
                          return img ? (
                            <img
                              src={img}
                              alt={exercise.name}
                              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)] shadow-xs"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[#FF650B]">
                              <Dumbbell className="w-5 h-5" />
                            </div>
                          );
                        })()}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-sm font-bold text-[var(--text-main)] truncate">
                              {exercise.name}
                            </h4>
                            <a
                              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                                exercise.name + ' form execution tutorial'
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-md text-[#D94E4E] hover:bg-[#D94E4E]/10 transition-colors shrink-0"
                              title={`${exercise.name} form videosunu YouTube'da izle`}
                              onClick={e => e.stopPropagation()}
                            >
                              <Youtube className="w-3.5 h-3.5" />
                            </a>
                          </div>
                          <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-[var(--text-secondary)] mt-0.5">
                            <span className="font-semibold text-[#FF650B]">
                              {MUSCLE_LABEL_MAP[exercise.muscleGroup] || exercise.muscleGroup}
                            </span>
                            <span>·</span>
                            <span className="truncate">{exercise.equipment}</span>
                            {exercise.isUnilateral && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F59B38]/15 text-[#DB9A32] font-semibold">
                                Tek Taraflı
                              </span>
                            )}
                            {exercise.personalNote && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FF650B]/12 text-[#FF650B] font-semibold inline-flex items-center gap-1">
                                <StickyNote className="w-2.5 h-2.5" />
                                Notlu
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <div className="text-xs font-bold text-[var(--text-main)] tabular-numbers">
                            {exercise.targetSets} × {exercise.repRange}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] flex items-center justify-end gap-1.5 mt-0.5">
                            <span>RIR {exercise.targetRir}</span>
                            <span>·</span>
                            <span>{exercise.restSeconds}s</span>
                          </div>
                        </div>

                        <div className="p-1 rounded-lg text-[var(--text-muted)]">
                          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Drawer Expanded Content */}
                    {isOpen && (
                      <div className="px-4 pb-4 pt-3 border-t border-[var(--border-subtle)] space-y-3.5 text-xs bg-[var(--bg-elevated)]/50">
                        {exercise.formCues && (
                          <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] leading-relaxed space-y-1">
                            <span className="font-semibold text-[var(--text-main)] block">
                              Form İpucu & Biyomekanik Odak
                            </span>
                            <p>{exercise.formCues}</p>
                          </div>
                        )}

                        {/* Quick Inline Personal Note Editor */}
                        <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[#FF650B]/25 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-[#FF650B] flex items-center gap-1.5">
                              <StickyNote className="w-3.5 h-3.5" />
                              <span>Harekete Özel Küçük Notun</span>
                            </label>
                            {savedNoteExId === exercise.id && (
                              <span className="text-[11px] font-bold text-[#299B68] dark:text-[#36B878] flex items-center gap-1">
                                <Check className="w-3 h-3" /> Kaydedildi
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={currentNote}
                              onChange={e =>
                                setInlineNoteDrafts(prev => ({
                                  ...prev,
                                  [exercise.id]: e.target.value
                                }))
                              }
                              placeholder="örn: Koltuk seviyesi 4, dirsekleri 45° tut, sonraki seansta +2.5 kg..."
                              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlineNote(exercise.id)}
                              className="px-3.5 py-2 rounded-xl btn-titanium-secondary text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              Notu Kaydet
                            </button>
                          </div>
                        </div>

                        {/* Drawer Actions Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <span>Sıralama:</span>
                            <button
                              type="button"
                              onClick={() => handleMoveExercise(index, 'up')}
                              disabled={index === 0}
                              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card)] disabled:opacity-25 cursor-pointer transition-colors"
                              title="Yukarı Taşı"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveExercise(index, 'down')}
                              disabled={index === selectedDay.exercises.length - 1}
                              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card)] disabled:opacity-25 cursor-pointer transition-colors"
                              title="Aşağı Taşı"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingEx({ ...exercise })}
                              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-titanium-secondary font-semibold text-xs cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D94E4E]/10 hover:bg-[#D94E4E]/20 text-[#D94E4E] font-semibold text-xs transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Kaldır</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'table' ? (
            <div className="rounded-2xl titanium-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3.5 px-3.5 w-12 text-center">#</th>
                      <th className="py-3.5 px-4 min-w-[230px]">Egzersiz & Hedef Kas</th>
                      <th className="py-3.5 px-3 text-center min-w-[115px]">Set × Tekrar</th>
                      <th className="py-3.5 px-3 text-center min-w-[100px]">Hedef RIR</th>
                      <th className="py-3.5 px-3 text-center min-w-[95px]">Dinlenme</th>
                      <th className="py-3.5 px-4 min-w-[210px]">İpucu & Kişisel Not</th>
                      <th className="py-3.5 px-4 w-32 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {displayedExercises.map((exercise, index) => {
                      const isExpanded = expandedCueId === exercise.id;
                      return (
                        <tr
                          key={exercise.id}
                          className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                        >
                          <td className="py-3.5 px-3.5 text-center">
                            <div className="w-6 h-6 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto text-xs font-bold text-[var(--text-main)] tabular-numbers">
                              {index + 1}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {(() => {
                                const libEx = EXERCISE_LIBRARY.find(
                                  e =>
                                    e.id === exercise.id ||
                                    e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim()
                                );
                                const img =
                                  exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images')
                                    ? exercise.imageUrl
                                    : libEx?.imageUrl || exercise.imageUrl;
                                return img ? (
                                  <img
                                    src={img}
                                    alt={exercise.name}
                                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)]"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                                    <Dumbbell className="w-5 h-5 text-[#FF650B]" />
                                  </div>
                                );
                              })()}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-[var(--text-main)] text-xs sm:text-sm truncate">
                                    {exercise.name}
                                  </span>
                                  <a
                                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                                      exercise.name + ' form execution tutorial'
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 rounded-lg text-[#D94E4E] hover:bg-[#D94E4E]/10 transition-colors shrink-0"
                                    title={`${exercise.name} YouTube videosunu izle`}
                                  >
                                    <Youtube className="w-3.5 h-3.5" />
                                  </a>
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mt-0.5">
                                  <span className="font-semibold text-[#FF650B] bg-[#FF650B]/10 px-1.5 py-0.5 rounded-md border border-[#FF650B]/20">
                                    {MUSCLE_LABEL_MAP[exercise.muscleGroup] || exercise.muscleGroup}
                                  </span>
                                  <span>·</span>
                                  <span className="truncate">{exercise.equipment}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-xs text-[var(--text-main)] tabular-numbers">
                              <span>{exercise.targetSets} set</span>
                              <span className="text-[var(--text-muted)] font-normal">×</span>
                              <span className="text-[#FF650B] font-extrabold">{exercise.repRange}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-numbers ${
                                exercise.targetRir === '0'
                                  ? 'bg-[#D94E4E]/15 text-[#D94E4E] border-[#D94E4E]/30'
                                  : exercise.targetRir === '1'
                                  ? 'bg-[#F59B38]/15 text-[#DB9A32] border-[#F59B38]/30'
                                  : 'bg-[#299B68]/15 text-[#299B68] dark:text-[#36B878] border-[#299B68]/30'
                              }`}
                            >
                              RIR {exercise.targetRir}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 text-center">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] tabular-numbers">
                              <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                              {exercise.restSeconds} sn
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="space-y-1.5">
                              {exercise.personalNote && (
                                <div className="px-2 py-1 rounded-lg bg-[#FF650B]/10 border border-[#FF650B]/25 text-[11px] text-[#FF650B] font-medium flex items-center gap-1">
                                  <StickyNote className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{exercise.personalNote}</span>
                                </div>
                              )}
                              <div
                                onClick={() => setExpandedCueId(isExpanded ? null : exercise.id)}
                                className="cursor-pointer p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[#FF650B]/35 transition-all"
                              >
                                <p
                                  className={`text-[11px] text-[var(--text-secondary)] leading-snug ${
                                    isExpanded ? '' : 'line-clamp-2'
                                  }`}
                                >
                                  {exercise.formCues || '—'}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveExercise(index, 'up')}
                                disabled={index === 0}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] disabled:opacity-20 cursor-pointer"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveExercise(index, 'down')}
                                disabled={index === selectedDay.exercises.length - 1}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] disabled:opacity-20 cursor-pointer"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEx({ ...exercise })}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)] cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#D94E4E] hover:bg-[#D94E4E]/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {displayedExercises.map((exercise, index) => (
                <div
                  key={exercise.id}
                  className="p-4 sm:p-5 rounded-2xl titanium-card shadow-sm flex flex-col justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3">
                    {exercise.imageUrl ? (
                      <img
                        src={exercise.imageUrl}
                        alt={exercise.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[#FF650B]">
                        <Dumbbell className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-[var(--text-muted)] tabular-numbers">
                          #{index + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEx({ ...exercise })}
                            className="p-1.5 text-[var(--text-muted)] hover:text-[#FF650B] cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                            className="p-1.5 text-[var(--text-muted)] hover:text-[#D94E4E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-bold text-[var(--text-main)] truncate">
                          {exercise.name}
                        </h4>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                            exercise.name + ' form execution tutorial'
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-md text-[#D94E4E] hover:bg-[#D94E4E]/10 shrink-0"
                        >
                          <Youtube className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {MUSCLE_LABEL_MAP[exercise.muscleGroup] || exercise.muscleGroup} · {exercise.equipment}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-xs">
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)] block">Set × Tekrar</span>
                      <span className="font-bold tabular-numbers text-[var(--text-main)]">
                        {exercise.targetSets} × {exercise.repRange}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)] block">Hedef RIR</span>
                      <span className="font-bold tabular-numbers text-[#FF650B]">
                        {exercise.targetRir}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)] block">Dinlenme</span>
                      <span className="font-bold tabular-numbers text-[var(--text-main)]">
                        {exercise.restSeconds}s
                      </span>
                    </div>
                  </div>

                  {exercise.personalNote && (
                    <div className="px-3 py-2 rounded-xl bg-[#FF650B]/10 border border-[#FF650B]/25 text-[11px] text-[#FF650B] font-medium flex items-start gap-1.5">
                      <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{exercise.personalNote}</span>
                    </div>
                  )}

                  {exercise.formCues && (
                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                      {exercise.formCues}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Exercise Modal (Library OR Custom Exercise from Scratch) */}
      {showAddExModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl tracking-wide text-[var(--text-main)] uppercase">
                  HAREKET EKLE<span className="text-[#FF650B]">.</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Hedef gün: {selectedDay.dayName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddExModal(false)}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="px-5 pt-3 pb-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
              <div className="inline-flex p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] gap-1">
                <button
                  type="button"
                  onClick={() => setAddExTab('library')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    addExTab === 'library'
                      ? 'bg-[#FF650B] text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Kütüphaneden Seç</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddExTab('custom')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    addExTab === 'custom'
                      ? 'bg-[#FF650B] text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sıfırdan Özel Hareket Yaz</span>
                </button>
              </div>
            </div>

            {addExTab === 'library' ? (
              <>
                <div className="p-4 bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Egzersiz adı veya ekipman ara..."
                      value={librarySearchQuery}
                      onChange={e => setLibrarySearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    {['all', ...MUSCLE_OPTIONS.map(m => m.value)].map(mg => (
                      <button
                        key={mg}
                        type="button"
                        onClick={() => setLibraryMuscleFilter(mg)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          libraryMuscleFilter === mg
                            ? 'bg-[#FF650B] text-white font-semibold'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {mg === 'all' ? 'Tümü' : MUSCLE_LABEL_MAP[mg] || mg}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-y-auto p-4 space-y-2.5 flex-1">
                  {filteredLibrary.length === 0 ? (
                    <div className="py-12 text-center space-y-3 text-xs text-[var(--text-muted)]">
                      <p>Aradığınız kriterlere uygun egzersiz bulunamadı.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomExName(librarySearchQuery);
                          setAddExTab('custom');
                        }}
                        className="btn-titanium-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        "{librarySearchQuery || 'Özel Hareket'}" Olarak Sıfırdan Oluştur
                      </button>
                    </div>
                  ) : (
                    filteredLibrary.map(ex => (
                      <div
                        key={ex.id}
                        onClick={() => handleAddExerciseToDay(ex)}
                        className="p-3.5 rounded-2xl hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 cursor-pointer transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {ex.imageUrl && (
                            <img
                              src={ex.imageUrl}
                              alt={ex.name}
                              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)]"
                            />
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-main)] group-hover:text-[#FF650B] transition-colors truncate">
                              {ex.name}
                            </h4>
                            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-numbers">
                              <span>{MUSCLE_LABEL_MAP[ex.muscleGroup] || ex.muscleGroup}</span>
                              <span>·</span>
                              <span>{ex.equipment}</span>
                              <span>·</span>
                              <span>
                                {ex.targetSets} set × {ex.repRange}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="px-3.5 py-2 rounded-xl bg-[#FF650B]/12 text-[#FF650B] text-xs font-bold group-hover:bg-[#FF650B] group-hover:text-white transition-colors shrink-0"
                        >
                          + Ekle
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <form
                onSubmit={handleCreateCustomExerciseSubmit}
                className="overflow-y-auto p-5 space-y-4 text-xs flex-1"
              >
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Hareket Adı *
                  </label>
                  <input
                    type="text"
                    required
                    value={customExName}
                    onChange={e => setCustomExName(e.target.value)}
                    placeholder="örn: Chest Supported T-Bar Row"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Hedef Kas Grubu
                    </label>
                    <select
                      value={customExMuscle}
                      onChange={e => setCustomExMuscle(e.target.value as MuscleGroup)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    >
                      {MUSCLE_OPTIONS.map(m => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Ekipman
                    </label>
                    <input
                      type="text"
                      value={customExEquipment}
                      onChange={e => setCustomExEquipment(e.target.value)}
                      placeholder="örn: Makine / Kablo / Barbell"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Set Sayısı
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={customExSets}
                      onChange={e => setCustomExSets(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Tekrar Aralığı
                    </label>
                    <input
                      type="text"
                      value={customExRepRange}
                      onChange={e => setCustomExRepRange(e.target.value)}
                      placeholder="8–12"
                      className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Hedef RIR
                    </label>
                    <input
                      type="text"
                      value={customExRir}
                      onChange={e => setCustomExRir(e.target.value)}
                      placeholder="2 / 1"
                      className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>
                  <div>
                    <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                      Dinlenme (sn)
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={360}
                      step={15}
                      value={customExRest}
                      onChange={e => setCustomExRest(parseInt(e.target.value, 10) || 60)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customExUnilateral}
                    onChange={e => setCustomExUnilateral(e.target.checked)}
                    className="w-4 h-4 accent-[#FF650B] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-[var(--text-main)]">
                    Tek Taraflı (Unilateral — Sağ / Sol ayrı) hareket
                  </span>
                </label>

                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Form İpucu (İsteğe Bağlı)
                  </label>
                  <input
                    type="text"
                    value={customExFormCues}
                    onChange={e => setCustomExFormCues(e.target.value)}
                    placeholder="örn: Negatif fazı 2 saniyede kontrollü indir..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>

                <div>
                  <label className="text-[#FF650B] font-semibold flex items-center gap-1.5 mb-1">
                    <StickyNote className="w-3.5 h-3.5" />
                    <span>Kişisel Küçük Not (İsteğe Bağlı)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={customExPersonalNote}
                    onChange={e => setCustomExPersonalNote(e.target.value)}
                    placeholder="örn: Koltuk ayarı 3, sağ omuzu zorlama..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowAddExModal(false)}
                    className="px-4 py-2.5 rounded-xl font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl btn-titanium-primary font-bold cursor-pointer"
                  >
                    Hareketi Programa Ekle
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit Exercise Modal */}
      {editingEx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="font-display text-xl tracking-wide text-[var(--text-main)] uppercase">
                EGZERSİZİ DÜZENLE<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingEx(null)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedExercise} className="space-y-3.5 text-xs">
              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Egzersiz Adı
                </label>
                <input
                  type="text"
                  required
                  value={editingEx.name}
                  onChange={e => setEditingEx({ ...editingEx, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Kas Grubu
                  </label>
                  <select
                    value={editingEx.muscleGroup}
                    onChange={e =>
                      setEditingEx({ ...editingEx, muscleGroup: e.target.value as MuscleGroup })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  >
                    {MUSCLE_OPTIONS.map(m => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Ekipman
                  </label>
                  <input
                    type="text"
                    value={editingEx.equipment}
                    onChange={e => setEditingEx({ ...editingEx, equipment: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Hedef Set
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingEx.targetSets}
                    onChange={e =>
                      setEditingEx({ ...editingEx, targetSets: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Tekrar Aralığı
                  </label>
                  <input
                    type="text"
                    value={editingEx.repRange}
                    onChange={e => setEditingEx({ ...editingEx, repRange: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Hedef RIR
                  </label>
                  <input
                    type="text"
                    value={editingEx.targetRir}
                    onChange={e => setEditingEx({ ...editingEx, targetRir: e.target.value })}
                    placeholder="örn: 2 / 2 / 1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                    Dinlenme (sn)
                  </label>
                  <input
                    type="number"
                    min={15}
                    value={editingEx.restSeconds}
                    onChange={e =>
                      setEditingEx({ ...editingEx, restSeconds: parseInt(e.target.value, 10) || 60 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold tabular-numbers focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[#FF650B] font-semibold flex items-center gap-1.5 mb-1">
                  <StickyNote className="w-3.5 h-3.5" />
                  <span>Kişisel Küçük Not</span>
                </label>
                <textarea
                  rows={2}
                  value={editingEx.personalNote || ''}
                  onChange={e => setEditingEx({ ...editingEx, personalNote: e.target.value })}
                  placeholder="Kendinize özel ayar veya hatırlatma notu..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#FF650B]/30 bg-[var(--bg-elevated)] text-[var(--text-main)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Teknik & Form İpucu
                </label>
                <textarea
                  rows={3}
                  value={editingEx.formCues || ''}
                  onChange={e => setEditingEx({ ...editingEx, formCues: e.target.value })}
                  placeholder="Kusursuz form için püf noktalar..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setEditingEx(null)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold btn-titanium-primary shadow-sm cursor-pointer"
                >
                  Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Exercise Deletion Confirmation Modal */}
      {exerciseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#D94E4E]/15 text-[#D94E4E] flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">Egzersizi Çıkar</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                <span className="font-semibold text-[var(--text-main)]">{exerciseToDelete.name}</span>{' '}
                egzersizini {selectedDay.dayName} gününden çıkarmak istediğinize emin misiniz?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExerciseToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDeleteExercise}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#D94E4E] hover:opacity-90 text-white cursor-pointer shadow-xs"
              >
                Evet, Çıkar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Program Deletion Confirmation Modal */}
      {programToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#D94E4E]/15 text-[#D94E4E] flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">Programı Sil</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                <span className="font-semibold text-[var(--text-main)]">
                  {programToDelete.versionName}
                </span>{' '}
                programını silmek istediğinize emin misiniz? Geçmiş antrenman kayıtlarınız korunur.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProgramToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProgram}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#D94E4E] hover:opacity-90 text-white cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Name & Notes Editing Modal */}
      {isEditingDayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="font-display text-lg tracking-wide text-[var(--text-main)] uppercase">
                GÜNÜ DÜZENLE<span className="text-[#FF650B]">.</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingDayModal(false)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDayEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Gün Başlığı / Adı
                </label>
                <input
                  type="text"
                  required
                  value={dayEditName}
                  onChange={e => setDayEditName(e.target.value)}
                  placeholder="örn: Salı: Push (Göğüs / Omuz)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Hedef Kaslar / Açıklama
                </label>
                <input
                  type="text"
                  value={dayEditMuscles}
                  onChange={e => setDayEditMuscles(e.target.value)}
                  placeholder="örn: Göğüs, Sırt, Omuz..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-medium focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Güne Özel Notlar
                </label>
                <textarea
                  rows={3}
                  value={dayEditNotes}
                  onChange={e => setDayEditNotes(e.target.value)}
                  placeholder="örn: Bu gün yüksek hacimli çalışılacak..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dayEditIsRest}
                  onChange={e => setDayEditIsRest(e.target.checked)}
                  className="w-4 h-4 accent-[#FF650B] cursor-pointer"
                />
                <span className="text-xs text-[var(--text-main)] font-medium">
                  Bu günü Dinlenme / Toparlanma Günü yap
                </span>
              </label>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                {activeProgram.days.length > 1 ? (
                  <button
                    type="button"
                    onClick={handleDeleteSelectedDay}
                    className="px-3 py-2 rounded-xl font-semibold text-[#D94E4E] hover:bg-[#D94E4E]/10 cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Günü Sil</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingDayModal(false)}
                    className="px-4 py-2.5 rounded-xl font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl font-bold btn-titanium-primary shadow-xs cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Program Modal (Build from Scratch OR Clone Current) */}
      {isEditingVersionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl tracking-wide text-[var(--text-main)] uppercase">
                  YENİ PROGRAM OLUŞTUR<span className="text-[#FF650B]">.</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Sıfırdan kendi splitinizi yazın veya mevcut programınızı kopyalayın.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingVersionModal(false)}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewVersion} className="overflow-y-auto p-5 space-y-4 text-xs flex-1">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setCreateProgramMode('scratch')}
                  className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    createProgramMode === 'scratch'
                      ? 'bg-[#FF650B] text-white shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sıfırdan Oluştur</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateProgramMode('clone')}
                  className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    createProgramMode === 'clone'
                      ? 'bg-[#FF650B] text-white shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Mevcudu Kopyala</span>
                </button>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Program Adı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="örn: Push / Pull / Legs Özel Planım"
                  value={newVersionName}
                  onChange={e => setNewVersionName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-[var(--text-secondary)] font-semibold block mb-1">
                  Kısa Açıklama / Hedef
                </label>
                <input
                  type="text"
                  placeholder="örn: Haftada 5 gün hipertrofi odaklı"
                  value={newVersionSummary}
                  onChange={e => setNewVersionSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                />
              </div>

              {createProgramMode === 'scratch' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[var(--text-main)] font-bold">
                      Haftalık Gün Sayısı: {scratchDaysCount} Gün
                    </label>
                    <div className="flex gap-1">
                      {[3, 4, 5, 6, 7].map(cnt => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setScratchDaysCount(cnt)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs cursor-pointer ${
                            scratchDaysCount === cnt
                              ? 'bg-[#FF650B] text-white'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {scratchDayDrafts.slice(0, scratchDaysCount).map((draft, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draft.name}
                          onChange={e => {
                            const next = [...scratchDayDrafts];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setScratchDayDrafts(next);
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-[#FF650B]"
                          placeholder={`Gün ${idx + 1} Adı`}
                        />
                        <input
                          type="text"
                          value={draft.muscles}
                          disabled={draft.isRest}
                          onChange={e => {
                            const next = [...scratchDayDrafts];
                            next[idx] = { ...next[idx], muscles: e.target.value };
                            setScratchDayDrafts(next);
                          }}
                          className="sm:w-36 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs focus:outline-none disabled:opacity-40"
                          placeholder="Hedef kaslar"
                        />
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={draft.isRest}
                            onChange={e => {
                              const next = [...scratchDayDrafts];
                              next[idx] = { ...next[idx], isRest: e.target.checked };
                              setScratchDayDrafts(next);
                            }}
                            className="accent-[#FF650B]"
                          />
                          <span>Dinlenme</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsEditingVersionModal(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold btn-titanium-primary shadow-sm cursor-pointer"
                >
                  Programı Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
