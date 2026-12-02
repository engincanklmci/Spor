import {
  ProgramVersion,
  WorkoutSession,
  DailyLog,
  BodyMeasurement,
  ExportDataPayload,
  WorkoutExerciseRecord,
  TransformationPhoto,
  HydrationDayLog,
  HydrationSettings,
  CalorieDayLog,
  CalorieGoals,
  UserWidgetConfig,
  NotificationRule,
  NotificationHistoryItem
} from '../types';
import { INITIAL_PROGRAM_VERSION_V1, EXERCISE_LIBRARY } from '../data/canonicalProgram';
import { getSupabaseClient } from './supabase';

const KEYS = {
  PROGRAM_VERSIONS: 'iron_journal_programs_v1',
  WORKOUT_SESSIONS: 'iron_journal_workouts_v1',
  DAILY_LOGS: 'iron_journal_logs_v1',
  MEASUREMENTS: 'iron_journal_measurements_v1',
  TRANSFORMATIONS: 'iron_journal_transformations_v1',
  ACTIVE_DRAFT: 'iron_journal_active_draft_v1',
  SYNC_QUEUE: 'iron_journal_sync_queue_v1',
  LAST_SYNC: 'iron_journal_last_sync_v1',
  HYDRATION_LOGS: 'iron_journal_hydration_logs_v1',
  HYDRATION_SETTINGS: 'iron_journal_hydration_settings_v1',
  CALORIE_LOGS: 'iron_journal_calorie_logs_v1',
  CALORIE_GOALS: 'iron_journal_calorie_goals_v1',
  USER_WIDGETS: 'iron_journal_widgets_v1',
  NOTIFICATION_RULES: 'iron_journal_notification_rules_v1',
  NOTIFICATION_HISTORY: 'iron_journal_notification_history_v1'
};

function safeGet<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${key} from storage:`, err);
    return defaultValue;
  }
}

function safeSet<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to storage:`, err);
  }
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 1. Program Versions
export function getProgramVersions(): ProgramVersion[] {
  const versions = safeGet<ProgramVersion[]>(KEYS.PROGRAM_VERSIONS, []);
  if (versions.length === 0) {
    safeSet(KEYS.PROGRAM_VERSIONS, [INITIAL_PROGRAM_VERSION_V1]);
    return [INITIAL_PROGRAM_VERSION_V1];
  }

  // Ensure image assets are kept in sync with the latest local exercise assets
  const libraryMap = new Map(EXERCISE_LIBRARY.map(e => [e.id, e.imageUrl]));
  let hasImageUpdates = false;

  const upgraded = versions.map(ver => ({
    ...ver,
    days: ver.days.map(day => ({
      ...day,
      exercises: day.exercises.map(ex => {
        const canonicalImg = libraryMap.get(ex.id) || EXERCISE_LIBRARY.find(e => e.name.toLowerCase().trim() === ex.name.toLowerCase().trim())?.imageUrl;
        if (canonicalImg && canonicalImg !== ex.imageUrl) {
          hasImageUpdates = true;
          return { ...ex, imageUrl: canonicalImg };
        }
        return ex;
      })
    }))
  }));

  if (hasImageUpdates) {
    safeSet(KEYS.PROGRAM_VERSIONS, upgraded);
    return upgraded;
  }

  return versions;
}

export function getActiveProgramVersion(): ProgramVersion {
  const versions = getProgramVersions();
  const active = versions.find(v => v.isActive) || versions[0];
  return active || INITIAL_PROGRAM_VERSION_V1;
}

export function saveProgramVersion(newVersion: ProgramVersion, isNew: boolean): void {
  const versions = getProgramVersions();
  let updated: ProgramVersion[];

  if (isNew) {
    updated = versions.map(v => (newVersion.isActive ? { ...v, isActive: false } : v));
    updated.unshift(newVersion);
  } else {
    updated = versions.map(v => {
      if (v.id === newVersion.id) return newVersion;
      return newVersion.isActive ? { ...v, isActive: false } : v;
    });
  }

  safeSet(KEYS.PROGRAM_VERSIONS, updated);
  queueCloudSync('program_versions', newVersion);
  notifyWidgetStateChanged();
}

export function deleteProgramVersion(versionId: string): boolean {
  const versions = getProgramVersions();
  if (versions.length <= 1) return false;
  const updated = versions.filter(v => v.id !== versionId);
  if (!updated.some(v => v.isActive) && updated.length > 0) {
    updated[0].isActive = true;
  }
  safeSet(KEYS.PROGRAM_VERSIONS, updated);
  notifyWidgetStateChanged();
  return true;
}

