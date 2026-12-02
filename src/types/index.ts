export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'glutes'
  | 'core'
  | 'full_body';

export type DayType = 'upper_a' | 'lower_a' | 'upper_b' | 'lower_b' | 'push' | 'pull' | 'legs' | 'full_body' | 'custom' | 'rest';

export type RirValue = 0 | 1 | 2 | 3 | 4 | '4+';

export interface ExerciseTemplate {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  targetSets: number;
  repRange: string;
  targetRir: string;
  restSeconds: number;
  formCues: string;
  personalNote?: string;
  imageUrl?: string;
  isUnilateral?: boolean;
}

export interface ProgramDay {
  id: string;
  dayType: DayType;
  dayName: string;
  dayOrder: number;
  isRestDay: boolean;
  targetMuscles: string;
  exercises: ExerciseTemplate[];
  notes?: string;
}

export interface ProgramVersion {
  id: string;
  versionNumber: number;
  versionName: string;
  changeSummary: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  days: ProgramDay[];
}

export interface WorkoutSetRecord {
  id: string;
  setIndex: number;
  side?: 'both' | 'left' | 'right';
  weightKg: number | '';
  reps: number | '';
  targetRir: string;
  actualRir: RirValue | '';
  restTakenSeconds?: number;
  isCompleted: boolean;
  notes?: string;
}

export interface WorkoutExerciseRecord {
  id: string;
  exerciseTemplateId: string;
  name: string;
  muscleGroup: MuscleGroup;
  formCues: string;
  personalNote?: string;
  restSeconds: number;
  imageUrl?: string;
  isUnilateral?: boolean;
  repRange?: string;
  sets: WorkoutSetRecord[];
}

export interface WorkoutSession {
  id: string;
  userId?: string;
  programVersionId: string;
  programVersionName: string;
  dayType: DayType;
  dayName: string;
  sessionDate: string;
  startTime: string;
  endTime?: string;
  durationSeconds?: number;
  status: 'draft' | 'completed' | 'cancelled';
  exercises: WorkoutExerciseRecord[];
  notes?: string;
  caloriesBurned?: number | '';
  bodyWeightKg?: number | '';
  createdAt: string;
  updatedAt: string;
}

export interface DailyLog {
  id: string;
  userId?: string;
  logDate: string;
  sleepHours: number | '';
  sleepQuality: number | '';
  energyRating: number | '';
  stressRating: number | '';
  muscleSoreness: number | '';
  nutritionNotes: string;
  recoveryNotes: string;
  freeNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface BodyMeasurement {
  id: string;
  userId?: string;
  measurementDate: string;
  weightKg: number | '';
  bodyFatPct?: number | '';
  waistCm?: number | '';
  chestCm?: number | '';
  armCm?: number | '';
  hipsCm?: number | '';
  notes?: string;
  createdAt: string;
}

export interface TransformationPhoto {
  id: string;
  userId?: string;
  date: string;
  pose: 'front' | 'side' | 'back' | 'other';
  imageUrl: string;
  weightKg?: number | '';
  notes?: string;
  createdAt: string;
}

export interface DeloadAnalysis {
  fatigueScore: number; // 0 - 100
  fatigueLevel: 'low' | 'optimal' | 'elevated' | 'overreached';
  acwr: number; // Acute-to-Chronic Workload Ratio
  acuteVolumeSets: number; // Last 7 days sets
  chronicVolumeSets: number; // 4-week average weekly sets
  averageRealizedRir: number;
  recommendation: string;
  isDeloadRecommended: boolean;
  highVolumeMuscles: string[];
}

export interface OverloadRecommendation {
  targetWeightKg: number;
  targetReps: number;
  repRangeLabel: string;
  strategy: 'weight' | 'reps' | 'maintain';
  reason: string;
  predictedVolumeGainPct: number;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
  lastChecked?: string;
}

// --- HYDRATION & CALORIE TRACKING ---
export interface HydrationEntry {
  id: string;
  amountMl: number;
  time: string;
}

export interface HydrationDayLog {
  date: string; // YYYY-MM-DD
  goalMl: number;
  entries: HydrationEntry[];
}

export interface HydrationSettings {
  dailyGoalMl: number;
  reminderEnabled: boolean;
  reminderIntervalMinutes: number;
  startHour: string; // "08:00"
  endHour: string; // "22:30"
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_post';

export interface CalorieEntry {
  id: string;
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  time: string;
}

export interface CalorieGoals {
  dailyKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  includeWorkoutBurn: boolean;
}

export interface CalorieDayLog {
  date: string; // YYYY-MM-DD
  entries: CalorieEntry[];
}

// --- WIDGETS & CUSTOMIZABLE WIDGET SYSTEM ---
export type WidgetCategory = 'workout' | 'hydration' | 'calories' | 'quotes' | 'news' | 'custom';
export type WidgetPlacement = 'home' | 'lock' | 'both';
export type WidgetSize = 'compact' | 'medium' | 'wide';
export type WidgetThemeStyle = 'titanium_dark' | 'titanium_light' | 'frosted_lock' | 'orange_accent';
export type CustomWidgetModule = 'workout' | 'hydration' | 'calories' | 'macros' | 'quote' | 'news';

export interface UserWidgetConfig {
  id: string;
  category: WidgetCategory;
  variant: string;
  title: string;
  placement: WidgetPlacement;
  size: WidgetSize;
  theme: WidgetThemeStyle;
  opacityPct: number; // 50 - 100
  rounded: 'soft' | 'sharp';
  showProgressBar: boolean;
  pinnedToDashboard: boolean;
  customModules?: CustomWidgetModule[];
  accentHex?: string;
}

// --- SCHEDULED NOTIFICATIONS ---
export type NotificationCategory =
  | 'tomorrow_workout'
  | 'hydration'
  | 'motivation_quote'
  | 'fitness_news'
  | 'custom';

export interface NotificationRule {
  id: string;
  category: NotificationCategory;
  title: string;
  enabled: boolean;
  timeHHMM: string; // e.g. "20:30"
  intervalMinutes?: number; // for hydration
  customMessage?: string;
  lastSentDate?: string; // YYYY-MM-DD
  lastSentTimestamp?: number;
}

export interface NotificationHistoryItem {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  sentAt: string;
}

export interface ExportDataPayload {
  version: string;
  exportDate: string;
  timezone: string;
  userEmail?: string;
  programVersions: ProgramVersion[];
  workoutSessions: WorkoutSession[];
  dailyLogs: DailyLog[];
  bodyMeasurements: BodyMeasurement[];
  transformationPhotos?: TransformationPhoto[];
  hydrationLogs?: HydrationDayLog[];
  calorieLogs?: CalorieDayLog[];
  userWidgets?: UserWidgetConfig[];
}
