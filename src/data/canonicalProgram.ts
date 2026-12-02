import { ProgramVersion, ExerciseTemplate } from '../types';

export const EXERCISE_LIBRARY: ExerciseTemplate[] = [
  // Göğüs
  {
    id: 'ex-inc-db-press',
    name: 'Incline Dumbbell Press',
    muscleGroup: 'chest',
    equipment: 'Dumbbell & Sehpa',
    targetSets: 3,
    repRange: '6–10',
    targetRir: '2 / 2 / 1',
    restSeconds: 150,
    formCues: 'Sehpa 15–30 derece; kontrollü iniş; omuzları kulaklara çekme; göğüs liflerini esnet.',
    imageUrl: '/src/assets/images/incline_db_press_1792766805960.jpg'
  },
  {
    id: 'ex-flat-mach-press',
    name: 'Flat Machine Chest Press',
    muscleGroup: 'chest',
    equipment: 'Chest Press Makinesi',
    targetSets: 2,
    repRange: '8–12',
    targetRir: '2 / 1',
    restSeconds: 150,
    formCues: 'Kontrollü tekrar; omuz ağrısı oluşturan derinliğe zorlama; kürek kemiklerini geride kilitle.',
    imageUrl: '/src/assets/images/flat_machine_press_1792957445094.jpg'
  },
  {
    id: 'ex-incline-mach-press',
    name: 'Incline Machine Chest Press',
    muscleGroup: 'chest',
    equipment: 'Incline Makine',
    targetSets: 3,
    repRange: '8–12',
    targetRir: '2 / 1 / 1',
    restSeconds: 150,
    formCues: 'Üst göğse odaklan; tutuş genişliğini ön kollar yere dik kalacak şekilde ayarla.',
    imageUrl: '/src/assets/images/incline_machine_press_1792957445975.jpg'
  },
  {
    id: 'ex-cable-chest-fly',
    name: 'Cable Chest Fly',
    muscleGroup: 'chest',
    equipment: 'Kablo İstasyonu',
    targetSets: 3,
    repRange: '10–15',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Hafif dirsek bükülü; göğsü sıkarak kapat; tepe noktada 1 saniye izometrik bekle.',
    imageUrl: '/src/assets/images/cable_chest_fly_1792957445986.jpg'
  },

  // Sırt
  {
    id: 'ex-chest-sup-row',
    name: 'Chest-Supported Row',
    muscleGroup: 'back',
    equipment: 'Eğimli Sehpa & Dumbbell / T-Bar',
    targetSets: 3,
    repRange: '8–12',
    targetRir: '2 / 2 / 1',
    restSeconds: 150,
    formCues: 'Göğsü desteğe sabitle; belden savurma; dirsekleri ceplere doğru çekerek sırtı sıkıştır.',
    imageUrl: '/src/assets/images/chest_supported_row_1792957426905.jpg'
  },
  {
    id: 'ex-lat-pulldown',
    name: 'Lat Pulldown',
    muscleGroup: 'back',
    equipment: 'Kablo & Geniş Bar',
    targetSets: 3,
    repRange: '8–12',
    targetRir: '2 / 1–2 / 1',
    restSeconds: 120,
    formCues: 'Barı üst göğse doğru çek; gövdeyi aşırı geriye yatırma; dirsekleri aşağı ve içeri sür.',
    imageUrl: '/src/assets/images/lat_pulldown_form_1792766806192.jpg'
  },
  {
    id: 'ex-cable-row',
    name: 'Seated Cable Row',
    muscleGroup: 'back',
    equipment: 'Kablo İstasyonu',
    targetSets: 3,
    repRange: '8–12',
    targetRir: '2 / 1 / 1',
    restSeconds: 120,
    formCues: 'Gövdeyi dik tut; beli bükme; kürek kemiklerini birbirine yaklaştır.',
    imageUrl: '/src/assets/images/seated_cable_row_1792957446673.jpg'
  },

  // Omuz
  {
    id: 'ex-db-lat-raise',
    name: 'Dumbbell Lateral Raise',
    muscleGroup: 'shoulders',
    equipment: 'Dumbbell',
    targetSets: 3,
    repRange: '12–20',
    targetRir: '2 / 1 / 0–1',
    restSeconds: 105,
    formCues: 'Dirsekleri yana götür; savurma ve omuz silkme yapma; başparmaklar hafif aşağı baksın.',
    imageUrl: '/src/assets/images/dumbbell_lateral_raise_1792766807720.jpg'
  },
  {
    id: 'ex-db-shoulder-press',
    name: 'Overhead Dumbbell Press',
    muscleGroup: 'shoulders',
    equipment: 'Dumbbell & Sehpa',
    targetSets: 3,
    repRange: '6–10',
    targetRir: '2 / 2 / 1',
    restSeconds: 150,
    formCues: 'Karın sıkı; dirsekleri gövdeyle yaklaşık 45–60 derece açıda tut; belden aşırı geriye yaylanma.',
    imageUrl: '/src/assets/images/overhead_db_press_1792957466835.jpg'
  },
  {
    id: 'ex-cable-lat-raise',
    name: 'Cable Lateral Raise',
    muscleGroup: 'shoulders',
    equipment: 'Tekli Kablo',
    targetSets: 3,
    repRange: '12–15',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Sürekli gerilim altında tut; bileği değil dirseği yukarı taşı.',
    isUnilateral: true,
    imageUrl: '/src/assets/images/cable_lateral_raise_1792957467335.jpg'
  },
  {
    id: 'ex-rear-delt-fly',
    name: 'Rear Delt Cable Fly',
    muscleGroup: 'shoulders',
    equipment: 'Çift Kablo',
    targetSets: 3,
    repRange: '12–15',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Arka omuzu hedefle; kolları omuz hizasında yana aç; trapezleri devre dışı bırak.',
    imageUrl: '/src/assets/images/rear_delt_cable_fly_1792957468161.jpg'
  },

  // Kollar
  {
    id: 'ex-triceps-pushdown',
    name: 'Triceps Pushdown',
    muscleGroup: 'triceps',
    equipment: 'Kablo & Düz Bar/Halat',
    targetSets: 2,
    repRange: '10–15',
    targetRir: '1–2 / 0–1',
    restSeconds: 105,
    formCues: 'Üst kolları gövdeye sabitle; dirsekleri zorlayarak kilitleme; kontrollü negatif.',
    imageUrl: '/src/assets/images/triceps_pushdown_1792957468383.jpg'
  },
  {
    id: 'ex-db-curl',
    name: 'Dumbbell Curl',
    muscleGroup: 'biceps',
    equipment: 'Dumbbell',
    targetSets: 2,
    repRange: '10–15',
    targetRir: '1–2 / 0–1',
    restSeconds: 105,
    formCues: 'Dirsekleri gövdeye yakın tut; gövdeyi sallama; tepe noktada supinasyonla sıkıştır.',
    imageUrl: '/src/assets/images/dumbbell_biceps_curl_1792957484152.jpg'
  },
  {
    id: 'ex-overhead-triceps-ext',
    name: 'Overhead Cable Triceps Extension',
    muscleGroup: 'triceps',
    equipment: 'Kablo & Halat',
    targetSets: 2,
    repRange: '10–12',
    targetRir: '1 / 0',
    restSeconds: 90,
    formCues: 'Trisepsin uzun başını tam esnet; dirseklerin dışarı açılmasını engelle.',
    imageUrl: '/src/assets/images/overhead_triceps_ext_1792957484641.jpg'
  },
  {
    id: 'ex-incline-db-curl',
    name: 'Incline Dumbbell Curl',
    muscleGroup: 'biceps',
    equipment: 'Eğimli Sehpa & Dumbbell',
    targetSets: 2,
    repRange: '10–12',
    targetRir: '1 / 0',
    restSeconds: 90,
    formCues: 'Kolları geride bırakarak bisepsi derin esnet; omuzları öne kaydırma.',
    imageUrl: '/src/assets/images/incline_db_curl_1792957483725.jpg'
  },

  // Bacak & Arka Zincir (Lower)
  {
    id: 'ex-barbell-rdl',
    name: 'Barbell Romanian Deadlift (RDL)',
    muscleGroup: 'hamstrings',
    equipment: 'Barbell & Plakalar',
    targetSets: 3,
    repRange: '6–10',
    targetRir: '2 / 2 / 1',
    restSeconds: 180,
    formCues: 'Kalçayı geriye doğru it (hip hinge); sırtı düz tut; barı bacaklara yakın kaydır.',
    imageUrl: '/src/assets/images/romanian_deadlift_rdl_1792766807353.jpg'
  },
  {
    id: 'ex-leg-press',
    name: 'Leg Press (45°)',
    muscleGroup: 'quads',
    equipment: 'Leg Press Makinesi',
    targetSets: 3,
    repRange: '8–12',
    targetRir: '2 / 2 / 1',
    restSeconds: 150,
    formCues: 'Belin sehpadan kalkmasına izin verme; dizleri tam kilitlemeden gerilimde tut.',
    imageUrl: '/src/assets/images/leg_press_45_1792957485688.jpg'
  },
  {
    id: 'ex-lying-leg-curl',
    name: 'Lying Leg Curl',
    muscleGroup: 'hamstrings',
    equipment: 'Leg Curl Makinesi',
    targetSets: 3,
    repRange: '10–12',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Kalçayı mindere yapışık tut; topukları kalçaya kontrollü çek; yavaşça bırak.',
    imageUrl: '/src/assets/images/lying_leg_curl_1792957529478.jpg'
  },
  {
    id: 'ex-leg-extension',
    name: 'Leg Extension',
    muscleGroup: 'quads',
    equipment: 'Extension Makinesi',
    targetSets: 3,
    repRange: '12–15',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Kuadrisepsleri tepe noktada 1 saniye sık; ağırlığı aşağı savurmadan indir.',
    imageUrl: '/src/assets/images/leg_ext_quads_1792957541935.jpg'
  },
  {
    id: 'ex-standing-calf-raise',
    name: 'Standing Calf Raise',
    muscleGroup: 'calves',
    equipment: 'Calf Makinesi / Smith Machine',
    targetSets: 3,
    repRange: '12–15',
    targetRir: '1 / 1 / 0',
    restSeconds: 75,
    formCues: 'Tabanda derin esneme (2 sn duraklama); tepe noktada parmak ucunda tam kasılma.',
    imageUrl: '/src/assets/images/standing_calves_1792957555375.jpg'
  },
  {
    id: 'ex-squat',
    name: 'Barbell Back Squat / Hack Squat',
    muscleGroup: 'quads',
    equipment: 'Barbell / Hack Makinesi',
    targetSets: 3,
    repRange: '6–10',
    targetRir: '2 / 2 / 1',
    restSeconds: 180,
    formCues: 'Göğüs açık; dizler parmak uçlarıyla aynı hatta; paralelin hemen altına in; topuklardan it.',
    imageUrl: '/src/assets/images/barbell_squat_form_1792766806941.jpg'
  },
  {
    id: 'ex-bulgarian-split',
    name: 'Bulgarian Split Squat',
    muscleGroup: 'glutes',
    equipment: 'Dumbbell & Sehpa',
    targetSets: 3,
    repRange: '8–10',
    targetRir: '2 / 1 / 1',
    restSeconds: 90,
    formCues: 'Öndeki ayağa ağırlığı ver; arkadaki ayak sadece denge içindir; kalçayı geriye indir.',
    isUnilateral: true,
    imageUrl: '/src/assets/images/bulgarian_split_1792957568746.jpg'
  },
  {
    id: 'ex-seated-leg-curl',
    name: 'Seated Leg Curl',
    muscleGroup: 'hamstrings',
    equipment: 'Seated Curl Makinesi',
    targetSets: 3,
    repRange: '10–12',
    targetRir: '2 / 1 / 0',
    restSeconds: 90,
    formCues: 'Kalça 90 derece bükülüyken hamstring lifleri daha iyi uyarılır; beli kaldırma.',
    imageUrl: '/src/assets/images/seated_leg_curl_1792957582716.jpg'
  },
  {
    id: 'ex-walking-lunges',
    name: 'Dumbbell Walking Lunges',
    muscleGroup: 'glutes',
    equipment: 'Dumbbell',
    targetSets: 2,
    repRange: '12–15 adım',
    targetRir: '1 / 1',
    restSeconds: 90,
    formCues: 'Adımları geniş at; öndeki topuktan kuvvet alarak yüksel.',
    imageUrl: '/src/assets/images/walking_lunges_1792957597768.jpg'
  },
  {
    id: 'ex-seated-calf-raise',
    name: 'Seated Calf Raise',
    muscleGroup: 'calves',
    equipment: 'Seated Calf Makinesi',
    targetSets: 3,
    repRange: '15–20',
    targetRir: '1 / 0',
    restSeconds: 75,
    formCues: 'Soleus kasını hedefler; kontrollü iniş ve tabanda 1 saniye esneme.',
    imageUrl: '/src/assets/images/seated_calf_raise_1792957611293.jpg'
  }
];