// 2. Active Workout Draft
export function getActiveWorkoutDraft(): WorkoutSession | null {
  const draft = safeGet<WorkoutSession | null>(KEYS.ACTIVE_DRAFT, null);
  if (!draft) return null;

  const libraryMap = new Map(EXERCISE_LIBRARY.map(e => [e.id, e.imageUrl]));
  let hasImageUpdates = false;
  const updatedExercises = draft.exercises.map(ex => {
    const canonicalImg = libraryMap.get(ex.exerciseTemplateId) || EXERCISE_LIBRARY.find(e => e.name.toLowerCase().trim() === ex.name.toLowerCase().trim())?.imageUrl;
    if (canonicalImg && canonicalImg !== ex.imageUrl) {
      hasImageUpdates = true;
      return { ...ex, imageUrl: canonicalImg };
    }
    return ex;
  });

  if (hasImageUpdates) {
    const upgraded = { ...draft, exercises: updatedExercises };
    safeSet(KEYS.ACTIVE_DRAFT, upgraded);
    return upgraded;
  }
  return draft;
}

export function saveActiveWorkoutDraft(session: WorkoutSession): void {
  session.updatedAt = new Date().toISOString();
  safeSet(KEYS.ACTIVE_DRAFT, session);
}

export function clearActiveWorkoutDraft(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(KEYS.ACTIVE_DRAFT);
  }
}

// 3. Workout Sessions
export function getWorkoutSessions(): WorkoutSession[] {
  return safeGet<WorkoutSession[]>(KEYS.WORKOUT_SESSIONS, []);
}

export function saveWorkoutSession(session: WorkoutSession): void {
  const sessions = getWorkoutSessions();
  const existingIdx = sessions.findIndex(s => s.id === session.id);
  session.updatedAt = new Date().toISOString();

  let updated: WorkoutSession[];
  if (existingIdx >= 0) {
    updated = [...sessions];
    updated[existingIdx] = session;
  } else {
    updated = [session, ...sessions];
  }

  updated.sort((a, b) => (b.sessionDate > a.sessionDate ? 1 : -1));
  safeSet(KEYS.WORKOUT_SESSIONS, updated);
  clearActiveWorkoutDraft();
  queueCloudSync('workout_sessions', session);
  notifyWidgetStateChanged();
}

export function deleteWorkoutSession(sessionId: string): void {
  const sessions = getWorkoutSessions();
  const updated = sessions.filter(s => s.id !== sessionId);
  safeSet(KEYS.WORKOUT_SESSIONS, updated);
  notifyWidgetStateChanged();
}

export function getPreviousExercisePerformance(
  exerciseName: string,
  excludeSessionId?: string
): { sessionDate: string; exercise: WorkoutExerciseRecord } | null {
  const sessions = getWorkoutSessions();
  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    if (excludeSessionId && session.id === excludeSessionId) continue;

    const matchedEx = session.exercises.find(
      e => e.name.toLowerCase().trim() === exerciseName.toLowerCase().trim()
    );
    if (matchedEx && matchedEx.sets.some(s => s.isCompleted && s.weightKg !== '')) {
      return {
        sessionDate: session.sessionDate,
        exercise: matchedEx
      };
    }
  }
  return null;
}

// 4. Daily Logs
export function getDailyLogs(): DailyLog[] {
  return safeGet<DailyLog[]>(KEYS.DAILY_LOGS, []);
}

export function getDailyLogForDate(dateStr: string): DailyLog | null {
  const logs = getDailyLogs();
  return logs.find(l => l.logDate === dateStr) || null;
}

export function saveDailyLog(log: DailyLog): void {
  const logs = getDailyLogs();
  log.updatedAt = new Date().toISOString();
  const idx = logs.findIndex(l => l.id === log.id || l.logDate === log.logDate);

  let updated: DailyLog[];
  if (idx >= 0) {
    updated = [...logs];
    updated[idx] = log;
  } else {
    updated = [log, ...logs];
  }

  updated.sort((a, b) => (b.logDate > a.logDate ? 1 : -1));
  safeSet(KEYS.DAILY_LOGS, updated);
  queueCloudSync('daily_logs', log);
}

export function deleteDailyLog(id: string): void {
  const logs = getDailyLogs();
  const updated = logs.filter(l => l.id !== id);
  safeSet(KEYS.DAILY_LOGS, updated);
}

// 5. Body Measurements
export function getBodyMeasurements(): BodyMeasurement[] {
  return safeGet<BodyMeasurement[]>(KEYS.MEASUREMENTS, []);
}

export function getLatestBodyWeight(): { weight: number; date: string } | null {
  const list = getBodyMeasurements();
  const withWeight = list.filter(m => m.weightKg !== '' && typeof m.weightKg === 'number');
  if (withWeight.length === 0) return null;
  withWeight.sort((a, b) => (b.measurementDate > a.measurementDate ? 1 : -1));
  return {
    weight: withWeight[0].weightKg as number,
    date: withWeight[0].measurementDate
  };
}

