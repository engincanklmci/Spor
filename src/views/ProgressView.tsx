import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Scale,
  Dumbbell,
  Plus,
  Trash2,
  Activity,
  Flame,
  Target,
  Info,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Crown,
  BarChart3,
  Layers,
  Calendar,
  Sparkles,
  Award,
  ChevronRight,
  Camera,
  BatteryCharging,
  Zap
} from 'lucide-react';
import { BodyMeasurement, WorkoutSession, WorkoutExerciseRecord } from '../types';
import {
  getBodyMeasurements,
  saveBodyMeasurement,
  deleteBodyMeasurement,
  getWorkoutSessions,
  getTransformationPhotos
} from '../lib/storage';
import {
  calculateWeightMovingAverages,
  calculateExerciseStats
} from '../lib/analytics';
import { calculateDeloadAnalysis } from '../lib/fatigueAnalysis';
import { TransformationCompareModal } from '../components/TransformationCompareModal';

type BodybuildingPhase = 'bulk' | 'cut' | 'recomp';

export const ProgressView: React.FC = () => {
  // Reactive measurements state so add & delete update the screen immediately
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>(() => getBodyMeasurements());
  const sessions = useMemo(() => getWorkoutSessions().filter(s => s.status === 'completed'), []);

  const [phase, setPhase] = useState<BodybuildingPhase>('bulk');
  const [weightTimeRange, setWeightTimeRange] = useState<'7' | '14' | '30' | 'all'>('14');
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [activeMetricTab, setActiveMetricTab] = useState<'chart' | 'table'>('chart');
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState(false);
  const [showTransformationModal, setShowTransformationModal] = useState(false);
  const [measurementToDelete, setMeasurementToDelete] = useState<string | null>(null);

  const deloadAnalysis = useMemo(() => calculateDeloadAnalysis(sessions), [sessions]);
  const transformationCount = useMemo(() => getTransformationPhotos().length, [showTransformationModal]);

  // Form states
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newWeight, setNewWeight] = useState('');
  const [newWaist, setNewWaist] = useState('');
  const [newArm, setNewArm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Exercise 1RM selection
  const exerciseNamesSet = new Set<string>();
  sessions.forEach(s => s.exercises.forEach(e => exerciseNamesSet.add(e.name)));
  const allExerciseNames = Array.from(exerciseNamesSet).sort();

  const [selectedExerciseName, setSelectedExerciseName] = useState<string>(
    allExerciseNames[0] || 'Incline Dumbbell Press'
  );

  const weightAverages = useMemo(() => {
    return calculateWeightMovingAverages(measurements);
  }, [measurements]);

  // Bodybuilding Velocity & Hypertrophy Phase Analytics
  const bodybuildingMetrics = useMemo(() => {
    if (weightAverages.length === 0) {
      return {
        currentMA: 0,
        weeklyVelocity: 0,
        monthlyChange: 0,
        statusText: 'Veri bekleniyor',
        statusColor: 'text-zinc-400',
        phaseEvaluation: 'Henüz yeterli tartı verisi yok'
      };
    }

    const latest = weightAverages[weightAverages.length - 1];
    const currentMA = latest.rollingAvg7Day;

    // Compare with 7 days ago (or earliest available)
    const sevenDaysAgoItem = weightAverages.length >= 7
      ? weightAverages[weightAverages.length - 7]
      : weightAverages[0];

    const dayDiff = Math.max(
      1,
      Math.round(
        (new Date(latest.date).getTime() - new Date(sevenDaysAgoItem.date).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );

    // Normalize to 7 days velocity
    const delta = latest.rollingAvg7Day - sevenDaysAgoItem.rollingAvg7Day;
    const weeklyVelocity = dayDiff >= 3 ? (delta / dayDiff) * 7 : delta;

    // 30 days change
    const thirtyDaysAgoItem = weightAverages.length >= 30
      ? weightAverages[weightAverages.length - 30]
      : weightAverages[0];
    const monthlyChange = latest.rollingAvg7Day - thirtyDaysAgoItem.rollingAvg7Day;

    let statusText = 'Dengeli';
    let statusColor = 'text-[#299B68] dark:text-[#36B878]';
    let phaseEvaluation = '';

    if (phase === 'bulk') {
      if (weeklyVelocity >= 0.15 && weeklyVelocity <= 0.38) {
        statusText = 'Optimal Lean Bulk Hızı';
        statusColor = 'text-[#299B68] dark:text-[#36B878]';
        phaseEvaluation = 'Haftalık +0.20 – +0.35 kg aralığı kas protein sentezini maksimize ederken yağ depolanmasını minimumda tutar.';
      } else if (weeklyVelocity > 0.38) {
        statusText = 'Hızlı Artış (Yağlanma Riski)';
        statusColor = 'text-amber-500';
        phaseEvaluation = 'Haftada +0.40 kg üzeri kilo alımında kazanılan dokunun büyük kısmı yağ hücresidir. Kaloriyi hafifçe düşürmeyi değerlendirin.';
      } else {
        statusText = 'Düşük Hacim Hızı';
        statusColor = 'text-blue-500';
        phaseEvaluation = 'Kilo artışı hedeflenen hipertrofi temposunun altında. Antrenman performansını beslemek için karbonhidrat miktarını artırın.';
      }
    } else if (phase === 'cut') {
      if (weeklyVelocity <= -0.35 && weeklyVelocity >= -0.75) {
        statusText = 'Optimal Definasyon Hızı';
        statusColor = 'text-[#299B68] dark:text-[#36B878]';
        phaseEvaluation = 'Haftalık -0.40 – -0.70 kg yağ yakım temposu kas kütlesini ve antrenmandaki 1RM gücünü korur.';
      } else if (weeklyVelocity < -0.75) {
        statusText = 'Çok Hızlı Kayıp (Kas Kaybı Riski)';
        statusColor = 'text-rose-500';
        phaseEvaluation = 'Haftada -0.80 kg üzeri kayıplar glikojen depolarını tüketir ve kas katabolizmasına (erimesine) yol açabilir.';
      } else {
        statusText = 'Yavaş Yağ Yakımı / Plato';
        statusColor = 'text-amber-500';
        phaseEvaluation = 'Kilo düşüşü yavaşladı. Günlük NEAT aktivitenizi (adım sayısı) gözden geçirin.';
      }
    } else {
      // Recomp
      if (Math.abs(weeklyVelocity) <= 0.15) {
        statusText = 'Kusursuz Kompozisyon Koruma';
        statusColor = 'text-[#299B68] dark:text-[#36B878]';
        phaseEvaluation = 'Vücut ağırlığı sabit seyrederken antrenmandaki progressive overload ile kas kazanımı ve yağ yakımı aynı anda devam eder.';
      } else {
        statusText = weeklyVelocity > 0 ? 'Hafif Kilo Artışı' : 'Hafif Kilo Azalışı';
        statusColor = 'text-blue-500';
        phaseEvaluation = 'Ağırlık dengelenme sürecinde. Aynadaki görünüm ve bel çevresi ölçümüne odaklanın.';
      }
    }

    return {
      currentMA,
      weeklyVelocity,
      monthlyChange,
      statusText,
      statusColor,
      phaseEvaluation
    };
  }, [weightAverages, phase]);

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const normalized = newWeight.replace(',', '.').trim();
    const weight = parseFloat(normalized);
    if (isNaN(weight) || weight < 20 || weight > 300) {
      setFormError('Lütfen geçerli bir ağırlık girin (örn: 82.5)');
      return;
    }

    const waist = newWaist ? parseFloat(newWaist.replace(',', '.')) : '';
    const arm = newArm ? parseFloat(newArm.replace(',', '.')) : '';

    const record: BodyMeasurement = {
      id: `bm-${Date.now()}`,
      measurementDate: newDate,
      weightKg: weight,
      waistCm: waist,
      armCm: arm,
      createdAt: new Date().toISOString()
    };

    saveBodyMeasurement(record);
    setMeasurements(getBodyMeasurements());
    setShowAddMeasurementModal(false);
    setNewWeight('');
    setNewWaist('');
    setNewArm('');
  };

  const handleConfirmDelete = () => {
    if (!measurementToDelete) return;
    deleteBodyMeasurement(measurementToDelete);
    setMeasurements(getBodyMeasurements());
    setMeasurementToDelete(null);
  };

  // Exercise 1RM history
  const exerciseHistory: {
    date: string;
    dayName: string;
    stats: ReturnType<typeof calculateExerciseStats>;
    sets: WorkoutExerciseRecord['sets'];
  }[] = [];

  const sortedSessions = [...sessions].sort((a, b) => (a.sessionDate > b.sessionDate ? 1 : -1));

  sortedSessions.forEach(s => {
    const ex = s.exercises.find(e => e.name.toLowerCase() === selectedExerciseName.toLowerCase());
    if (ex && ex.sets.some(st => st.isCompleted && st.weightKg !== '')) {
      exerciseHistory.push({
        date: s.sessionDate,
        dayName: s.dayName,
        stats: calculateExerciseStats(ex),
        sets: ex.sets.filter(st => st.isCompleted)
      });
    }
  });

  // SVG Chart Geometry Calculations for Weight Trend
  const chartData = useMemo(() => {
    if (weightAverages.length === 0) return null;
    const sliceCount =
      weightTimeRange === '7' ? 7 :
      weightTimeRange === '14' ? 14 :
      weightTimeRange === '30' ? 30 :
      weightAverages.length;

    const slice = weightAverages.slice(-sliceCount);
    const weights = slice.map(d => d.weight);
    const movingAvgs = slice.map(d => d.rollingAvg7Day);
    const allVals = [...weights, ...movingAvgs];

    const min = Math.floor(Math.min(...allVals) - 0.8);
    const max = Math.ceil(Math.max(...allVals) + 0.8);
    const range = max - min || 1;

    const width = 500;
    const height = 200;
    const paddingX = 35;
    const paddingY = 30;
    const usableW = width - paddingX * 2;
    const usableH = height - paddingY * 2;

    const getX = (idx: number) => {
      if (slice.length === 1) return width / 2;
      return paddingX + (idx / (slice.length - 1)) * usableW;
    };

    const getY = (val: number) => {
      return paddingY + usableH - ((val - min) / range) * usableH;
    };

    // Smooth cubic bezier path for 7-day Moving Average
    const maPoints = slice.map((d, i) => ({ x: getX(i), y: getY(d.rollingAvg7Day) }));
    let maPath = '';
    if (maPoints.length > 0) {
      maPath = `M ${maPoints[0].x} ${maPoints[0].y}`;
      for (let i = 0; i < maPoints.length - 1; i++) {
        const p0 = maPoints[i === 0 ? 0 : i - 1];
        const p1 = maPoints[i];
        const p2 = maPoints[i + 1];
        const p3 = maPoints[i + 2 < maPoints.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        maPath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
      }
    }

    // Connect raw daily weights with subtle line
    let rawPath = '';
    if (slice.length > 0) {
      rawPath = `M ${getX(0)} ${getY(slice[0].weight)}`;
      for (let i = 1; i < slice.length; i++) {
        rawPath += ` L ${getX(i)} ${getY(slice[i].weight)}`;
      }
    }

    // Area fill path
    const areaPath = maPoints.length > 0
      ? `${maPath} L ${maPoints[maPoints.length - 1].x} ${height - paddingY} L ${maPoints[0].x} ${height - paddingY} Z`
      : '';

    return {
      slice,
      min,
      max,
      width,
      height,
      paddingX,
      paddingY,
      getX,
      getY,
      maPath,
      rawPath,
      areaPath,
      maPoints
    };
  }, [weightAverages, weightTimeRange]);

  // Strength & 1RM Progression Chart Geometry for Selected Exercise
  const strengthChartData = useMemo(() => {
    if (exerciseHistory.length === 0) return null;
    const historySlice = exerciseHistory.slice(-10);
    const oneRMs = historySlice.map(h => h.stats.bestEstimated1RM);
    const max1RM = Math.max(...oneRMs, 1);
    const min1RM = Math.max(0, Math.floor(Math.min(...oneRMs) - 5));
    const range = (max1RM - min1RM) || 1;

    const width = 500;
    const height = 180;
    const paddingX = 35;
    const paddingY = 28;
    const usableW = width - paddingX * 2;
    const usableH = height - paddingY * 2;

    const getX = (idx: number) => {
      if (historySlice.length === 1) return width / 2;
      return paddingX + (idx / (historySlice.length - 1)) * usableW;
    };
    const getY = (val: number) => {
      return paddingY + usableH - ((val - min1RM) / range) * usableH;
    };

    const points = historySlice.map((h, i) => ({
      x: getX(i),
      y: getY(h.stats.bestEstimated1RM),
      val: h.stats.bestEstimated1RM,
      date: h.date,
      volume: h.stats.totalVolume,
      isPR: h.stats.bestEstimated1RM === max1RM
    }));

    let path = '';
    if (points.length > 0) {
      path = `M ${points[0].x} ${points[0].y}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? 0 : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
      }
    }

    const areaPath = points.length > 0
      ? `${path} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`
      : '';

    return {
      points,
      path,
      areaPath,
      min1RM,
      max1RM,
      width,
      height,
      paddingX,
      paddingY
    };
  }, [exerciseHistory]);

  // Weekly Muscle Group Volume Distribution (Evidence-Based Hypertrophy Sets)
  const weeklyMuscleVolume = useMemo(() => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const dateLimit = oneWeekAgo.toISOString().split('T')[0];

    const volumeMap: Record<string, number> = {
      chest: 0,
      back: 0,
      shoulders: 0,
      quads: 0,
      hamstrings: 0,
      biceps: 0,
      triceps: 0,
      calves: 0,
      core: 0
    };

    sessions
      .filter(s => s.sessionDate >= dateLimit)
      .forEach(s => {
        s.exercises.forEach(ex => {
          const mg = ex.muscleGroup.toLowerCase();
          const completedCount = ex.sets.filter(st => st.isCompleted).length;
          if (volumeMap[mg] !== undefined) {
            volumeMap[mg] += completedCount;
          } else if (mg.includes('leg') || mg.includes('bacak')) {
            volumeMap.quads += completedCount;
          }
        });
      });

    return [
      { key: 'chest', label: 'Göğüs', sets: volumeMap.chest, target: 14, color: 'from-[#FF650B] to-[#F59B38]' },
      { key: 'back', label: 'Sırt & Kanat', sets: volumeMap.back, target: 16, color: 'from-zinc-700 to-zinc-500 dark:from-zinc-400 dark:to-zinc-600' },
      { key: 'shoulders', label: 'Omuz (Deltoid)', sets: volumeMap.shoulders, target: 14, color: 'from-[#FF650B] to-[#F59B38]' },
      { key: 'quads', label: 'Ön Bacak (Quads)', sets: volumeMap.quads, target: 12, color: 'from-[#FF650B] to-[#F59B38]' },
      { key: 'hamstrings', label: 'Arka Bacak & Glute', sets: volumeMap.hamstrings, target: 12, color: 'from-zinc-600 to-zinc-400' },
      { key: 'arms', label: 'Kol (Biceps & Triceps)', sets: volumeMap.biceps + volumeMap.triceps, target: 16, color: 'from-[#FF650B] to-[#F59B38]' },
      { key: 'core', label: 'Karın (Core)', sets: volumeMap.core, target: 8, color: 'from-[#F59B38] to-[#FF650B]' }
    ];
  }, [sessions]);

  return (
    <div className="space-y-6 pb-40 max-w-5xl mx-auto font-body">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-widest font-body">
            HİPERTROFİ & VÜCUT KOMPOZİSYONU
          </span>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)]">
            GELİŞİM VE İLERLEME.
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-body">
            Glikojen dalgalanmalarından arındırılmış 7 günlük hareketli kilo eğilimi ve 1RM güç gelişimi
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => setShowTransformationModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl btn-titanium-secondary font-bold text-xs cursor-pointer shadow-2xs font-body"
            title="Önce / Sonra Form Fotoğrafları Karşılaştırma"
          >
            <Camera className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Form Albümü ({transformationCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddMeasurementModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl btn-titanium-primary font-bold text-xs cursor-pointer shadow-md font-body"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tartı / Ölçüm Ekle</span>
          </button>
        </div>
      </div>

      {/* 1. Bodybuilding Domain-Specific Weight & Composition Hub */}
      <div className="p-5 sm:p-6 rounded-3xl titanium-card shadow-lg space-y-5">
        {/* Card Header & Hypertrophy Phase Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center shrink-0 border border-orange-500/20">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display italic uppercase tracking-tight text-[var(--text-main)]">
                HİPERTROFİ KİLO EĞİLİMİ (7D-MA).
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)] font-body">
                Su/tuz dalgalanmaları filtrelenmiş net doku değişimi
              </span>
            </div>
          </div>

          {/* Phase Segmented Buttons */}
          <div className="inline-flex p-1 bg-zinc-100 dark:bg-black/30 rounded-2xl gap-1 border border-[var(--border-subtle)] shadow-xs self-start sm:self-auto font-body">
            <button
              type="button"
              onClick={() => setPhase('bulk')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                phase === 'bulk'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
            >
              Lean Bulk
            </button>
            <button
              type="button"
              onClick={() => setPhase('cut')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                phase === 'cut'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
            >
              Definasyon
            </button>
            <button
              type="button"
              onClick={() => setPhase('recomp')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                phase === 'recomp'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
            >
              Recomp
            </button>
          </div>
        </div>

        {/* 3 Bodybuilding Velocity Metric Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block font-body">
              Gerçek Doku Ağırlığı
            </span>
            <div className="text-2xl font-display italic tracking-tight text-[var(--text-main)] tabular-numbers mt-0.5">
              {bodybuildingMetrics.currentMA > 0 ? `${bodybuildingMetrics.currentMA} kg` : '-- kg'}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block font-body">
              7 günlük hareketli ortalama
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block font-body">
              Haftalık Değişim Hızı
            </span>
            <div className="flex items-center gap-1 text-2xl font-display italic tracking-tight text-[var(--text-main)] tabular-numbers mt-0.5">
              {bodybuildingMetrics.weeklyVelocity > 0 ? (
                <ArrowUpRight className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
              ) : bodybuildingMetrics.weeklyVelocity < 0 ? (
                <ArrowDownRight className="w-5 h-5 text-rose-500 shrink-0" />
              ) : (
                <Minus className="w-4 h-4 text-zinc-400 shrink-0" />
              )}
              <span>
                {bodybuildingMetrics.weeklyVelocity > 0 ? '+' : ''}
                {bodybuildingMetrics.weeklyVelocity.toFixed(2)} kg
              </span>
              <span className="text-xs font-normal text-[var(--text-muted)] font-body">/hf</span>
            </div>
            <span className={`text-[10px] font-bold mt-0.5 block font-body ${bodybuildingMetrics.weeklyVelocity > 0 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`}>
              {bodybuildingMetrics.statusText}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block font-body">
              30 Günlük Net Delta
            </span>
            <div className="text-2xl font-display italic tracking-tight text-[var(--text-main)] tabular-numbers mt-0.5">
              {bodybuildingMetrics.monthlyChange > 0 ? '+' : ''}
              {bodybuildingMetrics.monthlyChange.toFixed(2)} kg
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block font-body">
              Son 1 aylık doku kazancı/kaybı
            </span>
          </div>
        </div>

        {/* Phase Science Explanation Card */}
        <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-start gap-2.5 font-body">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <p className="text-xs text-[var(--text-main)] leading-relaxed">
            <strong className="font-bold text-[var(--accent-primary)]">
              Bilimsel Değerlendirme:
            </strong>{' '}
            {bodybuildingMetrics.phaseEvaluation}
          </p>
        </div>

        {/* Interactive Chart & Table Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 font-body">
          {/* Time Range Pills */}
          <div className="inline-flex p-1 bg-zinc-100 dark:bg-black/30 rounded-2xl gap-1 border border-[var(--border-subtle)] shadow-xs self-start">
            {[
              { id: '7', label: '7 Gün' },
              { id: '14', label: '14 Gün' },
              { id: '30', label: '30 Gün' },
              { id: 'all', label: 'Tümü' }
            ].map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => setWeightTimeRange(r.id as any)}
                className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  weightTimeRange === r.id
                    ? 'bg-white dark:bg-[#202328] text-[var(--accent-primary)] shadow-xs font-bold border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Chart / Table View Mode Toggle */}
          <div className="inline-flex p-1 bg-zinc-100 dark:bg-black/30 rounded-2xl gap-1 border border-[var(--border-subtle)] shadow-xs self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveMetricTab('chart')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeMetricTab === 'chart'
                  ? 'bg-white dark:bg-[#202328] text-[var(--accent-primary)] shadow-xs font-bold border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Trend Grafiği</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMetricTab('table')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeMetricTab === 'table'
                  ? 'bg-white dark:bg-[#202328] text-[var(--accent-primary)] shadow-xs font-bold border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Veri Tablosu</span>
            </button>
          </div>
        </div>

        {/* Dedicated Bodybuilding SVG Chart or Table */}
        {chartData && chartData.slice.length > 0 ? (
          activeMetricTab === 'chart' ? (
            <div className="space-y-3">
              <div className="p-4 sm:p-5 rounded-3xl bg-white/50 dark:bg-black/20 border border-zinc-200/80 dark:border-white/10 relative shadow-inner overflow-hidden">
                {/* Chart Header Legend & Range Stats */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-3 px-1 font-body">
                  <div className="flex items-center gap-3 sm:gap-5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-[var(--accent-primary)] shadow-[0_0_8px_rgba(255,101,11,0.5)]" />
                      <span className="font-bold text-[var(--text-main)]">
                        7D-MA Trend Eğilimi
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-[var(--metal-grey)] bg-white dark:bg-zinc-800" />
                      <span className="text-[var(--text-secondary)]">Günlük Tartı</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-secondary)] tabular-numbers">
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      Min: {chartData.min} kg
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      Maks: {chartData.max} kg
                    </span>
                  </div>
                </div>

                {/* SVG Visual Graphic */}
                <div className="w-full overflow-hidden">
                  <svg
                    viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                    className="w-full h-48 sm:h-52 overflow-visible select-none"
                  >
                    <defs>
                      <linearGradient id="bodybuildingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF650B" stopOpacity="0.30" />
                        <stop offset="60%" stopColor="#FF650B" stopOpacity="0.08" />
                        <stop offset="100%" stopColor="#FF650B" stopOpacity="0.0" />
                      </linearGradient>
                      <filter id="titaniumOrangeGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#FF650B" floodOpacity="0.45" />
                      </filter>
                    </defs>

                    {/* Horizontal Grid Lines with Pill Labels */}
                    {[0.2, 0.4, 0.6, 0.8].map(ratio => {
                      const y = chartData.paddingY + (chartData.height - chartData.paddingY * 2) * ratio;
                      const val = (chartData.max - ratio * (chartData.max - chartData.min)).toFixed(1);
                      return (
                        <g key={ratio}>
                          <line
                            x1={chartData.paddingX}
                            y1={y}
                            x2={chartData.width - chartData.paddingX}
                            y2={y}
                            stroke="currentColor"
                            strokeDasharray="4 4"
                            className="text-zinc-300/80 dark:text-zinc-700/60"
                          />
                          <text
                            x={chartData.paddingX - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="text-[9px] fill-[var(--text-muted)] font-mono font-semibold tabular-numbers"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {/* Soft Area fill under 7D-MA curve */}
                    {chartData.areaPath && (
                      <path d={chartData.areaPath} fill="url(#bodybuildingAreaGrad)" />
                    )}

                    {/* Raw daily weigh-ins dotted connector line */}
                    {chartData.rawPath && (
                      <path
                        d={chartData.rawPath}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        className="text-zinc-400 dark:text-zinc-600"
                      />
                    )}

                    {/* 7D Moving average smooth glowing curve */}
                    {chartData.maPath && (
                      <path
                        d={chartData.maPath}
                        fill="none"
                        stroke="#FF650B"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        filter="url(#titaniumOrangeGlow)"
                      />
                    )}

                    {/* Interactive Point Nodes */}
                    {chartData.slice.map((d, i) => {
                      const cx = chartData.getX(i);
                      const cy = chartData.getY(d.weight);
                      const maY = chartData.getY(d.rollingAvg7Day);
                      const isSelected = selectedPointIndex === i;

                      return (
                        <g key={d.date + i} className="cursor-pointer" onClick={() => setSelectedPointIndex(i)}>
                          {/* Active vertical cursor line */}
                          {isSelected && (
                            <line
                              x1={cx}
                              y1={chartData.paddingY}
                              x2={cx}
                              y2={chartData.height - chartData.paddingY}
                              stroke="#FF650B"
                              strokeWidth="1.5"
                              strokeDasharray="3 3"
                            />
                          )}

                          {/* Raw daily weight node */}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isSelected ? 5.5 : 4}
                            className="fill-white dark:fill-[#17191C] stroke-zinc-400 dark:stroke-zinc-500 hover:stroke-[var(--accent-primary)] transition-all"
                            strokeWidth="2.2"
                          />

                          {/* 7D Moving average node */}
                          <circle
                            cx={cx}
                            cy={maY}
                            r={isSelected ? 5.5 : 3.5}
                            fill="#FF650B"
                            stroke="#ffffff"
                            strokeWidth={isSelected ? '2' : '1'}
                          />

                          {/* Date label at bottom */}
                          <text
                            x={cx}
                            y={chartData.height - 8}
                            textAnchor="middle"
                            className={`text-[9px] font-mono tabular-numbers ${
                              isSelected
                                ? 'fill-[var(--accent-primary)] font-bold'
                                : 'fill-[var(--text-muted)]'
                            }`}
                          >
                            {d.date.split('-').slice(1).join('/')}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Point Inspector Glass Card */}
                {(() => {
                  const activeIdx =
                    selectedPointIndex !== null ? selectedPointIndex : chartData.slice.length - 1;
                  const point = chartData.slice[activeIdx];
                  if (!point) return null;

                  const dailyDeviation = (point.weight - point.rollingAvg7Day).toFixed(1);
                  const devNum = parseFloat(dailyDeviation);

                  return (
                    <div className="mt-3 p-3.5 rounded-xl titanium-card flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--text-main)] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          {point.date}
                        </span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span className="text-[var(--text-secondary)]">
                          Günlük Tartı:{' '}
                          <strong className="text-[var(--text-main)] font-bold tabular-numbers">
                            {point.weight} kg
                          </strong>
                        </span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span className="text-[var(--text-secondary)]">
                          7D Trend:{' '}
                          <strong className="text-[var(--accent-primary)] font-bold tabular-numbers">
                            {point.rollingAvg7Day} kg
                          </strong>
                        </span>
                      </div>

                      <div className="text-[11px] font-semibold flex items-center gap-1.5 tabular-numbers">
                        <span className="text-zinc-500">Glikojen/Su Sapması:</span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-xs font-bold ${
                            devNum > 0
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                              : 'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/25'
                          }`}
                        >
                          {devNum > 0 ? `+${dailyDeviation}` : dailyDeviation} kg
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            /* Modern Titanium Data Table for Weigh-ins */
            <div className="rounded-2xl titanium-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-r from-zinc-100/90 via-zinc-50/70 to-zinc-100/90 dark:from-white/[0.05] dark:via-white/[0.02] dark:to-white/[0.05] text-zinc-500 dark:text-zinc-400 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3.5 px-4 w-28">Tarih</th>
                      <th className="py-3.5 px-4 text-center min-w-[100px]">Tartı (kg)</th>
                      <th className="py-3.5 px-4 text-center min-w-[100px]">7D Trend</th>
                      <th className="py-3.5 px-4 text-center min-w-[110px]">Sapma</th>
                      <th className="py-3.5 px-4 text-center min-w-[120px]">Bel / Kol</th>
                      <th className="py-3.5 px-4 text-right w-20">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/50 dark:divide-white/5">
                    {[...measurements].reverse().map(m => {
                      const matchedAvg = weightAverages.find(w => w.date === m.measurementDate);
                      const wVal = typeof m.weightKg === 'number' ? m.weightKg : parseFloat(String(m.weightKg));
                      const deviation = matchedAvg && !isNaN(wVal) ? (wVal - matchedAvg.rollingAvg7Day).toFixed(1) : null;
                      const devNum = deviation ? parseFloat(deviation) : 0;

                      return (
                        <tr
                          key={m.id}
                          className="hover:bg-zinc-500/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-3 px-4 font-semibold text-zinc-900 dark:text-zinc-100 tabular-numbers">
                            {m.measurementDate}
                          </td>
                          <td className="py-3 px-4 text-center font-extrabold text-zinc-900 dark:text-zinc-100 tabular-numbers">
                            {m.weightKg} kg
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#FF650B] tabular-numbers">
                            {matchedAvg ? `${matchedAvg.rollingAvg7Day} kg` : '—'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {deviation !== null ? (
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-numbers border ${
                                  devNum > 0
                                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                                    : 'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/25'
                                }`}
                              >
                                {devNum > 0 ? `+${deviation}` : deviation} kg
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3 px-4 text-center text-zinc-500 dark:text-zinc-400 tabular-numbers">
                            {m.waistCm ? `${m.waistCm} cm (Bel)` : ''}
                            {m.waistCm && m.armCm ? ' · ' : ''}
                            {m.armCm ? `${m.armCm} cm (Kol)` : ''}
                            {!m.waistCm && !m.armCm ? '—' : ''}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setMeasurementToDelete(m.id)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Kaydı Sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <div className="text-center py-10 rounded-2xl titanium-card text-xs text-[var(--text-muted)]">
            Henüz kaydedilmiş vücut ağırlığı verisi bulunmuyor. Yukarıdaki "Tartı / Ölçüm Ekle" butonunu kullanarak ilk tartınızı ekleyin.
          </div>
        )}
      </div>

      {/* 2. Smart Deload & Fatigue Radar (ACWR & Hypertrophy Overreaching) */}
      <div className="p-5 sm:p-6 rounded-3xl titanium-card shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                deloadAnalysis.isDeloadRecommended
                  ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                  : deloadAnalysis.fatigueLevel === 'elevated'
                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                  : 'bg-orange-500/15 text-[var(--accent-primary)] border-orange-500/25'
              }`}
            >
              <BatteryCharging className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display italic uppercase tracking-tight text-[var(--text-main)] flex items-center gap-2">
                <span>YORGUNLUK & DELOAD RADARI.</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-body ${
                    deloadAnalysis.isDeloadRecommended
                      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                      : deloadAnalysis.fatigueLevel === 'elevated'
                      ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                      : 'bg-orange-500/15 text-[var(--accent-primary)] border-orange-500/30'
                  }`}
                >
                  {deloadAnalysis.isDeloadRecommended
                    ? 'Deload Gerekli'
                    : deloadAnalysis.fatigueLevel === 'elevated'
                    ? 'Hafif Yorgunluk'
                    : 'Optimal Bölge'}
                </span>
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)] font-body">
                Akut:Kronik iş yükü oranı (ACWR) ve sistemik toparlanma dengesi
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] text-[var(--text-secondary)] uppercase font-bold font-body">Yorgunluk Skoru</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display italic tracking-tight text-[var(--text-main)] tabular-numbers">
                %{deloadAnalysis.fatigueScore}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-medium font-body">/ 100</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  deloadAnalysis.fatigueScore >= 75
                    ? 'bg-rose-500'
                    : deloadAnalysis.fatigueScore >= 50
                    ? 'bg-amber-500'
                    : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${deloadAnalysis.fatigueScore}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] text-[var(--text-secondary)] uppercase font-bold font-body">ACWR Oranı</span>
            <div className="text-3xl font-display italic tracking-tight text-[var(--text-main)] tabular-numbers">
              {deloadAnalysis.acwr}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] block tabular-numbers font-body">
              {deloadAnalysis.acuteVolumeSets} set (7 Gün) / {deloadAnalysis.chronicVolumeSets} set (Ort.)
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] text-[var(--text-secondary)] uppercase font-bold font-body">
              Gerçekleşen Ortalama RIR
            </span>
            <div className="text-3xl font-display italic tracking-tight text-[var(--accent-primary)] tabular-numbers">
              RIR {deloadAnalysis.averageRealizedRir}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] block font-body">
              {deloadAnalysis.averageRealizedRir <= 1 ? 'Yüksek MSS Baskısı' : 'İdeal Yoğunluk'}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-100/70 dark:bg-black/20 border border-[var(--border-subtle)] text-xs text-[var(--text-main)] leading-relaxed flex items-start gap-2.5 font-body">
          <Zap className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <span>{deloadAnalysis.recommendation}</span>
        </div>
      </div>

      {/* 3. Hypertrophy Muscle Group Volume Distribution (Science-Based 10-20 Sets) */}
      <div className="p-5 sm:p-6 rounded-3xl titanium-card shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center border border-orange-500/25">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display italic uppercase tracking-tight text-[var(--text-main)]">
                HAFTALIK KAS HACMİ DAĞILIMI.
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)] font-body">
                Brad Schoenfeld & Mike Israetel hipertrofi eşikleri (10–20 Set/Hafta)
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[var(--text-muted)] hidden sm:inline font-body">
            Son 7 Gün
          </span>
        </div>

        {/* Volume Matrix Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 font-body">
          {weeklyMuscleVolume.map(mv => {
            const pct = Math.min(100, Math.round((mv.sets / mv.target) * 100));
            const isOptimal = mv.sets >= 10 && mv.sets <= 20;
            const isHigh = mv.sets > 20;

            return (
              <div
                key={mv.key}
                className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-black/20 border border-[var(--border-subtle)] space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--text-main)]">{mv.label}</span>
                  <div className="flex items-center gap-1.5 tabular-numbers">
                    <span className="font-extrabold text-sm text-[var(--text-main)]">
                      {mv.sets}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">/ {mv.target} Set</span>
                    {isOptimal && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-orange-500/15 text-[var(--accent-primary)] border border-orange-500/25 ml-1">
                        Optimal
                      </span>
                    )}
                    {isHigh && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 ml-1">
                        MRV Sınırı
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Gauge */}
                <div className="relative w-full h-2.5 bg-zinc-200/70 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${mv.color} transition-all duration-700`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Exercise 1RM & Progressive Overload Interactive Chart & Breakdown Table */}
      <div className="p-5 sm:p-6 rounded-3xl titanium-card shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center border border-orange-500/25">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display italic uppercase tracking-tight text-[var(--text-main)]">
                KİŞİSEL REKORLAR & 1RM GÜÇ İLERLEMESİ.
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)] font-body">
                Epley formülüyle seanslar arası aşamalı aşırı yüklenme (progressive overload)
              </span>
            </div>
          </div>

          {allExerciseNames.length > 0 && (
            <select
              value={selectedExerciseName}
              onChange={e => setSelectedExerciseName(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-[#202328] border border-[var(--border-subtle)] rounded-xl text-xs font-bold text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] cursor-pointer self-start sm:self-auto font-body"
            >
              {allExerciseNames.map(name => (
                <option key={name} value={name} className="dark:bg-[#202328] text-zinc-900 dark:text-zinc-100">
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>

        {exerciseHistory.length === 0 ? (
          <div className="text-center py-8 text-xs text-zinc-400">
            {selectedExerciseName} için henüz tamamlanmış seans kaydı bulunmuyor.
          </div>
        ) : (
          <div className="space-y-4">
            {/* KPI Cards: PR & Peak 1RM */}
            {(() => {
              const maxAllTimeWeight = Math.max(...exerciseHistory.map(h => h.stats.maxWeight));
              const bestAllTime1RM = Math.max(...exerciseHistory.map(h => h.stats.bestEstimated1RM));
              const totalVolumeLifted = exerciseHistory.reduce((sum, h) => sum + h.stats.totalVolume, 0);

              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white/40 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/5 shadow-2xs">
                    <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider block">
                      Kişisel Rekor (Maks Ağırlık)
                    </span>
                    <div className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 tabular-numbers flex items-center gap-1.5">
                      <span>{maxAllTimeWeight} kg</span>
                      <Crown className="w-4 h-4 text-amber-500" />
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/40 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/5 shadow-2xs">
                    <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider block">
                      Tahmini 1RM Zirvesi
                    </span>
                    <div className="text-xl font-extrabold text-[#FF650B] mt-1 tabular-numbers">
                      {bestAllTime1RM} kg
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/40 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/5 shadow-2xs">
                    <span className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider block">
                      Toplam Kaldırılan Hacim
                    </span>
                    <div className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 tabular-numbers">
                      {totalVolumeLifted.toLocaleString('tr-TR')} kg
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 1RM Strength Progression SVG Chart */}
            {strengthChartData && strengthChartData.points.length > 1 && (
              <div className="p-4 rounded-3xl bg-white/50 dark:bg-black/20 border border-zinc-200/80 dark:border-white/10 shadow-inner overflow-hidden space-y-2">
                <div className="flex items-center justify-between text-xs px-1 font-body">
                  <span className="font-bold text-[var(--text-main)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    1RM GÜÇ EĞRİSİ (KG)
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-numbers">
                    Aralık: {strengthChartData.min1RM} – {strengthChartData.max1RM} kg
                  </span>
                </div>

                <div className="w-full overflow-hidden">
                  <svg
                    viewBox={`0 0 ${strengthChartData.width} ${strengthChartData.height}`}
                    className="w-full h-40 overflow-visible select-none"
                  >
                    <defs>
                      <linearGradient id="strengthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF650B" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#FF650B" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Dotted Grid lines */}
                    {[0.25, 0.5, 0.75].map(ratio => {
                      const y = strengthChartData.paddingY + (strengthChartData.height - strengthChartData.paddingY * 2) * ratio;
                      const val = (strengthChartData.max1RM - ratio * (strengthChartData.max1RM - strengthChartData.min1RM)).toFixed(0);
                      return (
                        <g key={ratio}>
                          <line
                            x1={strengthChartData.paddingX}
                            y1={y}
                            x2={strengthChartData.width - strengthChartData.paddingX}
                            y2={y}
                            stroke="currentColor"
                            strokeDasharray="4 4"
                            className="text-zinc-300/80 dark:text-zinc-700/60"
                          />
                          <text
                            x={strengthChartData.paddingX - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="text-[9px] fill-[var(--text-muted)] font-mono font-semibold tabular-numbers"
                          >
                            {val} kg
                          </text>
                        </g>
                      );
                    })}

                    {/* Gradient Area under 1RM curve */}
                    {strengthChartData.areaPath && (
                      <path d={strengthChartData.areaPath} fill="url(#strengthAreaGrad)" />
                    )}

                    {/* Smooth 1RM Progression Curve */}
                    {strengthChartData.path && (
                      <path
                        d={strengthChartData.path}
                        fill="none"
                        stroke="#FF650B"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Data Points */}
                    {strengthChartData.points.map((pt, i) => (
                      <g key={pt.date + i}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={pt.isPR ? 5.5 : 4}
                          className={pt.isPR ? 'fill-[#FF650B] stroke-white' : 'fill-white dark:fill-[#17191C] stroke-[#FF650B]'}
                          strokeWidth="2.5"
                        />
                        {pt.isPR && (
                          <text
                            x={pt.x}
                            y={pt.y - 10}
                            textAnchor="middle"
                            className="text-[10px] font-black fill-[#FF650B]"
                          >
                            PR!
                          </text>
                        )}
                        <text
                          x={pt.x}
                          y={strengthChartData.height - 6}
                          textAnchor="middle"
                          className="text-[9px] fill-zinc-400 font-mono tabular-numbers"
                        >
                          {pt.date.split('-').slice(1).join('/')}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            )}

            {/* Recent Workout History Table for This Exercise */}
            <div className="rounded-2xl titanium-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-r from-zinc-100/90 via-zinc-50/70 to-zinc-100/90 dark:from-white/[0.05] dark:via-white/[0.02] dark:to-white/[0.05] text-zinc-500 dark:text-zinc-400 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4 w-28">Tarih</th>
                      <th className="py-3 px-4 min-w-[200px]">Tamamlanan Setler</th>
                      <th className="py-3 px-3 text-center min-w-[110px]">Tahmini 1RM</th>
                      <th className="py-3 px-4 text-right min-w-[100px]">Seans Hacmi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/50 dark:divide-white/5">
                    {[...exerciseHistory].reverse().map((item, idx) => (
                      <tr key={item.date + idx} className="hover:bg-zinc-500/[0.03] dark:hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4 font-bold text-zinc-900 dark:text-zinc-100 tabular-numbers">
                          {item.date}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.sets.map((s, sI) => (
                              <span
                                key={sI}
                                className="px-2 py-0.5 rounded-lg bg-zinc-100/90 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 font-bold text-[11px] tabular-numbers text-zinc-800 dark:text-zinc-200 shadow-2xs"
                              >
                                {s.weightKg}kg <span className="text-zinc-400 font-normal">×</span> {s.reps}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-black text-xs tabular-numbers shadow-2xs">
                            {item.stats.bestEstimated1RM} kg
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-zinc-900 dark:text-zinc-100 tabular-numbers">
                          {item.stats.totalVolume.toLocaleString('tr-TR')} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Measurement Modal */}
      {showAddMeasurementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 font-body">
          <div className="w-full max-w-sm rounded-3xl titanium-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="text-xl font-display italic uppercase tracking-tight text-[var(--text-main)]">
                TARTI / ÖLÇÜM EKLE.
              </h3>
              <button
                onClick={() => setShowAddMeasurementModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveMeasurement} className="space-y-3.5">
              <div>
                <label className="text-xs text-[var(--text-secondary)] font-medium">Tarih</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={e => setNewDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#17191C] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold mt-1 text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--text-secondary)] font-medium">
                  Ağırlık (kg) <span className="text-[var(--accent-primary)]">*</span>
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  autoFocus
                  placeholder="örn: 82.5 veya 82,5"
                  value={newWeight}
                  onChange={e => {
                    setNewWeight(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#17191C] border border-[var(--border-subtle)] rounded-xl text-base font-bold text-center mt-1 tabular-numbers text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                />
                {formError && (
                  <p className="text-[11px] text-rose-500 font-medium mt-1">{formError}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs text-[var(--text-secondary)] font-medium">
                    Bel (cm) - İsteğe bağlı
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="örn: 83"
                    value={newWaist}
                    onChange={e => setNewWaist(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-[#17191C] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold text-center mt-1 tabular-numbers text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--text-secondary)] font-medium">
                    Kol (cm) - İsteğe bağlı
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="örn: 39.5"
                    value={newArm}
                    onChange={e => setNewArm(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-[#17191C] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold text-center mt-1 tabular-numbers text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 justify-end pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddMeasurementModal(false)}
                  className="btn-titanium-secondary px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="btn-titanium-primary px-5 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer active:scale-95"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Measurement */}
      {measurementToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15181F] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Tartı Kaydını Sil
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                Bu tartı kaydını silmek istediğinize emin misiniz?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMeasurementToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-xs active:scale-95"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transformation Compare Split Slider Modal */}
      {showTransformationModal && (
        <TransformationCompareModal
          isOpen={showTransformationModal}
          onClose={() => setShowTransformationModal(false)}
          latestWeight={
            measurements.length > 0
              ? typeof measurements[measurements.length - 1].weightKg === 'number'
                ? measurements[measurements.length - 1].weightKg
                : ''
              : ''
          }
        />
      )}
    </div>
  );
};
