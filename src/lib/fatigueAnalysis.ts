import { WorkoutSession, DeloadAnalysis } from '../types';

export function calculateDeloadAnalysis(sessions: WorkoutSession[]): DeloadAnalysis {
  const completedSessions = sessions
    .filter(s => s.status === 'completed')
    .sort((a, b) => (b.sessionDate > a.sessionDate ? 1 : -1));

  if (completedSessions.length === 0) {
    return {
      fatigueScore: 15,
      fatigueLevel: 'low',
      acwr: 1.0,
      acuteVolumeSets: 0,
      chronicVolumeSets: 0,
      averageRealizedRir: 2.0,
      recommendation: 'Henüz yeterli seans geçmişi bulunmuyor. Planlanan antrenman hacmiyle güvenle devam edebilirsiniz.',
      isDeloadRecommended: false,
      highVolumeMuscles: []
    };
  }

  const now = new Date();
  const getDaysAgoDate = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
  };

  const day7Ago = getDaysAgoDate(7);
  const day28Ago = getDaysAgoDate(28);

  // 1. Acute volume (last 7 days completed hard sets)
  const last7DaysSessions = completedSessions.filter(s => s.sessionDate >= day7Ago);
  let acuteSets = 0;
  const muscleSetsLast7Days: Record<string, number> = {};

  last7DaysSessions.forEach(s => {
    s.exercises.forEach(ex => {
      const comp = ex.sets.filter(st => st.isCompleted).length;
      acuteSets += comp;
      const mg = ex.muscleGroup.toLowerCase();
      muscleSetsLast7Days[mg] = (muscleSetsLast7Days[mg] || 0) + comp;
    });
  });

  // 2. Chronic volume (last 28 days -> average weekly sets)
  const last28DaysSessions = completedSessions.filter(s => s.sessionDate >= day28Ago);
  let totalSets28Days = 0;
  let totalRirSum = 0;
  let totalRirCount = 0;

  last28DaysSessions.forEach(s => {
    s.exercises.forEach(ex => {
      ex.sets.forEach(st => {
        if (st.isCompleted) {
          totalSets28Days++;
          if (typeof st.actualRir === 'number') {
            totalRirSum += st.actualRir;
            totalRirCount++;
          }
        }
      });
    });
  });

  const chronicWeeklySets = Math.max(1, Math.round(totalSets28Days / 4));
  const rawAcwr = acuteSets / chronicWeeklySets;
  const acwr = Math.round(rawAcwr * 100) / 100;

  const averageRealizedRir =
    totalRirCount > 0 ? Math.round((totalRirSum / totalRirCount) * 10) / 10 : 2.0;

  // High volume muscles (>20 sets / week is MRV boundary for most lifters)
  const highVolumeMuscles = Object.entries(muscleSetsLast7Days)
    .filter(([_, count]) => count >= 20)
    .map(([mg]) => mg);

  // Calculate Fatigue Score (0 - 100)
  let score = 20;

  // ACWR contribution
  if (acwr > 1.5) score += 40;
  else if (acwr > 1.3) score += 25;
  else if (acwr > 1.15) score += 15;
  else if (acwr < 0.7) score -= 10;

  // Low RIR systemic fatigue (training near absolute failure too frequently)
  if (averageRealizedRir <= 0.8) score += 25;
  else if (averageRealizedRir <= 1.2) score += 15;
  else if (averageRealizedRir >= 2.5) score -= 10;

  // Volume overload (over 60 total weekly hard sets)
  if (acuteSets >= 70) score += 20;
  else if (acuteSets >= 50) score += 10;

  // High volume muscle groups
  if (highVolumeMuscles.length >= 2) score += 15;

  const fatigueScore = Math.max(5, Math.min(100, score));

  let fatigueLevel: DeloadAnalysis['fatigueLevel'] = 'optimal';
  let isDeloadRecommended = false;
  let recommendation = '';

  if (fatigueScore >= 75 || acwr >= 1.5) {
    fatigueLevel = 'overreached';
    isDeloadRecommended = true;
    recommendation =
      'Akut yüklenme eşiği ve sistemik yorgunluk yüksek (ACWR > 1.4). Kas dokusunu korurken merkezi sinir sistemini (MSS) toparlamak için gelecek hafta hacmi %40-50 azaltarak bir Deload haftası uygulamanız önerilir.';
  } else if (fatigueScore >= 55) {
    fatigueLevel = 'elevated';
    isDeloadRecommended = false;
    recommendation =
      'Yorgunluk birikimi artıyor. Egzersizlerde RIR 1-2 aralığında kalın, uyku kalitenizi ve antrenman öncesi karbonhidrat alımınızı optimize edin.';
  } else if (fatigueScore >= 30) {
    fatigueLevel = 'optimal';
    isDeloadRecommended = false;
    recommendation =
      'Optimal Hipertrofi Bölgesi. Aşamalı aşırı yüklenme (progressive overload) için toparlanma dengeniz kusursuz seviyede.';
  } else {
    fatigueLevel = 'low';
    isDeloadRecommended = false;
    recommendation =
      'Toparlanma rezerviniz tam. Hacmi hafifçe artırabilir veya daha yüksek yoğunluklu (RIR 1-2) setler ekleyebilirsiniz.';
  }

  return {
    fatigueScore,
    fatigueLevel,
    acwr,
    acuteVolumeSets: acuteSets,
    chronicVolumeSets: chronicWeeklySets,
    averageRealizedRir,
    recommendation,
    isDeloadRecommended,
    highVolumeMuscles
  };
}