export function saveBodyMeasurement(measurement: BodyMeasurement): void {
  const list = getBodyMeasurements();
  const idx = list.findIndex(m => m.id === measurement.id || m.measurementDate === measurement.measurementDate);

  let updated: BodyMeasurement[];
  if (idx >= 0) {
    updated = [...list];
    updated[idx] = measurement;
  } else {
    updated = [measurement, ...list];
  }

  updated.sort((a, b) => (b.measurementDate > a.measurementDate ? 1 : -1));
  safeSet(KEYS.MEASUREMENTS, updated);
  queueCloudSync('body_measurements', measurement);
  notifyWidgetStateChanged();
}

export function deleteBodyMeasurement(id: string): void {
  const list = getBodyMeasurements();
  const updated = list.filter(m => m.id !== id);
  safeSet(KEYS.MEASUREMENTS, updated);
}

// 5b. Transformation Photos
export function getTransformationPhotos(): TransformationPhoto[] {
  const photos = safeGet<TransformationPhoto[]>(KEYS.TRANSFORMATIONS, []);
  return photos.sort((a, b) => (b.date > a.date ? 1 : -1));
}

export function saveTransformationPhoto(photo: TransformationPhoto): void {
  const list = getTransformationPhotos();
  const existingIdx = list.findIndex(p => p.id === photo.id);
  let updated: TransformationPhoto[];
  if (existingIdx >= 0) {
    updated = [...list];
    updated[existingIdx] = photo;
  } else {
    updated = [photo, ...list];
  }
  updated.sort((a, b) => (b.date > a.date ? 1 : -1));
  safeSet(KEYS.TRANSFORMATIONS, updated);
}

export function deleteTransformationPhoto(id: string): void {
  const list = getTransformationPhotos();
  const updated = list.filter(p => p.id !== id);
  safeSet(KEYS.TRANSFORMATIONS, updated);
}

