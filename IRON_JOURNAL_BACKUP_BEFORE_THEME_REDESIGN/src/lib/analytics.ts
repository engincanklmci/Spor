import { WorkoutSession, WorkoutExerciseRecord, BodyMeasurement } from '../types';

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  const epley = weightKg * (1 + reps / 30);
  return Math.round(epley * 10) / 10;
}

export function calculateSessionVolume(session: WorkoutSession): number {
  let volume = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.isCompleted && typeof set.weightKg === 'number' && typeof set.reps === 'number') {
        volume += set.weightKg * set.reps;
      }
    }
  }
  return Math.round(volume);
}

export function countCompletedSets(session: WorkoutSession): number {
  let count = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.isCompleted) count++;
    }
  }
  return count;
}

export function calculateExerciseStats(exercise: WorkoutExerciseRecord): {
  totalVolume: number;
  completedSets: number;
  maxWeight: number;
  maxReps: number;
  bestEstimated1RM: number;
} {
  let totalVolume = 0;
  let completedSets = 0;
  let maxWeight = 0;
  let maxReps = 0;
  let bestEstimated1RM = 0;

  for (const set of exercise.sets) {
    if (set.isCompleted && typeof set.weightKg === 'number' && typeof set.reps === 'number') {
      completedSets++;
      totalVolume += set.weightKg * set.reps;
      if (set.weightKg > maxWeight) maxWeight = set.weightKg;
      if (set.reps > maxReps) maxReps = set.reps;
      const oneRm = calculateEstimated1RM(set.weightKg, set.reps);
      if (oneRm > bestEstimated1RM) bestEstimated1RM = oneRm;
    }
  }

  return {
    totalVolume: Math.round(totalVolume),
    completedSets,
    maxWeight,
    maxReps,
    bestEstimated1RM
  };
}

export interface ExerciseComparison {
  hasPrevious: boolean;
  previousDate?: string;
  weightDeltaKg?: number;
  repsDelta?: number;
  volumeDelta?: number;
  completedSetsDelta?: number;
  prevMaxWeight?: number;
  prevMaxReps?: number;
}

export function compareExerciseWithPrevious(
  currentEx: WorkoutExerciseRecord,
  previousData: { sessionDate: string; exercise: WorkoutExerciseRecord } | null
): ExerciseComparison {
  if (!previousData || !previousData.exercise) {
    return { hasPrevious: false };
  }

  const currentStats = calculateExerciseStats(currentEx);
  const prevStats = calculateExerciseStats(previousData.exercise);

  if (prevStats.completedSets === 0) {
    return { hasPrevious: false };
  }

  return {
    hasPrevious: true,
    previousDate: previousData.sessionDate,
    weightDeltaKg: Math.round((currentStats.maxWeight - prevStats.maxWeight) * 10) / 10,
    repsDelta: currentStats.maxReps - prevStats.maxReps,
    volumeDelta: currentStats.totalVolume - prevStats.totalVolume,
    completedSetsDelta: currentStats.completedSets - prevStats.completedSets,
    prevMaxWeight: prevStats.maxWeight,
    prevMaxReps: prevStats.maxReps
  };
}

export function calculateWeightMovingAverages(measurements: BodyMeasurement[]): {
  date: string;
  weight: number;
  rollingAvg7Day: number;
}[] {
  const sorted = [...measurements]
    .filter(m => typeof m.weightKg === 'number' && m.weightKg > 0)
    .sort((a, b) => (a.measurementDate > b.measurementDate ? 1 : -1));

  return sorted.map((item, idx) => {
    const currentDate = new Date(item.measurementDate).getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    const windowItems = sorted.slice(0, idx + 1).filter(m => {
      const d = new Date(m.measurementDate).getTime();
      return currentDate - d <= sevenDaysMs;
    });

    const sum = windowItems.reduce((acc, curr) => acc + (curr.weightKg as number), 0);
    const avg = sum / windowItems.length;

    return {
      date: item.measurementDate,
      weight: item.weightKg as number,
      rollingAvg7Day: Math.round(avg * 10) / 10
    };
  });
}

export function calculateWeeklyCompletion(sessions: WorkoutSession[]): {
  completedThisWeek: number;
  totalPlannedThisWeek: number;
  ratePct: number;
  weekDates: { dateStr: string; dayName: string; isCompleted: boolean; isToday: boolean }[];
} {
  const now = new Date();
  const currentDayOfWeek = now.getDay();
  const mondayOffset = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;

  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const dayNamesTr = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const weekDates: { dateStr: string; dayName: string; isCompleted: boolean; isToday: boolean }[] = [];

  const completedDates = new Set(
    sessions.filter(s => s.status === 'completed').map(s => s.sessionDate)
  );

  const todayStr = now.toISOString().split('T')[0];
  let completedThisWeek = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const isCompleted = completedDates.has(dateStr);
    if (isCompleted) completedThisWeek++;

    weekDates.push({
      dateStr,
      dayName: dayNamesTr[i],
      isCompleted,
      isToday: dateStr === todayStr
    });
  }

  const totalPlannedThisWeek = 4;
  const ratePct = Math.min(100, Math.round((completedThisWeek / totalPlannedThisWeek) * 100));

  return {
    completedThisWeek,
    totalPlannedThisWeek,
    ratePct,
    weekDates
  };
}
