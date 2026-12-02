import { OverloadRecommendation } from '../types';

export function calculateOverloadRecommendation(
  exerciseName: string,
  repRangeStr: string,
  targetRirStr: string,
  previousBestWeight: number,
  previousBestReps: number,
  previousBestRir: number | string | ''
): OverloadRecommendation | null {
  if (previousBestWeight <= 0 && previousBestReps <= 0) {
    return null;
  }

  // Parse rep range (e.g. "8-12", "6-10", "10-15", "12")
  let minReps = 8;
  let maxReps = 12;

  if (repRangeStr) {
    const parts = repRangeStr.split('-').map(p => parseInt(p.trim(), 10)).filter(n => !isNaN(n));
    if (parts.length === 2) {
      minReps = parts[0];
      maxReps = parts[1];
    } else if (parts.length === 1) {
      minReps = parts[0];
      maxReps = parts[0];
    }
  }

  const targetRir = parseInt(targetRirStr, 10) || 2;
  const actualRir =
    typeof previousBestRir === 'number'
      ? previousBestRir
      : typeof previousBestRir === 'string' && previousBestRir !== ''
      ? parseFloat(previousBestRir) || 3
      : 2;

  // Determine weight increment (smaller for light weights / isolations, standard 2.5kg for compounds)
  const isHeavyCompound = previousBestWeight >= 40;
  const isLightIsolation = previousBestWeight <= 15 && previousBestWeight > 0;
  const weightIncrement = isHeavyCompound ? 2.5 : isLightIsolation ? 1.0 : 2.0;

  // Case 1: Reached or exceeded upper rep limit with acceptable RIR -> BUMP WEIGHT
  if (previousBestReps >= maxReps && actualRir >= targetRir) {
    const nextWeight = Math.round((previousBestWeight + weightIncrement) * 10) / 10;
    const targetReps = minReps;
    const prevVol = previousBestWeight * previousBestReps;
    const nextVol = nextWeight * targetReps;
    const pct = prevVol > 0 ? Math.round(((nextVol - prevVol) / prevVol) * 100) : 3;

    return {
      targetWeightKg: nextWeight,
      targetReps,
      repRangeLabel: `${minReps}-${minReps + 2} tkr`,
      strategy: 'weight',
      reason: `Geçen seans ${previousBestWeight}kg ile üst sınır olan ${previousBestReps} tekrara ulaşıldı. +${weightIncrement}kg ağırlık artışıyla yeni döngüye geçin.`,
      predictedVolumeGainPct: Math.max(1, pct)
    };
  }

  // Case 2: Hit mid-range or struggled slightly -> BUMP REPS
  if (previousBestReps >= minReps) {
    const nextReps = Math.min(maxReps, previousBestReps + 1);
    const prevVol = previousBestWeight * previousBestReps;
    const nextVol = previousBestWeight * nextReps;
    const pct = prevVol > 0 ? Math.round(((nextVol - prevVol) / prevVol) * 100) : 5;

    return {
      targetWeightKg: previousBestWeight,
      targetReps: nextReps,
      repRangeLabel: `${nextReps} tkr`,
      strategy: 'reps',
      reason: `Geçen seans ${previousBestWeight}kg x ${previousBestReps} tkr tamamlandı. Bu seans aynı ağırlıkla +1 tekrar (${nextReps} tkr) hedeflenmeli.`,
      predictedVolumeGainPct: Math.max(2, pct)
    };
  }

  // Case 3: Missed minimum rep threshold -> CONSOLIDATE
  return {
    targetWeightKg: previousBestWeight,
    targetReps: minReps,
    repRangeLabel: `${minReps} tkr`,
    strategy: 'maintain',
    reason: `Ağırlığı (${previousBestWeight}kg) koruyun, kontrollü negatif ve tam hareket açıklığıyla ${minReps} tekrara ulaşmaya odaklanın.`,
    predictedVolumeGainPct: 0
  };
}