export function compressImageFile(file: File, maxDim = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

// 5c. Hydration (Water Tracking)
const DEFAULT_HYDRATION_SETTINGS: HydrationSettings = {
  dailyGoalMl: 3000,
  reminderEnabled: true,
  reminderIntervalMinutes: 90,
  startHour: '08:00',
  endHour: '22:30'
};

export function getHydrationSettings(): HydrationSettings {
  return safeGet<HydrationSettings>(KEYS.HYDRATION_SETTINGS, DEFAULT_HYDRATION_SETTINGS);
}

export function saveHydrationSettings(settings: HydrationSettings): void {
  safeSet(KEYS.HYDRATION_SETTINGS, settings);
  notifyWidgetStateChanged();
}

export function getHydrationLogs(): HydrationDayLog[] {
  return safeGet<HydrationDayLog[]>(KEYS.HYDRATION_LOGS, []);
}

export function getHydrationForDate(dateStr = getTodayDateStr()): HydrationDayLog {
  const logs = getHydrationLogs();
  const settings = getHydrationSettings();
  const found = logs.find(l => l.date === dateStr);
  if (found) return found;
  return {
    date: dateStr,
    goalMl: settings.dailyGoalMl,
    entries: []
  };
}

export function addHydrationEntry(amountMl: number, dateStr = getTodayDateStr()): HydrationDayLog {
  const logs = getHydrationLogs();
  const settings = getHydrationSettings();
  const idx = logs.findIndex(l => l.date === dateStr);
  const nowTime = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const newEntry = {
    id: `wat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    amountMl,
    time: nowTime
  };

  let updatedDay: HydrationDayLog;
  if (idx >= 0) {
    updatedDay = {
      ...logs[idx],
      goalMl: settings.dailyGoalMl,
      entries: [newEntry, ...logs[idx].entries]
    };
    logs[idx] = updatedDay;
  } else {
    updatedDay = {
      date: dateStr,
      goalMl: settings.dailyGoalMl,
      entries: [newEntry]
    };
    logs.unshift(updatedDay);
  }

  safeSet(KEYS.HYDRATION_LOGS, logs.slice(0, 60));
  notifyWidgetStateChanged();
  return updatedDay;
}

export function removeHydrationEntry(entryId: string, dateStr = getTodayDateStr()): HydrationDayLog {
  const logs = getHydrationLogs();
  const settings = getHydrationSettings();
  const idx = logs.findIndex(l => l.date === dateStr);
  if (idx < 0) {
    return { date: dateStr, goalMl: settings.dailyGoalMl, entries: [] };
  }
  const updatedDay: HydrationDayLog = {
    ...logs[idx],
    entries: logs[idx].entries.filter(e => e.id !== entryId)
  };
  logs[idx] = updatedDay;
  safeSet(KEYS.HYDRATION_LOGS, logs);
  notifyWidgetStateChanged();
  return updatedDay;
}

// 5d. Calorie & Macro Tracking
const DEFAULT_CALORIE_GOALS: CalorieGoals = {
  dailyKcal: 2600,
  proteinG: 170,
  carbsG: 300,
  fatG: 75,
  includeWorkoutBurn: true
};

export function getCalorieGoals(): CalorieGoals {
  return safeGet<CalorieGoals>(KEYS.CALORIE_GOALS, DEFAULT_CALORIE_GOALS);
}

export function saveCalorieGoals(goals: CalorieGoals): void {
  safeSet(KEYS.CALORIE_GOALS, goals);
  notifyWidgetStateChanged();
}

export function getCalorieLogs(): CalorieDayLog[] {
  return safeGet<CalorieDayLog[]>(KEYS.CALORIE_LOGS, []);
}

export function getCalorieLogForDate(dateStr = getTodayDateStr()): CalorieDayLog {
  const logs = getCalorieLogs();
  return logs.find(l => l.date === dateStr) || { date: dateStr, entries: [] };
}

export function addCalorieEntry(
  entry: Omit<CalorieDayLog['entries'][number], 'id' | 'time'>,
  dateStr = getTodayDateStr()
): CalorieDayLog {
  const logs = getCalorieLogs();
  const idx = logs.findIndex(l => l.date === dateStr);
  const nowTime = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const fullEntry = {
    ...entry,
    id: `cal-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    time: nowTime
  };

  let updatedDay: CalorieDayLog;
  if (idx >= 0) {
    updatedDay = {
      ...logs[idx],
      entries: [fullEntry, ...logs[idx].entries]
    };
    logs[idx] = updatedDay;
  } else {
    updatedDay = {
      date: dateStr,
      entries: [fullEntry]
    };
    logs.unshift(updatedDay);
  }

  safeSet(KEYS.CALORIE_LOGS, logs.slice(0, 60));
  notifyWidgetStateChanged();
  return updatedDay;
}

export function removeCalorieEntry(entryId: string, dateStr = getTodayDateStr()): CalorieDayLog {
  const logs = getCalorieLogs();
  const idx = logs.findIndex(l => l.date === dateStr);
  if (idx < 0) return { date: dateStr, entries: [] };

  const updatedDay: CalorieDayLog = {
    ...logs[idx],
    entries: logs[idx].entries.filter(e => e.id !== entryId)
  };
  logs[idx] = updatedDay;
  safeSet(KEYS.CALORIE_LOGS, logs);
  notifyWidgetStateChanged();
  return updatedDay;
}

// 5e. User Widgets & Customizer
export const DEFAULT_USER_WIDGETS: UserWidgetConfig[] = [
  {
    id: 'w-def-workout',
    category: 'workout',
    variant: 'next_session',
    title: 'Günün Antrenmanı',
    placement: 'both',
    size: 'medium',
    theme: 'titanium_dark',
    opacityPct: 95,
    rounded: 'soft',
    showProgressBar: true,
    pinnedToDashboard: true
  },
  {
    id: 'w-def-hydration',
    category: 'hydration',
    variant: 'water_ring',
    title: 'Su Takibi',
    placement: 'both',
    size: 'compact',
    theme: 'titanium_dark',
    opacityPct: 92,
    rounded: 'soft',
    showProgressBar: true,
    pinnedToDashboard: true
  },
  {
    id: 'w-def-calories',
    category: 'calories',
    variant: 'macro_gauge',
    title: 'Kalori & Makrolar',
    placement: 'home',
    size: 'medium',
    theme: 'titanium_dark',
    opacityPct: 95,
    rounded: 'soft',
    showProgressBar: true,
    pinnedToDashboard: true
  },
  {
    id: 'w-def-quote',
    category: 'quotes',
    variant: 'stoic_card',
    title: 'Günün Stoacı Sözü',
    placement: 'lock',
    size: 'wide',
    theme: 'frosted_lock',
    opacityPct: 88,
    rounded: 'soft',
    showProgressBar: false,
    pinnedToDashboard: false
  }
];

export function getUserWidgets(): UserWidgetConfig[] {
  const list = safeGet<UserWidgetConfig[]>(KEYS.USER_WIDGETS, []);
  if (list.length === 0) {
    safeSet(KEYS.USER_WIDGETS, DEFAULT_USER_WIDGETS);
    return DEFAULT_USER_WIDGETS;
  }
  return list;
}

export function saveUserWidgets(widgets: UserWidgetConfig[]): void {
  safeSet(KEYS.USER_WIDGETS, widgets);
  notifyWidgetStateChanged();
}

// 5f. Notification Rules & History
export const DEFAULT_NOTIFICATION_RULES: NotificationRule[] = [
  {
    id: 'notif-tomorrow',
    category: 'tomorrow_workout',
    title: 'Yarın Antrenmanım Var Hatırlatıcısı',
    enabled: true,
    timeHHMM: '20:30'
  },
  {
    id: 'notif-water',
    category: 'hydration',
    title: 'Düzenli Su İçme Hatırlatıcısı',
    enabled: true,
    timeHHMM: '09:00',
    intervalMinutes: 90
  },
  {
    id: 'notif-quote',
    category: 'motivation_quote',
    title: 'Günün Motivasyon & Disiplin Sözü',
    enabled: true,
    timeHHMM: '08:30'
  },
  {
    id: 'notif-news',
    category: 'fitness_news',
    title: 'Spor Bilimi & Antrenman Haberleri',
    enabled: true,
    timeHHMM: '13:30'
  }
];

export function getNotificationRules(): NotificationRule[] {
  const list = safeGet<NotificationRule[]>(KEYS.NOTIFICATION_RULES, []);
  if (list.length === 0) {
    safeSet(KEYS.NOTIFICATION_RULES, DEFAULT_NOTIFICATION_RULES);
    return DEFAULT_NOTIFICATION_RULES;
  }
  return list;
}

export function saveNotificationRules(rules: NotificationRule[]): void {
  safeSet(KEYS.NOTIFICATION_RULES, rules);
}

export function getNotificationHistory(): NotificationHistoryItem[] {
  return safeGet<NotificationHistoryItem[]>(KEYS.NOTIFICATION_HISTORY, []);
}

export function appendNotificationHistory(item: NotificationHistoryItem): void {
  const list = getNotificationHistory();
  const updated = [item, ...list].slice(0, 30);
  safeSet(KEYS.NOTIFICATION_HISTORY, updated);
}

function notifyWidgetStateChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('iron-journal-widget-sync'));
  }
}