export const CANONICAL_UPPER_A_EXERCISES: ExerciseTemplate[] = [
  EXERCISE_LIBRARY.find(e => e.id === 'ex-inc-db-press')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-chest-sup-row')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-flat-mach-press')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-lat-pulldown')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-db-lat-raise')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-triceps-pushdown')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-db-curl')!
];

export const BASELINE_LOWER_A_EXERCISES: ExerciseTemplate[] = [
  EXERCISE_LIBRARY.find(e => e.id === 'ex-barbell-rdl')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-leg-press')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-lying-leg-curl')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-leg-extension')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-standing-calf-raise')!
];

export const BASELINE_UPPER_B_EXERCISES: ExerciseTemplate[] = [
  EXERCISE_LIBRARY.find(e => e.id === 'ex-db-shoulder-press')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-lat-pulldown')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-incline-mach-press')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-cable-lat-raise')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-rear-delt-fly')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-incline-db-curl')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-overhead-triceps-ext')!
];

export const BASELINE_LOWER_B_EXERCISES: ExerciseTemplate[] = [
  EXERCISE_LIBRARY.find(e => e.id === 'ex-squat')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-bulgarian-split')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-seated-leg-curl')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-walking-lunges')!,
  EXERCISE_LIBRARY.find(e => e.id === 'ex-seated-calf-raise')!
];

