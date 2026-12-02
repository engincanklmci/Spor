import React, { useState, useMemo } from 'react';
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
  Sparkles,
  Info,
  Check,
  LayoutGrid,
  Table as TableIcon,
  Flame,
  Activity,
  Layers,
  Youtube
} from 'lucide-react';
import { ProgramVersion, ProgramDay, ExerciseTemplate, MuscleGroup } from '../types';
import {
  getProgramVersions,
  saveProgramVersion
} from '../lib/storage';
import { EXERCISE_LIBRARY } from '../data/canonicalProgram';

interface ProgramViewProps {
  activeProgram: ProgramVersion;
  onProgramChanged: (updated: ProgramVersion) => void;
  onStartWorkout?: (day: ProgramDay) => void;
}

export const ProgramView: React.FC<ProgramViewProps> = ({
  activeProgram,
  onProgramChanged,
  onStartWorkout
}) => {
  const versions = getProgramVersions();
  const [selectedDayId, setSelectedDayId] = useState<string>(activeProgram.days[0].id);
  const [isEditingVersionModal, setIsEditingVersionModal] = useState(false);
  const [newVersionName, setNewVersionName] = useState('');
  const [newVersionSummary, setNewVersionSummary] = useState('');
  const [showAddExModal, setShowAddExModal] = useState(false);
  const [editingEx, setEditingEx] = useState<ExerciseTemplate | null>(null);
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'drawers' | 'table' | 'cards'>('drawers');
  const [openDrawerIds, setOpenDrawerIds] = useState<Record<string, boolean>>({});
  const [filterMuscle, setFilterMuscle] = useState<string>('all');
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');
  const [libraryMuscleFilter, setLibraryMuscleFilter] = useState<string>('all');
  const [exerciseToDelete, setExerciseToDelete] = useState<{ id: string; name: string } | null>(null);

  const toggleDrawer = (id: string) => {
    setOpenDrawerIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllDrawers = () => {
    const allOpen = selectedDay.exercises.every(e => openDrawerIds[e.id]);
    const nextMap: Record<string, boolean> = {};
    if (!allOpen) {
      selectedDay.exercises.forEach(e => {
        nextMap[e.id] = true;
      });
    }
    setOpenDrawerIds(nextMap);
  };

  // Day Name & Notes editing state
  const [isEditingDayModal, setIsEditingDayModal] = useState(false);
  const [dayEditName, setDayEditName] = useState('');
  const [dayEditNotes, setDayEditNotes] = useState('');
  const [dayEditMuscles, setDayEditMuscles] = useState('');
  const [dayEditIsRest, setDayEditIsRest] = useState(false);

  const selectedDay = activeProgram.days.find(d => d.id === selectedDayId) || activeProgram.days[0];

  const handleSaveDayEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dayEditName.trim()) return;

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

  // Calculated day metrics
  const dayStats = useMemo(() => {
    if (!selectedDay || selectedDay.isRestDay) {
      return { totalSets: 0, estMinutes: 0, exerciseCount: 0, avgRest: 0 };
    }
    const totalSets = selectedDay.exercises.reduce((acc, ex) => acc + (ex.targetSets || 0), 0);
    const estMinutes = Math.round(totalSets * 2.8 + selectedDay.exercises.length * 2);
    const avgRest = selectedDay.exercises.length > 0
      ? Math.round(selectedDay.exercises.reduce((acc, ex) => acc + ex.restSeconds, 0) / selectedDay.exercises.length)
      : 0;
    return {
      totalSets,
      estMinutes,
      exerciseCount: selectedDay.exercises.length,
      avgRest
    };
  }, [selectedDay]);

  // Filtered exercises for current day
  const displayedExercises = useMemo(() => {
    if (!selectedDay || selectedDay.isRestDay) return [];
    if (filterMuscle === 'all') return selectedDay.exercises;
    return selectedDay.exercises.filter(ex => ex.muscleGroup === filterMuscle);
  }, [selectedDay, filterMuscle]);

  // Filtered exercise library for modal
  const filteredLibrary = useMemo(() => {
    return EXERCISE_LIBRARY.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(librarySearchQuery.toLowerCase()) ||
        ex.equipment.toLowerCase().includes(librarySearchQuery.toLowerCase());
      const matchesMuscle = libraryMuscleFilter === 'all' || ex.muscleGroup === libraryMuscleFilter;
      return matchesSearch && matchesMuscle;
    });
  }, [librarySearchQuery, libraryMuscleFilter]);

  const handleSelectVersion = (versionId: string) => {
    const found = versions.find(v => v.id === versionId);
    if (found) {
      const updated = { ...found, isActive: true };
      saveProgramVersion(updated, false);
      onProgramChanged(updated);
    }
  };

  const handleCreateNewVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionName.trim()) return;

    const newVer: ProgramVersion = {
      id: `prog-ver-${Date.now()}`,
      versionNumber: versions.length + 1,
      versionName: newVersionName.trim(),
      changeSummary: newVersionSummary.trim() || 'Yeni sürüm',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      days: JSON.parse(JSON.stringify(activeProgram.days))
    };

    saveProgramVersion(newVer, true);
    onProgramChanged(newVer);
    setIsEditingVersionModal(false);
    setNewVersionName('');
    setNewVersionSummary('');
  };

  const confirmDeleteExercise = () => {
    if (!exerciseToDelete) return;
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

  const handleSaveEditedExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEx) return;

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

  const muscleLabelMap: Record<string, string> = {
    chest: 'Göğüs',
    back: 'Sırt',
    shoulders: 'Omuz',
    biceps: 'Biceps',
    triceps: 'Triceps',
    quads: 'Ön Bacak',
    hamstrings: 'Arka Bacak',
    calves: 'Kalf',
    glutes: 'Kalça',
    core: 'Karın',
    full_body: 'Tüm Vücut'
  };

  return (
    <div className="space-y-6 pb-44 max-w-5xl mx-auto">
      {/* Top Header & Architecture Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Layers className="w-3.5 h-3.5" />
            <span className="tracking-wide uppercase">Dönemsel Antrenman Mimarisi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight mt-0.5">
            Program & Egzersiz Matrisi
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            {activeProgram.versionName}
          </p>
        </div>

        {/* Action Bar (Responsive Liquid segmented bar, no overflow) */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2.5 w-full sm:w-auto">
          {/* Version Selector */}
          <div className="relative shrink min-w-0 max-w-[130px] xs:max-w-[160px] sm:max-w-[210px]">
            <select
              value={activeProgram.id}
              onChange={e => handleSelectVersion(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white/70 dark:bg-white/10 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-xs cursor-pointer truncate"
            >
              {versions.map(v => (
                <option key={v.id} value={v.id} className="dark:bg-[#15181F] text-zinc-900 dark:text-zinc-100">
                  v{v.versionNumber}: {v.versionName}
                </option>
              ))}
            </select>
          </div>

          {/* View Mode Toggle (Liquid segmented pill, perfectly compact on mobile) */}
          <div className="flex items-center p-0.5 bg-zinc-200/60 dark:bg-white/10 backdrop-blur-xl rounded-xl border border-zinc-300/40 dark:border-white/10 shadow-xs shrink-0">
            <button
              onClick={() => setViewMode('drawers')}
              className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === 'drawers'
                  ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
              title="Çekmece Görünümü (Sade & Düzenli)"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Çekmece</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
              title="Tablo Görünümü"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tablo</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
              title="Kart Görünümü"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Kart</span>
            </button>
          </div>

          {/* New Version Button */}
          <button
            onClick={() => setIsEditingVersionModal(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            title="Yeni Program Sürümü Oluştur"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Yeni</span>
            <span className="hidden sm:inline"> Sürüm</span>
          </button>
        </div>
      </div>

      {/* Day Selector Segmented Bar (Touch-friendly scroller) */}
      <div className="overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
        <div className="flex items-center gap-2.5 min-w-max py-0.5">
          {activeProgram.days.map(day => {
            const isSelected = day.id === selectedDayId;
            const dayParts = day.dayName.split(':');
            const dayTitle = dayParts[0]?.trim() || day.dayName;
            const daySubtitle = dayParts[1]?.trim() || (day.isRestDay ? 'Toparlanma' : 'Antrenman');

            return (
              <button
                key={day.id}
                type="button"
                onClick={() => {
                  setSelectedDayId(day.id);
                  setFilterMuscle('all');
                }}
                className={`flex flex-col text-left px-4 py-3 rounded-2xl text-xs transition-all duration-200 cursor-pointer min-w-[135px] sm:min-w-[150px] border active:scale-95 ${
                  isSelected
                    ? 'bg-zinc-900 text-white dark:bg-emerald-500/20 dark:text-zinc-100 border-zinc-900 dark:border-emerald-500/50 shadow-md ring-2 ring-emerald-500/25'
                    : 'bg-white dark:bg-[#15181F] text-zinc-700 dark:text-zinc-300 border-zinc-200/90 dark:border-zinc-800 shadow-xs hover:border-emerald-500/50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-extrabold text-xs">{dayTitle}</span>
                  {day.isRestDay ? (
                    <span className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-zinc-400'}`}>Dinlenme</span>
                  ) : (
                    <span className={`text-[10px] font-semibold tabular-numbers ${isSelected ? 'text-emerald-300' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {day.exercises.length} hareket
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] truncate mt-1 ${
                    isSelected
                      ? 'text-zinc-300 dark:text-emerald-400/90'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {daySubtitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Stats & Intelligence Ribbon (Apple Liquid Glass) */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-neutral-900 dark:text-white tracking-tight">
                {selectedDay.dayName}
              </h2>
              {selectedDay.isRestDay ? (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                  Dinlenme Günü
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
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
                className="p-1.5 rounded-xl text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Günün Adını, Tarihini ve Notunu Düzenle"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              {selectedDay.targetMuscles}
              {selectedDay.notes ? ` · ${selectedDay.notes}` : ''}
            </p>
          </div>

          {/* Quick Actions */}
          {!selectedDay.isRestDay && (
            <div className="flex items-center gap-2.5 shrink-0">
              {onStartWorkout && (
                <button
                  type="button"
                  onClick={() => onStartWorkout(selectedDay)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl btn-liquid-primary font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Antrenmanı Başlat</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAddExModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl btn-liquid-secondary text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Egzersiz Ekle</span>
              </button>
            </div>
          )}
        </div>

        {/* Density Metric Chips (Liquid Glass) */}
        {!selectedDay.isRestDay && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl border border-white/60 dark:border-white/5 shadow-xs">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-semibold uppercase tracking-wider">
                Toplam Hacim
              </span>
              <div className="text-base font-extrabold text-neutral-900 dark:text-white tabular-numbers mt-0.5">
                {dayStats.totalSets} <span className="text-xs font-normal text-neutral-400">Set</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl border border-white/60 dark:border-white/5 shadow-xs">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-semibold uppercase tracking-wider">
                Tahmini Seans
              </span>
              <div className="text-base font-extrabold text-neutral-900 dark:text-white tabular-numbers mt-0.5">
                ~{dayStats.estMinutes} <span className="text-xs font-normal text-neutral-400">dk</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl border border-white/60 dark:border-white/5 shadow-xs">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-semibold uppercase tracking-wider">
                Ortalama Dinlenme
              </span>
              <div className="text-base font-extrabold text-neutral-900 dark:text-white tabular-numbers mt-0.5">
                {dayStats.avgRest} <span className="text-xs font-normal text-neutral-400">sn</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl border border-white/60 dark:border-white/5 shadow-xs">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-semibold uppercase tracking-wider">
                Yoğunluk Profili
              </span>
              <div className="text-base font-extrabold text-neutral-900 dark:text-white mt-0.5">
                RIR 1–2 <span className="text-xs font-normal text-neutral-400">Tükenişe Yakın</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content: Table or Rest Day Card */}
      {selectedDay.isRestDay ? (
        <div className="p-8 sm:p-12 rounded-2xl bg-white dark:bg-[#111215] border border-neutral-200/80 dark:border-neutral-800 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-500 dark:text-neutral-400">
            <Clock className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              Dinlenme ve Kas Toparlanması
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Kas gelişimi ve sinir sistemi adaptasyonu dinlenme günlerinde gerçekleşir. Bugün yeterli protein, kaliteli uyku ve hafif esnemeye odaklanın.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-4 text-xs text-neutral-500">
            <span>💧 3–4 Litre Su</span>
            <span>·</span>
            <span>💤 8+ Saat Kaliteli Uyku</span>
            <span>·</span>
            <span>🚶 6.000–8.000 Aktif Adım</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Quick Muscle Group Filter Tabs & Drawer Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs -mx-1 px-1">
              <span className="text-zinc-400 text-[11px] font-medium hidden sm:inline">Filtre:</span>
              {['all', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'calves'].map(mg => {
                const label = mg === 'all' ? 'Tümü' : (muscleLabelMap[mg] || mg);
                const hasExercises = mg === 'all' || selectedDay.exercises.some(e => e.muscleGroup === mg);
                if (!hasExercises && mg !== 'all') return null;

                return (
                  <button
                    key={mg}
                    onClick={() => setFilterMuscle(mg)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filterMuscle === mg
                        ? 'bg-zinc-900 dark:bg-emerald-600 text-white font-semibold shadow-xs'
                        : 'bg-zinc-100 dark:bg-[#15181F] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 border border-zinc-200/60 dark:border-zinc-800/60'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              {viewMode === 'drawers' && (
                <button
                  type="button"
                  onClick={toggleAllDrawers}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Layers className="w-3 h-3" />
                  <span>{selectedDay.exercises.every(e => openDrawerIds[e.id]) ? 'Tümünü Kapat' : 'Tümünü Aç'}</span>
                </button>
              )}
              <span className="text-[11px] text-zinc-400 tabular-numbers whitespace-nowrap">
                {displayedExercises.length} / {selectedDay.exercises.length} hareket
              </span>
            </div>
          </div>

          {/* Conditional Views: Drawers (Default) | Table | Cards */}
          {viewMode === 'drawers' ? (
            /* Clean & Calm Accordion / Drawer View */
            <div className="space-y-2.5">
              {displayedExercises.map((exercise, index) => {
                const isOpen = openDrawerIds[exercise.id] ?? false;

                return (
                  <div
                    key={exercise.id}
                    className="rounded-2xl bg-white/85 dark:bg-[#15181F]/80 backdrop-blur-md border border-zinc-200/70 dark:border-zinc-800/70 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all overflow-hidden"
                  >
                    {/* Collapsed Drawer Header (Always clean and informative) */}
                    <div
                      onClick={() => toggleDrawer(exercise.id)}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Order badge */}
                        <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-bold text-xs flex items-center justify-center shrink-0 tabular-numbers">
                          {index + 1}
                        </div>

                        {/* Thumbnail */}
                        {(() => {
                          const libEx = EXERCISE_LIBRARY.find(e => e.id === exercise.id || e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim());
                          const img = (exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images')) ? exercise.imageUrl : (libEx?.imageUrl || exercise.imageUrl);
                          return img ? (
                            <img
                              src={img}
                              alt={exercise.name}
                              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0 border border-zinc-200 dark:border-zinc-700 shadow-xs"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 text-zinc-400">
                              <Dumbbell className="w-5 h-5" />
                            </div>
                          );
                        })()}

                        {/* Exercise Name & Tag */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {exercise.name}
                            </h4>
                            <a
                              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' form execution tutorial')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-md text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                              title={`${exercise.name} form videosunu YouTube'da izle`}
                              onClick={e => e.stopPropagation()}
                            >
                              <Youtube className="w-3.5 h-3.5" />
                            </a>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {muscleLabelMap[exercise.muscleGroup] || exercise.muscleGroup}
                            </span>
                            <span>·</span>
                            <span className="truncate">{exercise.equipment}</span>
                            {exercise.isUnilateral && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium">
                                Tek Taraflı
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right side pills & Chevron */}
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        {/* Target Sets & Reps Pill */}
                        <div className="text-right">
                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-numbers">
                            {exercise.targetSets} × {exercise.repRange}
                          </div>
                          <div className="text-[10px] text-zinc-400 flex items-center justify-end gap-1.5 mt-0.5">
                            <span>RIR {exercise.targetRir}</span>
                            <span>·</span>
                            <span>{exercise.restSeconds}s</span>
                          </div>
                        </div>

                        {/* Chevron Indicator */}
                        <div className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Drawer Content (Shown when expanded) */}
                    {isOpen && (
                      <div className="px-4 pb-4 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3.5 text-xs bg-zinc-50/40 dark:bg-zinc-900/30">
                        {/* Form Cues & Biomechanics */}
                        {exercise.formCues && (
                          <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-1">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100 block">
                              💡 Form İpucu & Biyomekanik Odak:
                            </span>
                            <p>{exercise.formCues}</p>
                          </div>
                        )}

                        {/* Drawer Actions Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                            <span>Sıralama:</span>
                            <button
                              onClick={() => handleMoveExercise(index, 'up')}
                              disabled={index === 0}
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 disabled:opacity-20 cursor-pointer transition-colors"
                              title="Yukarı Taşı"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleMoveExercise(index, 'down')}
                              disabled={index === selectedDay.exercises.length - 1}
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 disabled:opacity-20 cursor-pointer transition-colors"
                              title="Aşağı Taşı"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setEditingEx({ ...exercise })}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold transition-colors cursor-pointer text-xs"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 font-semibold transition-colors cursor-pointer text-xs"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Programdan Kaldır</span>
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
            <div className="rounded-3xl liquid-glass overflow-hidden border border-zinc-200/90 dark:border-white/10 shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-r from-zinc-100/90 via-zinc-50/70 to-zinc-100/90 dark:from-white/[0.05] dark:via-white/[0.02] dark:to-white/[0.05] text-zinc-500 dark:text-zinc-400 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3.5 px-3.5 w-12 text-center">#</th>
                      <th className="py-3.5 px-4 min-w-[240px]">Egzersiz & Hedef Kas</th>
                      <th className="py-3.5 px-3 text-center min-w-[120px]">Set × Tekrar</th>
                      <th className="py-3.5 px-3 text-center min-w-[110px]">Hedef RIR</th>
                      <th className="py-3.5 px-3 text-center min-w-[100px]">Dinlenme</th>
                      <th className="py-3.5 px-4 min-w-[200px]">Form İpucu</th>
                      <th className="py-3.5 px-4 w-32 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/50 dark:divide-white/5">
                    {displayedExercises.map((exercise, index) => {
                      const isExpanded = expandedCueId === exercise.id;
                      const rirNum = exercise.targetRir;
                      return (
                        <tr
                          key={exercise.id}
                          className="hover:bg-zinc-500/[0.03] dark:hover:bg-white/[0.03] transition-colors group"
                        >
                          {/* Order Index */}
                          <td className="py-3.5 px-3.5 text-center">
                            <div className="w-6 h-6 rounded-lg bg-zinc-100/80 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-center mx-auto text-xs font-bold text-zinc-600 dark:text-zinc-300 tabular-numbers">
                              {index + 1}
                            </div>
                          </td>

                          {/* Exercise Name & Muscle / Equipment */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {(() => {
                                const libEx = EXERCISE_LIBRARY.find(e => e.id === exercise.id || e.name.toLowerCase().trim() === exercise.name.toLowerCase().trim());
                                const img = (exercise.imageUrl && exercise.imageUrl.startsWith('/src/assets/images')) ? exercise.imageUrl : (libEx?.imageUrl || exercise.imageUrl);
                                return img ? (
                                  <img
                                    src={img}
                                    alt={exercise.name}
                                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-zinc-200/80 dark:border-white/10 shadow-2xs"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-center shrink-0 text-zinc-400">
                                    <Dumbbell className="w-5 h-5 text-emerald-500" />
                                  </div>
                                );
                              })()}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-zinc-900 dark:text-white text-xs sm:text-sm truncate">
                                    {exercise.name}
                                  </span>
                                  <a
                                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' form execution tutorial')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
                                    title={`${exercise.name} YouTube videosunu izle`}
                                    onClick={e => e.stopPropagation()}
                                  >
                                    <Youtube className="w-3.5 h-3.5" />
                                  </a>
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/20">
                                    {muscleLabelMap[exercise.muscleGroup] || exercise.muscleGroup}
                                  </span>
                                  <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                                  <span className="truncate">{exercise.equipment}</span>
                                  {exercise.isUnilateral && (
                                    <>
                                      <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                                      <span className="text-amber-600 dark:text-amber-400 font-semibold bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/20">
                                        Tek Taraflı
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Sets and Reps */}
                          <td className="py-3.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 font-bold text-xs text-zinc-900 dark:text-white tabular-numbers shadow-2xs">
                              <span className="text-zinc-900 dark:text-white">{exercise.targetSets} set</span>
                              <span className="text-zinc-400 font-normal">×</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{exercise.repRange}</span>
                            </div>
                          </td>

                          {/* Target RIR with Evidence-Based Color Coding */}
                          <td className="py-3.5 px-3 text-center">
                            {exercise.targetRir === '0' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-bold tabular-numbers shadow-2xs">
                                RIR 0 (Tükeniş)
                              </span>
                            ) : exercise.targetRir === '1' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[11px] font-bold tabular-numbers shadow-2xs">
                                RIR 1 (Limit)
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold tabular-numbers shadow-2xs">
                                RIR {exercise.targetRir}
                              </span>
                            )}
                          </td>

                          {/* Rest Time */}
                          <td className="py-3.5 px-3 text-center">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 tabular-numbers">
                              <Clock className="w-3 h-3 text-zinc-400" />
                              {exercise.restSeconds} sn
                            </span>
                          </td>

                          {/* Form Cues */}
                          <td className="py-3.5 px-4">
                            <div
                              onClick={() => setExpandedCueId(isExpanded ? null : exercise.id)}
                              className="cursor-pointer group/cue p-2 rounded-xl bg-zinc-50/80 dark:bg-white/[0.02] border border-zinc-200/50 dark:border-white/5 hover:border-emerald-500/30 transition-all"
                              title="Tıklayarak ipucunu genişletin"
                            >
                              <p
                                className={`text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug ${
                                  isExpanded ? '' : 'line-clamp-2'
                                }`}
                              >
                                {exercise.formCues || '—'}
                              </p>
                              {exercise.formCues && exercise.formCues.length > 50 && (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-1 group-hover/cue:underline">
                                  {isExpanded ? 'Daha az göster' : 'Tümünü oku...'}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Row Action Controls */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleMoveExercise(index, 'up')}
                                disabled={index === 0}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer transition-colors"
                                title="Yukarı Taşı"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleMoveExercise(index, 'down')}
                                disabled={index === selectedDay.exercises.length - 1}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-20 cursor-pointer transition-colors"
                                title="Aşağı Taşı"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingEx({ ...exercise })}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
                                title="Düzenle"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                                title="Programdan Kaldır"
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
            /* Cards View for Quick Mobile Glance */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedExercises.map((exercise, index) => (
                <div
                  key={exercise.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#111215] border border-neutral-200/80 dark:border-neutral-800 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {exercise.imageUrl ? (
                      <img
                        src={exercise.imageUrl}
                        alt={exercise.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-neutral-200 dark:border-neutral-700"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0 text-neutral-400">
                        <Dumbbell className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-neutral-400 tabular-numbers">
                          #{index + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingEx({ ...exercise })}
                            className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setExerciseToDelete({ id: exercise.id, name: exercise.name })}
                            className="p-1 text-neutral-400 hover:text-rose-500 cursor-pointer"
                            title="Programdan Kaldır"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                          {exercise.name}
                        </h4>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' form execution tutorial')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-md text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                          title={`${exercise.name} YouTube videosunu izle`}
                          onClick={e => e.stopPropagation()}
                        >
                          <Youtube className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {muscleLabelMap[exercise.muscleGroup] || exercise.muscleGroup} · {exercise.equipment}
                      </p>
                    </div>
                  </div>

                  {/* Metrics Badges */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-xl bg-neutral-50 dark:bg-[#16171B] text-center text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Set × Tekrar</span>
                      <span className="font-bold tabular-numbers text-neutral-800 dark:text-neutral-200">
                        {exercise.targetSets} × {exercise.repRange}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Hedef RIR</span>
                      <span className="font-bold tabular-numbers text-neutral-800 dark:text-neutral-200">
                        {exercise.targetRir}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Dinlenme</span>
                      <span className="font-bold tabular-numbers text-neutral-800 dark:text-neutral-200">
                        {exercise.restSeconds}s
                      </span>
                    </div>
                  </div>

                  {exercise.formCues && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      💡 {exercise.formCues}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Exercise Modal (With instant search and category filter) */}
      {showAddExModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-3xl bg-white dark:bg-[#111215] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">
                  Egzersiz Kütüphanesinden Ekle
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Hedef gün: {selectedDay.dayName}
                </p>
              </div>
              <button
                onClick={() => setShowAddExModal(false)}
                className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search and Filter Inputs */}
            <div className="p-4 bg-neutral-50/70 dark:bg-[#16171B]/70 border-b border-neutral-100 dark:border-neutral-800 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Egzersiz adı veya ekipman ara (örn: Dumbbell, Incline)..."
                  value={librarySearchQuery}
                  onChange={e => setLibrarySearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#111215] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-neutral-600"
                />
              </div>

              {/* Muscle filter pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {['all', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'calves', 'glutes'].map(mg => (
                  <button
                    key={mg}
                    onClick={() => setLibraryMuscleFilter(mg)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      libraryMuscleFilter === mg
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold'
                        : 'bg-white dark:bg-[#18191E] text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {mg === 'all' ? 'Tümü' : (muscleLabelMap[mg] || mg)}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise List */}
            <div className="overflow-y-auto p-4 space-y-2 flex-1">
              {filteredLibrary.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  Aradığınız kriterlere uygun egzersiz bulunamadı.
                </div>
              ) : (
                filteredLibrary.map(ex => (
                  <div
                    key={ex.id}
                    onClick={() => handleAddExerciseToDay(ex)}
                    className="p-3 rounded-2xl hover:bg-neutral-50 dark:hover:bg-[#18191E] border border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      {ex.imageUrl && (
                        <img
                          src={ex.imageUrl}
                          alt={ex.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-neutral-200 dark:border-neutral-700"
                        />
                      )}
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {ex.name}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 mt-0.5 tabular-numbers">
                          <span>{muscleLabelMap[ex.muscleGroup] || ex.muscleGroup}</span>
                          <span>·</span>
                          <span>{ex.equipment}</span>
                          <span>·</span>
                          <span>{ex.targetSets} set × {ex.repRange}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-600 hover:text-white transition-colors shrink-0"
                    >
                      + Ekle
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Exercise Modal */}
      {editingEx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111215] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">
                Egzersizi Düzenle
              </h3>
              <button
                onClick={() => setEditingEx(null)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedExercise} className="space-y-3.5 text-xs">
              <div>
                <label className="text-neutral-500 font-semibold block mb-1">Egzersiz Adı</label>
                <input
                  type="text"
                  value={editingEx.name}
                  onChange={e => setEditingEx({ ...editingEx, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-500 font-semibold block mb-1">Hedef Set</label>
                  <input
                    type="number"
                    value={editingEx.targetSets}
                    onChange={e => setEditingEx({ ...editingEx, targetSets: parseInt(e.target.value) || 1 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs tabular-numbers focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-neutral-500 font-semibold block mb-1">Tekrar Aralığı</label>
                  <input
                    type="text"
                    value={editingEx.repRange}
                    onChange={e => setEditingEx({ ...editingEx, repRange: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs tabular-numbers focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-500 font-semibold block mb-1">Hedef RIR</label>
                  <input
                    type="text"
                    value={editingEx.targetRir}
                    onChange={e => setEditingEx({ ...editingEx, targetRir: e.target.value })}
                    placeholder="örn: 2 / 2 / 1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs tabular-numbers focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-neutral-500 font-semibold block mb-1">Dinlenme (sn)</label>
                  <input
                    type="number"
                    value={editingEx.restSeconds}
                    onChange={e => setEditingEx({ ...editingEx, restSeconds: parseInt(e.target.value) || 60 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs tabular-numbers focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-neutral-500 font-semibold block mb-1">Teknik & Form İpucu</label>
                <textarea
                  rows={3}
                  value={editingEx.formCues || ''}
                  onChange={e => setEditingEx({ ...editingEx, formCues: e.target.value })}
                  placeholder="Kusursuz form için püf noktalar..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white text-xs leading-relaxed focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingEx(null)}
                  className="px-4 py-2 rounded-xl font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 shadow-sm"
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
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15181F] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Egzersizi Çıkar
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">{exerciseToDelete.name}</span> egzersizini {selectedDay.dayName} gününden çıkarmak istediğinize emin misiniz?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExerciseToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDeleteExercise}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-xs active:scale-95"
              >
                Evet, Çıkar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Name & Notes Editing Modal */}
      {isEditingDayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15181F] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Günü ve Notu Düzenle
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingDayModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDayEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-zinc-500 font-semibold block mb-1">
                  Gün Başlığı / Adı
                </label>
                <input
                  type="text"
                  required
                  value={dayEditName}
                  onChange={e => setDayEditName(e.target.value)}
                  placeholder="örn: Salı: Upper A (Kaydırıldı)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-zinc-400 mt-1 block">
                  İstediğiniz gün adını veya erteleme notunu yazabilirsiniz.
                </span>
              </div>

              <div>
                <label className="text-zinc-500 font-semibold block mb-1">
                  Hedef Kaslar / Açıklama
                </label>
                <input
                  type="text"
                  value={dayEditMuscles}
                  onChange={e => setDayEditMuscles(e.target.value)}
                  placeholder="örn: Göğüs, Sırt, Omuz..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-zinc-500 font-semibold block mb-1">
                  Güne Özel Notlar
                </label>
                <textarea
                  rows={3}
                  value={dayEditNotes}
                  onChange={e => setDayEditNotes(e.target.value)}
                  placeholder="örn: Pazartesi gidemedim bu yüzden Salı yapıldı. Kol için ekstra 1 set eklendi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800">
                <input
                  type="checkbox"
                  id="dayIsRestCheck"
                  checked={dayEditIsRest}
                  onChange={e => setDayEditIsRest(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="dayIsRestCheck" className="text-xs text-zinc-700 dark:text-zinc-300 font-medium cursor-pointer">
                  Bu günü Dinlenme / Toparlanma Günü yap
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditingDayModal(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs cursor-pointer active:scale-95"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Version Creation Modal */}
      {isEditingVersionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111215] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">
                Yeni Program Sürümü Oluştur
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                Mevcut programınız kopyalanır ve yeni sürüm numarası ile kaydedilir. Eski antrenman geçmişiniz korunur.
              </p>
            </div>

            <form onSubmit={handleCreateNewVersion} className="space-y-3.5 text-xs">
              <div>
                <label className="text-neutral-500 font-semibold block mb-1">Sürüm Adı</label>
                <input
                  type="text"
                  placeholder="örn: Hipertrofi Döngüsü v2"
                  value={newVersionName}
                  onChange={e => setNewVersionName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white font-semibold text-xs focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-neutral-500 font-semibold block mb-1">Değişiklik Notu</label>
                <input
                  type="text"
                  placeholder="örn: Göğüs hacmi ve yan omuz setleri artırıldı"
                  value={newVersionSummary}
                  onChange={e => setNewVersionSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#18191E] text-neutral-900 dark:text-white text-xs focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsEditingVersionModal(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 shadow-sm"
                >
                  Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