// 6. Cloud Sync Queue
interface SyncQueueItem {
  table: 'program_versions' | 'workout_sessions' | 'daily_logs' | 'body_measurements';
  payload: any;
  timestamp: number;
}

function queueCloudSync(table: SyncQueueItem['table'], payload: any) {
  try {
    const queue = safeGet<SyncQueueItem[]>(KEYS.SYNC_QUEUE, []);
    queue.push({ table, payload, timestamp: Date.now() });
    safeSet(KEYS.SYNC_QUEUE, queue);

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      processCloudSyncQueue().catch(err => {
        console.warn('Silent cloud sync warning:', err);
      });
    }
  } catch (err) {
    console.warn('Local sync queue warning:', err);
  }
}

export function getPendingSyncCount(): number {
  const queue = safeGet<SyncQueueItem[]>(KEYS.SYNC_QUEUE, []);
  return queue.length;
}

export async function processCloudSyncQueue(): Promise<{ success: boolean; syncedCount: number; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, syncedCount: 0, error: 'Supabase client bağlı değil.' };

  const { data: authData } = await client.auth.getSession();
  const user = authData?.session?.user;
  if (!user) return { success: false, syncedCount: 0, error: 'Oturum açık değil.' };

  const queue = safeGet<SyncQueueItem[]>(KEYS.SYNC_QUEUE, []);
  if (queue.length === 0) return { success: true, syncedCount: 0 };

  let synced = 0;
  const remaining: SyncQueueItem[] = [];

  for (const item of queue) {
    try {
      const userPayload = { ...item.payload, user_id: user.id };

      if (item.table === 'program_versions') {
        const { error } = await client.from('program_versions').upsert({
          id: userPayload.id,
          user_id: user.id,
          version_number: userPayload.versionNumber,
          version_name: userPayload.versionName,
          change_summary: userPayload.changeSummary,
          is_active: userPayload.isActive,
          days_data: userPayload.days,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
      } else if (item.table === 'workout_sessions') {
        const { error } = await client.from('workout_sessions').upsert({
          id: userPayload.id,
          user_id: user.id,
          program_version_id: userPayload.programVersionId,
          program_version_name: userPayload.programVersionName,
          day_type: userPayload.dayType,
          day_name: userPayload.dayName,
          session_date: userPayload.sessionDate,
          start_time: userPayload.startTime,
          end_time: userPayload.endTime,
          duration_seconds: userPayload.durationSeconds,
          status: userPayload.status,
          exercises_data: userPayload.exercises,
          notes: userPayload.notes,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
      } else if (item.table === 'daily_logs') {
        const { error } = await client.from('daily_logs').upsert({
          id: userPayload.id,
          user_id: user.id,
          log_date: userPayload.logDate,
          sleep_hours: userPayload.sleepHours === '' ? null : userPayload.sleepHours,
          sleep_quality: userPayload.sleepQuality === '' ? null : userPayload.sleepQuality,
          energy_rating: userPayload.energyRating === '' ? null : userPayload.energyRating,
          stress_rating: userPayload.stressRating === '' ? null : userPayload.stressRating,
          muscle_soreness: userPayload.muscleSoreness === '' ? null : userPayload.muscleSoreness,
          nutrition_notes: userPayload.nutritionNotes,
          recovery_notes: userPayload.recoveryNotes,
          free_notes: userPayload.freeNotes,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
      } else if (item.table === 'body_measurements') {
        const { error } = await client.from('body_measurements').upsert({
          id: userPayload.id,
          user_id: user.id,
          measurement_date: userPayload.measurementDate,
          weight_kg: userPayload.weightKg,
          body_fat_pct: userPayload.bodyFatPct === '' ? null : userPayload.bodyFatPct,
          waist_cm: userPayload.waistCm === '' ? null : userPayload.waistCm,
          chest_cm: userPayload.chestCm === '' ? null : userPayload.chestCm,
          arm_cm: userPayload.armCm === '' ? null : userPayload.armCm,
          hips_cm: userPayload.hipsCm === '' ? null : userPayload.hipsCm,
          notes: userPayload.notes
        });
        if (error) throw error;
      }
      synced++;
    } catch (err: any) {
      console.warn(`Sync failed for item ${item.table}:`, err?.message || err);
      remaining.push(item);
    }
  }

  safeSet(KEYS.SYNC_QUEUE, remaining);
  safeSet(KEYS.LAST_SYNC, new Date().toISOString());
  return { success: remaining.length === 0, syncedCount: synced };
}

export async function pullCloudDataToLocal(): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, message: 'Supabase bağlı değil.' };

  const { data: authData } = await client.auth.getSession();
  const user = authData?.session?.user;
  if (!user) return { success: false, message: 'Oturum açık değil.' };

  try {
    const { data: remotePrograms } = await client
      .from('program_versions')
      .select('*')
      .eq('user_id', user.id);

    if (remotePrograms && remotePrograms.length > 0) {
      const mappedPrograms: ProgramVersion[] = remotePrograms.map(r => ({
        id: r.id,
        versionNumber: r.version_number,
        versionName: r.version_name,
        changeSummary: r.change_summary || '',
        isActive: r.is_active,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        days: r.days_data
      }));
      safeSet(KEYS.PROGRAM_VERSIONS, mappedPrograms);
    }

    const { data: remoteSessions } = await client
      .from('workout_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('session_date', { ascending: false });

    if (remoteSessions && remoteSessions.length > 0) {
      const mappedSessions: WorkoutSession[] = remoteSessions.map(r => ({
        id: r.id,
        userId: r.user_id,
        programVersionId: r.program_version_id,
        programVersionName: r.program_version_name,
        dayType: r.day_type,
        dayName: r.day_name,
        sessionDate: r.session_date,
        startTime: r.start_time,
        endTime: r.end_time,
        durationSeconds: r.duration_seconds,
        status: r.status,
        exercises: r.exercises_data,
        notes: r.notes,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
      safeSet(KEYS.WORKOUT_SESSIONS, mappedSessions);
    }

    const { data: remoteLogs } = await client
      .from('daily_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('log_date', { ascending: false });

    if (remoteLogs && remoteLogs.length > 0) {
      const mappedLogs: DailyLog[] = remoteLogs.map(r => ({
        id: r.id,
        userId: r.user_id,
        logDate: r.log_date,
        sleepHours: r.sleep_hours ?? '',
        sleepQuality: r.sleep_quality ?? '',
        energyRating: r.energy_rating ?? '',
        stressRating: r.stress_rating ?? '',
        muscleSoreness: r.muscle_soreness ?? '',
        nutritionNotes: r.nutrition_notes || '',
        recoveryNotes: r.recovery_notes || '',
        freeNotes: r.free_notes || '',
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
      safeSet(KEYS.DAILY_LOGS, mappedLogs);
    }

    const { data: remoteMeasurements } = await client
      .from('body_measurements')
      .select('*')
      .eq('user_id', user.id)
      .order('measurement_date', { ascending: false });

    if (remoteMeasurements && remoteMeasurements.length > 0) {
      const mappedMeasurements: BodyMeasurement[] = remoteMeasurements.map(r => ({
        id: r.id,
        userId: r.user_id,
        measurementDate: r.measurement_date,
        weightKg: r.weight_kg,
        bodyFatPct: r.body_fat_pct ?? '',
        waistCm: r.waist_cm ?? '',
        chestCm: r.chest_cm ?? '',
        armCm: r.arm_cm ?? '',
        hipsCm: r.hips_cm ?? '',
        notes: r.notes || '',
        createdAt: r.created_at
      }));
      safeSet(KEYS.MEASUREMENTS, mappedMeasurements);
    }

    return { success: true, message: 'Bulut verileri yerel ortama aktarıldı.' };
  } catch (err: any) {
    return { success: false, message: `Buluttan veri çekilemedi: ${err?.message || err}` };
  }
}

// 7. Full JSON Export & Import
export function generateFullExportPayload(userEmail?: string): ExportDataPayload {
  return {
    version: '2.0.0',
    exportDate: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    userEmail,
    programVersions: getProgramVersions(),
    workoutSessions: getWorkoutSessions(),
    dailyLogs: getDailyLogs(),
    bodyMeasurements: getBodyMeasurements(),
    hydrationLogs: getHydrationLogs(),
    calorieLogs: getCalorieLogs(),
    userWidgets: getUserWidgets()
  };
}

export function downloadJsonBackup(filename?: string): void {
  const payload = generateFullExportPayload();
  const dateStr = getTodayDateStr();
  const name = filename || `iron-journal-backup-${dateStr}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ImportValidationResult {
  valid: boolean;
  message: string;
  counts?: {
    programs: number;
    workouts: number;
    dailyLogs: number;
    measurements: number;
  };
  payload?: ExportDataPayload;
}

export function validateJsonBackup(jsonString: string): ImportValidationResult {
  try {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== 'object') {
      return { valid: false, message: 'Geçersiz JSON dosyası formatı.' };
    }
    if (!Array.isArray(data.workoutSessions) && !Array.isArray(data.programVersions)) {
      return { valid: false, message: 'Bu dosya tanınan bir Iron Journal yedekleme şemasına sahip değil.' };
    }

    return {
      valid: true,
      message: 'Yedek dosyası geçerli.',
      counts: {
        programs: Array.isArray(data.programVersions) ? data.programVersions.length : 0,
        workouts: Array.isArray(data.workoutSessions) ? data.workoutSessions.length : 0,
        dailyLogs: Array.isArray(data.dailyLogs) ? data.dailyLogs.length : 0,
        measurements: Array.isArray(data.bodyMeasurements) ? data.bodyMeasurements.length : 0
      },
      payload: data as ExportDataPayload
    };
  } catch (err: any) {
    return { valid: false, message: `JSON ayrıştırma hatası: ${err?.message || 'Bozuk dosya'}` };
  }
}

export function restoreJsonBackup(payload: ExportDataPayload, mode: 'merge' | 'replace'): void {
  if (mode === 'replace') {
    if (payload.programVersions?.length) safeSet(KEYS.PROGRAM_VERSIONS, payload.programVersions);
    if (payload.workoutSessions) safeSet(KEYS.WORKOUT_SESSIONS, payload.workoutSessions);
    if (payload.dailyLogs) safeSet(KEYS.DAILY_LOGS, payload.dailyLogs);
    if (payload.bodyMeasurements) safeSet(KEYS.MEASUREMENTS, payload.bodyMeasurements);
    if (payload.hydrationLogs) safeSet(KEYS.HYDRATION_LOGS, payload.hydrationLogs);
    if (payload.calorieLogs) safeSet(KEYS.CALORIE_LOGS, payload.calorieLogs);
    if (payload.userWidgets) safeSet(KEYS.USER_WIDGETS, payload.userWidgets);
  } else {
    if (payload.programVersions?.length) {
      const existing = getProgramVersions();
      const ids = new Set(existing.map(p => p.id));
      const merged = [...existing, ...payload.programVersions.filter(p => !ids.has(p.id))];
      safeSet(KEYS.PROGRAM_VERSIONS, merged);
    }
    if (payload.workoutSessions?.length) {
      const existing = getWorkoutSessions();
      const ids = new Set(existing.map(s => s.id));
      const merged = [...existing, ...payload.workoutSessions.filter(s => !ids.has(s.id))];
      merged.sort((a, b) => (b.sessionDate > a.sessionDate ? 1 : -1));
      safeSet(KEYS.WORKOUT_SESSIONS, merged);
    }
    if (payload.dailyLogs?.length) {
      const existing = getDailyLogs();
      const dates = new Set(existing.map(l => l.logDate));
      const merged = [...existing, ...payload.dailyLogs.filter(l => !dates.has(l.logDate))];
      merged.sort((a, b) => (b.logDate > a.logDate ? 1 : -1));
      safeSet(KEYS.DAILY_LOGS, merged);
    }
    if (payload.bodyMeasurements?.length) {
      const existing = getBodyMeasurements();
      const dates = new Set(existing.map(m => m.measurementDate));
      const merged = [...existing, ...payload.bodyMeasurements.filter(m => !dates.has(m.measurementDate))];
      merged.sort((a, b) => (b.measurementDate > a.measurementDate ? 1 : -1));
      safeSet(KEYS.MEASUREMENTS, merged);
    }
  }
}

// 8. CSV Export
export function generateWorkoutsCsv(startDate?: string, endDate?: string): string {
  let sessions = getWorkoutSessions().filter(s => s.status === 'completed');

  if (startDate) sessions = sessions.filter(s => s.sessionDate >= startDate);
  if (endDate) sessions = sessions.filter(s => s.sessionDate <= endDate);

  const headers = [
    'Tarih (YYYY-MM-DD)',
    'Program Surumu',
    'Gun',
    'Harcanan Kalori (kcal)',
    'Vucut Agirligi (kg)',
    'Egzersiz',
    'Kas Grubu',
    'Set No',
    'Taraf (L/R/Her İkisi)',
    'Agirlik (kg)',
    'Tekrar',
    'Hedef RIR',
    'Gerceklesen RIR',
    'Tamamlandi',
    'Set Notu',
    'Oturum Notu'
  ];

  const rows: string[] = [headers.map(h => `"${h}"`).join(',')];

  for (const session of sessions) {
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        const row = [
          session.sessionDate,
          session.programVersionName || '',
          session.dayName,
          session.caloriesBurned || '',
          session.bodyWeightKg || '',
          ex.name,
          ex.muscleGroup,
          set.setIndex,
          set.side || 'both',
          set.weightKg !== '' ? set.weightKg : '',
          set.reps !== '' ? set.reps : '',
          set.targetRir || '',
          set.actualRir !== '' ? set.actualRir : '',
          set.isCompleted ? 'Evet' : 'Hayir',
          (set.notes || '').replace(/"/g, '""'),
          (session.notes || '').replace(/"/g, '""')
        ];
        rows.push(row.map(val => `"${val}"`).join(','));
      }
    }
  }

  return rows.join('\n');
}

export function downloadWorkoutsCsv(startDate?: string, endDate?: string): void {
  const csvContent = generateWorkoutsCsv(startDate, endDate);
  const dateStr = getTodayDateStr();
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `iron-journal-sets-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// 9. Markdown / TXT Report
export function generateMarkdownReport(startDate?: string, endDate?: string): string {
  let sessions = getWorkoutSessions().filter(s => s.status === 'completed');
  let logs = getDailyLogs();
  let measurements = getBodyMeasurements();

  if (startDate) {
    sessions = sessions.filter(s => s.sessionDate >= startDate);
    logs = logs.filter(l => l.logDate >= startDate);
    measurements = measurements.filter(m => m.measurementDate >= startDate);
  }
  if (endDate) {
    sessions = sessions.filter(s => s.sessionDate <= endDate);
    logs = logs.filter(l => l.logDate <= endDate);
    measurements = measurements.filter(m => m.measurementDate <= endDate);
  }

  const lines: string[] = [];
  lines.push(`# IRON JOURNAL — PERFORMANS VE ANTRENMAN RAPORU`);
  lines.push(`Rapor Olusturulma Tarihi: ${new Date().toLocaleString('tr-TR')}`);
  lines.push(`Kapsanan Donem: ${startDate || 'Baslangic'} — ${endDate || 'Guncel'}`);
  lines.push(``);

  lines.push(`## 1. DONEM OZETI`);
  lines.push(`- Tamamlanan Seans Sayisi: ${sessions.length}`);
  lines.push(`- Kaydedilen Gunluk Not Sayisi: ${logs.length}`);
  lines.push(`- Olcum Sayisi: ${measurements.length}`);
  lines.push(``);

  lines.push(`## 2. SEANS DETAYLARI`);
  if (sessions.length === 0) {
    lines.push(`Secilen donemde kayitli seans bulunmamaktadir.`);
  } else {
    for (const session of sessions) {
      lines.push(`### ${session.sessionDate} — ${session.dayName}`);
      if (session.durationSeconds) {
        lines.push(`*Sure: ${Math.round(session.durationSeconds / 60)} dakika*`);
      }
      if (session.caloriesBurned || session.bodyWeightKg) {
        const extraParts: string[] = [];
        if (session.caloriesBurned) extraParts.push(`Harcanan Kalori: ${session.caloriesBurned} kcal`);
        if (session.bodyWeightKg) extraParts.push(`Vücut Ağırlığı: ${session.bodyWeightKg} kg`);
        lines.push(`*Metrikler: ${extraParts.join(' | ')}*`);
      }
      if (session.notes) {
        lines.push(`*Oturum Notu: ${session.notes}*`);
      }
      lines.push(``);
      for (const ex of session.exercises) {
        const completedSets = ex.sets.filter(s => s.isCompleted);
        if (completedSets.length === 0) continue;
        lines.push(`**${ex.name}** (${ex.muscleGroup}):`);
        if (ex.personalNote) lines.push(`> Not: ${ex.personalNote}`);
        completedSets.forEach(s => {
          lines.push(`  - Set ${s.setIndex}: ${s.weightKg} kg x ${s.reps} tekrar | Hedef RIR: ${s.targetRir} | Gerceklesen RIR: ${s.actualRir !== '' ? s.actualRir : '-'}${s.notes ? ` (${s.notes})` : ''}`);
        });
      }
      lines.push(``);
    }
  }

  lines.push(`## 3. GUNLUK TOPARLANMA VE NOTLAR`);
  if (logs.length === 0) {
    lines.push(`Secilen donemde gunluk not kaydi yok.`);
  } else {
    for (const log of logs) {
      lines.push(`- **${log.logDate}**: Uyku: ${log.sleepHours || '-'} sa (Kalite: ${log.sleepQuality || '-'}/5) | Enerji: ${log.energyRating || '-'}/5 | Stres: ${log.stressRating || '-'}/5 | DOMS: ${log.muscleSoreness || '-'}/5`);
      if (log.freeNotes) lines.push(`  Not: ${log.freeNotes}`);
    }
  }

  return lines.join('\n');
}

export function downloadMarkdownReport(startDate?: string, endDate?: string): void {
  const content = generateMarkdownReport(startDate, endDate);
  const dateStr = getTodayDateStr();
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `iron-journal-report-${dateStr}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
