import {
  CANONICAL_UPPER_A_EXERCISES,
  INITIAL_PROGRAM_VERSION_V1
} from '../../data/canonicalProgram';
import {
  calculateEstimated1RM,
  calculateSessionVolume,
  countCompletedSets,
  compareExerciseWithPrevious
} from '../analytics';
import {
  validateJsonBackup,
  generateWorkoutsCsv,
  generateMarkdownReport
} from '../storage';
import { WorkoutSession } from '../../types';

// Run critical verification tests
export function runIronJournalTests(): { passed: number; failed: number; results: string[] } {
  let passed = 0;
  let failed = 0;
  const results: string[] = [];

  function assert(condition: boolean, desc: string) {
    if (condition) {
      passed++;
      results.push(`✓ [PASS] ${desc}`);
    } else {
      failed++;
      results.push(`✗ [FAIL] ${desc}`);
    }
  }

  // 1. Upper A exact 7 exercises and 18 sets test
  assert(
    CANONICAL_UPPER_A_EXERCISES.length === 7,
    `Upper A tam 7 egzersiz içermelidir (bulunan: ${CANONICAL_UPPER_A_EXERCISES.length})`
  );
  const totalUpperASets = CANONICAL_UPPER_A_EXERCISES.reduce((sum, e) => sum + e.targetSets, 0);
  assert(
    totalUpperASets === 18,
    `Upper A tam 18 çalışma seti içermelidir (bulunan: ${totalUpperASets})`
  );

  // 2. Deterministic 1RM calculation (Epley formula: 100 * (1 + 10/30) = 133.3)
  const oneRm100x10 = calculateEstimated1RM(100, 10);
  assert(
    Math.abs(oneRm100x10 - 133.3) < 0.1,
    `100kg x 10 tekrar için tahmini 1RM 133.3kg olmalıdır (hesaplanan: ${oneRm100x10})`
  );

  // 1 rep 1RM edge case: 120kg x 1 rep = 120kg
  assert(
    calculateEstimated1RM(120, 1) === 120,
    `1 tekrar için 1RM ağırlığın kendisine eşit olmalıdır (120kg)`
  );

  // 3. Mock Session Volume & Completed Sets
  const mockSession: WorkoutSession = {
    id: 'test-session-1',
    programVersionId: 'v1',
    programVersionName: 'Test Plan',
    dayType: 'upper_a',
    dayName: 'Upper A',
    sessionDate: '2026-10-22',
    startTime: '2026-10-22T10:00:00Z',
    status: 'completed',
    createdAt: '2026-10-22T10:00:00Z',
    updatedAt: '2026-10-22T10:00:00Z',
    exercises: [
      {
        id: 'e1',
        exerciseTemplateId: 'ex-inc-db-press',
        name: 'Incline Dumbbell Press',
        muscleGroup: 'chest',
        formCues: '',
        restSeconds: 120,
        sets: [
          {
            id: 's1',
            setIndex: 1,
            weightKg: 30,
            reps: 10,
            targetRir: '2',
            actualRir: 2,
            isCompleted: true
          },
          {
            id: 's2',
            setIndex: 2,
            weightKg: 30,
            reps: 8,
            targetRir: '2',
            actualRir: 2,
            isCompleted: true
          },
          {
            id: 's3',
            setIndex: 3,
            weightKg: 32,
            reps: 6,
            targetRir: '1',
            actualRir: 1,
            isCompleted: false // not completed, should not count towards volume
          }
        ]
      }
    ]
  };

  const volume = calculateSessionVolume(mockSession);
  // (30 * 10) + (30 * 8) = 300 + 240 = 540 kg
  assert(volume === 540, `Yalnızca tamamlanan setler hacme dahil edilmelidir (540kg = bulunan: ${volume})`);
  assert(countCompletedSets(mockSession) === 2, `Tamamlanan set sayısı 2 olmalıdır`);

  // 4. Comparison with previous session
  const comp = compareExerciseWithPrevious(mockSession.exercises[0], {
    sessionDate: '2026-10-15',
    exercise: {
      id: 'prev-e1',
      exerciseTemplateId: 'ex-inc-db-press',
      name: 'Incline Dumbbell Press',
      muscleGroup: 'chest',
      formCues: '',
      restSeconds: 120,
      sets: [
        {
          id: 'prev-s1',
          setIndex: 1,
          weightKg: 28,
          reps: 10,
          targetRir: '2',
          actualRir: 2,
          isCompleted: true
        }
      ]
    }
  });

  assert(comp.hasPrevious === true, `Önceki seans doğru tespit edilmelidir`);
  assert(comp.weightDeltaKg === 2, `Ağırlık farkı +2kg olmalıdır (30 - 28)`);

  // 5. Schema validation for JSON backup
  const validJson = JSON.stringify({
    version: '1.0.0',
    exportDate: '2026-10-22',
    programVersions: [INITIAL_PROGRAM_VERSION_V1],
    workoutSessions: [mockSession],
    dailyLogs: [],
    bodyMeasurements: []
  });
  const valResult = validateJsonBackup(validJson);
  assert(valResult.valid === true, `JSON yedeği başarıyla doğrulanmalıdır`);
  assert(valResult.counts?.workouts === 1, `Yedek içinde 1 antrenman seansı sayılmalıdır`);

  // 6. Invalid JSON rejection test
  const invalidResult = validateJsonBackup('{"random": 123}');
  assert(invalidResult.valid === false, `Geçersiz şema reddedilmelidir`);

  return { passed, failed, results };
}