export const INITIAL_PROGRAM_VERSION_V1: ProgramVersion = {
  id: 'prog-ver-1-canonical',
  versionNumber: 1,
  versionName: 'HYPERTROPHY PLAN — Upper/Lower Varyasyon 1',
  changeSummary: 'Resmi Upper/Lower hipertrofi başlangıç şablonu. Upper A kesin 7 hareket (18 set), Lower A, Upper B ve Lower B önerilen başlangıç taslaklarıyla hazırlandı.',
  isActive: true,
  createdAt: '2026-10-22T00:00:00.000Z',
  updatedAt: '2026-10-22T00:00:00.000Z',
  days: [
    {
      id: 'day-mon-upper-a',
      dayType: 'upper_a',
      dayName: 'Pazartesi: Upper A — Göğüs Öncelikli',
      dayOrder: 1,
      isRestDay: false,
      targetMuscles: 'Göğüs (Öncelikli), Sırt, Yan Omuz, Triceps, Biceps',
      notes: 'Üst göğüs ve sırt hacmini hedefler. Tam 7 egzersiz, 18 çalışma seti.',
      exercises: CANONICAL_UPPER_A_EXERCISES
    },
    {
      id: 'day-tue-lower-a',
      dayType: 'lower_a',
      dayName: 'Salı: Lower A — Bacak ve Arka Zincir',
      dayOrder: 2,
      isRestDay: false,
      targetMuscles: 'Hamstrings, Quads, Calves',
      notes: 'RDL ve Leg Press odaklı alt gövde oturumu.',
      exercises: BASELINE_LOWER_A_EXERCISES
    },
    {
      id: 'day-wed-rest-1',
      dayType: 'rest',
      dayName: 'Çarşamba: Dinlenme ve Toparlanma',
      dayOrder: 3,
      isRestDay: true,
      targetMuscles: 'Toparlanma',
      notes: 'Hidrasyon, uyku ve esneme günü.',
      exercises: []
    },
    {
      id: 'day-thu-upper-b',
      dayType: 'upper_b',
      dayName: 'Perşembe: Upper B — Omuz Öncelikli',
      dayOrder: 4,
      isRestDay: false,
      targetMuscles: 'Omuz (Öncelikli - Ön/Yan/Arka), Sırt, Üst Göğüs, Kollar',
      notes: 'Geniş ve yuvarlak omuz başları için omuz hacmi öncelikli seans.',
      exercises: BASELINE_UPPER_B_EXERCISES
    },
    {
      id: 'day-fri-rest-2',
      dayType: 'rest',
      dayName: 'Cuma: Dinlenme ve Toparlanma',
      dayOrder: 5,
      isRestDay: true,
      targetMuscles: 'Toparlanma',
      notes: 'Kas glikojen depolarını doldurma ve mobilite.',
      exercises: []
    },
    {
      id: 'day-sat-lower-b',
      dayType: 'lower_b',
      dayName: 'Cumartesi: Lower B — Bacak ve Kalça',
      dayOrder: 6,
      isRestDay: false,
      targetMuscles: 'Quads, Glutes, Hamstrings, Calves',
      notes: 'Squat ve unilateral kalça/kuadriseps vurgusu.',
      exercises: BASELINE_LOWER_B_EXERCISES
    },
    {
      id: 'day-sun-rest-3',
      dayType: 'rest',
      dayName: 'Pazar: Dinlenme ve Haftalık Değerlendirme',
      dayOrder: 7,
      isRestDay: true,
      targetMuscles: 'Tam Toparlanma',
      notes: 'Haftalık kilo ortalamasını kaydetme ve yeni haftaya hazırlık.',
      exercises: []
    }
  ]
};
