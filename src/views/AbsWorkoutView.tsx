import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Youtube,
  Shield,
  Zap,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Info,
  Clock,
  ExternalLink,
  Flame,
  Award
} from 'lucide-react';

interface AbExercise {
  id: string;
  name: string;
  group: 'Legs (Alt Karın)' | 'Crunch (Üst Karın)' | 'Raises (Pelvik Kaldırma)' | 'Plank (Core Stabilizasyon)' | 'Bicycle (Oblikler & Çapraz Zincir)';
  duration: string;
  targetMuscles: string;
  benefits: string;
  technique: string;
  groupBadge: string;
}

const AB_EXERCISES: AbExercise[] = [
  // 1. Legs Grubu
  {
    id: 'ab-pendulum',
    name: 'Pendulum (Sarkaç)',
    group: 'Legs (Alt Karın)',
    duration: '30 saniye',
    targetMuscles: 'Alt Rektus Abdominis & İç/Dış Oblikler',
    benefits:
      'Bacakların kontrollü biçimde sağa-sola salınımı, omurganın rotasyonel frenleme (anti-rotasyon) gücünü maksimize eder. Gövdeyi yana yatmadan sabit tutarak alt karın kaslarını sürekli gerilimde bırakır.',
    technique:
      'Sırtüstü uzanın, ellerinizi yanlara açarak yere sabitleyin. Bacakları bitişik tutarak bir sarkaç gibi yavaşça 45 derece sağa ve sola yatırın; omuzların yerden kalkmasına izin vermeyin.',
    groupBadge: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
  },
  {
    id: 'ab-scissors',
    name: 'Scissors (Makas Hareketi)',
    group: 'Legs (Alt Karın)',
    duration: '30 saniye',
    targetMuscles: 'Alt Karın & İlio-psoas (Kalça Fleksörleri)',
    benefits:
      'Bacakların yatayda ve dikeyde çapraz kesişmesi, alt karın liflerinde hiç boşluk bırakmadan kesintisiz izometrik yük oluşturur. Göbek altı sarkmalarını toparlamada etkilidir.',
    technique:
      'Belinizi yere bastırın (bel boşluğu kalmamalı). Bacakları yerden 15-20 cm kaldırıp seri ama kontrollü şekilde birbiri üzerinden makas gibi geçirin.',
    groupBadge: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
  },
  {
    id: 'ab-hold',
    name: 'Hollow Leg Hold (Statik Tutuş)',
    group: 'Legs (Alt Karın)',
    duration: '30 saniye',
    targetMuscles: 'Transversus Abdominis & Tüm Rektus Duvarı',
    benefits:
      'Jimnastik kökenli "Hollow Body" prensibiyle çalışır. Transversus abdominis kasını sıkarak iç organları içeri çeker; karın duvarına doğal bir korse/vakum etkisi kazandırır.',
    technique:
      'Kürek kemiklerini ve bacakları aynı anda 15 cm yukarı kaldırın. Bütün vücudunuz bir yay (muz) şeklinde olmalı, nefesi göğüsten alarak karnı içeriye kilitleyin.',
    groupBadge: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
  },

  // 2. Crunch Grubu
  {
    id: 'ab-pulse-crunch',
    name: 'Pulse Crunch (Kısa Nabız Sıkıştırması)',
    group: 'Crunch (Üst Karın)',
    duration: '30 saniye',
    targetMuscles: 'Üst Rektus Abdominis Lifleri',
    benefits:
      'Tam aşağı inmeden tepe noktada aralıksız küçük vuruşlar yapmak, kas içindeki kan akışını kısarak yoğun metabolik stres ve laktat birikimi sağlar. Karın liflerinin kalınlaşmasını (hipertrofisini) tetikler.',
    technique:
      'Dizler bükülü, ayaklar yerde. Gövdeyi sadece kürek kemikleri kalkana kadar kaldırın ve bu tepe kasılma noktasında 2-3 cm aralıkla sürekli nabız gibi sıkıştırın.',
    groupBadge: 'text-[#FF650B] bg-[#FF650B]/10 border-[#FF650B]/25'
  },
  {
    id: 'ab-normal-crunch',
    name: 'Normal Controlled Crunch',
    group: 'Crunch (Üst Karın)',
    duration: '30 saniye',
    targetMuscles: 'Rektus Abdominis',
    benefits:
      'Omurganın fleksiyon hareketini tam biyomekanik aralıkta çalıştırır. Boynu çekmeden sadece karın kasını kısaltarak omurgayı korur.',
    technique:
      'Eller şakaklarda, çene göğse yapışmadan tavana bakar pozisyonda karın kaslarını göğüs kafesine doğru büzerek yükselin ve kontrollü inin.',
    groupBadge: 'text-[#FF650B] bg-[#FF650B]/10 border-[#FF650B]/25'
  },
  {
    id: 'ab-3sec-crunch',
    name: '3 Sec On Top Crunch (3 Saniye Tepe Duraklama)',
    group: 'Crunch (Üst Karın)',
    duration: '30 saniye',
    targetMuscles: 'Üst & Orta Rektus Abdominis',
    benefits:
      'Momentumu (savurarak kalkmayı) tamamen ortadan kaldırır. Tepe noktadaki 3 saniyelik statik kasılma, motor ünitelerin %100’ünün ateşlenmesini zorunlu kılar.',
    technique:
      'Kalkışın tepe noktasında ciğerlerdeki tüm havayı boşaltıp 1-2-3 diye sayarak karın kaslarınızı tüm gücünüzle sıkın, ardından yavaşça bırakın.',
    groupBadge: 'text-[#FF650B] bg-[#FF650B]/10 border-[#FF650B]/25'
  },

  // 3. Raises Grubu
  {
    id: 'ab-hip-raises',
    name: 'Hip Raises (Tavşan Kaldırma / Pelvik İtiş)',
    group: 'Raises (Pelvik Kaldırma)',
    duration: '30 saniye',
    targetMuscles: 'Alt Rektus & Derin Pelvik Taban',
    benefits:
      'Bacakları değil pelviti (leğen kemiğini) yukarı kaldırdığı için kalça fleksörlerini devre dışı bırakıp doğrudan alt karın kaslarına yük bindirir.',
    technique:
      'Bacaklar tavana dik. Ayak tabanlarınızla tavana basıyormuş gibi kalçanızı sadece 5-10 cm yukarı dikey itin; bacakları başınızın arkasına savurmayın.',
    groupBadge: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20'
  },
  {
    id: 'ab-knees',
    name: 'Knee Tucks (Dize Çekme)',
    group: 'Raises (Pelvik Kaldırma)',
    duration: '30 saniye',
    targetMuscles: 'Tüm Karın Duvarı',
    benefits:
      'Gövdenin ve bacakların eşzamanlı birbirine yaklaşması, karın kasının hem alt hem üst ucunun aynı anda kısalmasını sağlayarak çift yönlü uyarım verir.',
    technique:
      'Eller arkada destek pozisyonunda; dizleri göğsünüze çekerken gövdenizi de öne hafifçe bükün, ardından uzatın.',
    groupBadge: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20'
  },
  {
    id: 'ab-leg-negatives',
    name: 'Leg Negatives (Yavaş Eksantrik İndirme)',
    group: 'Raises (Pelvik Kaldırma)',
    duration: '30 saniye',
    targetMuscles: 'Eksantrik Alt Karın',
    benefits:
      'Kas liflerinin boyu uzarken yük altında kaldığı eksantrik evre, en yüksek mekanik gerilimi üretir ve kas hacmi büyümesini en hızlı tetikleyen fazdır.',
    technique:
      'Bacakları hızlıca yukarı kaldırın, ancak aşağı indirirken en az 4-5 saniyeye yayarak milim milim indirin. Belin yerden kalkmasına izin vermeyin.',
    groupBadge: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20'
  },

  // 4. Plank Grubu
  {
    id: 'ab-full-knees',
    name: 'Full Knees to Elbow Plank',
    group: 'Plank (Core Stabilizasyon)',
    duration: '30 saniye',
    targetMuscles: 'Serratus Anterior, Transversus & Rektus',
    benefits:
      'Düz plank duruşundaki anti-ekstansiyon gücünü dinamik diz çekmeyle birleştirir. Bel fıtığına karşı omurga çevresini zırh gibi korur.',
    technique:
      'Düz plank pozisyonunda sırtınızı kamburlaştırmadan sırayla bir dizinizi burnunuza / göğsünüze doğru çekip 1 saniye sıkın.',
    groupBadge: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20'
  },
  {
    id: 'ab-side-knees',
    name: 'Side Knees Plank (Spider-Man Plank)',
    group: 'Plank (Core Stabilizasyon)',
    duration: '30 saniye',
    targetMuscles: 'Dış Oblikler & Yan Bel Hattı',
    benefits:
      'Dizin dirseğin dışına doğru çekilmesi, oblik kaslarında yan sıkışma yaratır. Beli incelten ve V-şeklindeki "Adonis kemeri" hattını belirginleştiren ana harekettir.',
    technique:
      'Plank pozisyonunda sağ dizinizi dıştan dolandırarak sağ dirseğinize değdirmeye çalışın; kalçayı havaya dikmeyin.',
    groupBadge: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20'
  },
  {
    id: 'ab-plank-jumps',
    name: 'Plank Jumps (Sıçrayarak Karın Çekme)',
    group: 'Plank (Core Stabilizasyon)',
    duration: '30 saniye',
    targetMuscles: 'Kardiyovasküler & Patlayıcı Core',
    benefits:
      'Kısa dinlenmeli bu antrenmanda kalp ritmini yükselterek yağ yakım metabolizmasını zirveye çıkarır, aynı zamanda refleksif core sertleşmesi sağlar.',
    technique:
      'Şınav pozisyonunda ayaklarınızı sıçrayarak ellerinize yakınlaştırın, ardından tekrar geriye sıçrayarak plank pozisyonuna dönün.',
    groupBadge: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20'
  },

  // 5. Bicycle Grubu
  {
    id: 'ab-bicycle-crunch',
    name: 'Bicycle Crunch (Çapraz Bisiklet)',
    group: 'Bicycle (Oblikler & Çapraz Zincir)',
    duration: '30 saniye',
    targetMuscles: 'Rektus Abdominis + İç/Dış Oblikler',
    benefits:
      'Amerikan Egzersiz Konseyi (ACE) ve EMG biyomekanik araştırmalarında karın kaslarını ve oblikleri aynı anda en yüksek oranda aktive eden 1 numaralı egzersiz seçilmiştir.',
    technique:
      'Sağ dirseğinizi sol dizinize uzatırken diğer bacağı düz uzatın. Boynunuzu çekmeyin, göğüs kafesinizi çapraz döndürün.',
    groupBadge: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20'
  },
  {
    id: 'ab-slow-bicycle',
    name: 'Slow Bicycle Crunch (Yavaş & Odaklı)',
    group: 'Bicycle (Oblikler & Çapraz Zincir)',
    duration: '30 saniye',
    targetMuscles: 'Oblikler & Derin Core',
    benefits:
      'Hızlı yapıldığında devreye giren momentumu sıfırlayarak kasın sürekli gerilim altında (TUT - Time Under Tension) kalmasını sağlar.',
    technique:
      'Her çapraz sıkışmada 2 tam saniye duraklayın, karın kaslarınızdaki yanmayı hissedin.',
    groupBadge: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20'
  },
  {
    id: 'ab-finisher',
    name: 'Burnout Finisher (Son Güçle Bitiş)',
    group: 'Bicycle (Oblikler & Çapraz Zincir)',
    duration: '30 saniye',
    targetMuscles: 'Tüm Karın Kas Grubu',
    benefits:
      'Geriye kalan tüm glikojen depolarını tüketerek laktik asit eşiğini aşar ve antrenman sonrası aşırı oksijen tüketimini (EPOC - yağ yakımı) başlatır.',
    technique:
      'Formu bozmadan son 30 saniye boyunca yapabildiğiniz maksimum tempoda hareket edin.',
    groupBadge: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20'
  }
];

export const AbsWorkoutView: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(null);

  // 8-minute interactive routine timer (480 seconds)
  const [routineSeconds, setRoutineSeconds] = useState(480);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && routineSeconds > 0) {
      interval = setInterval(() => {
        setRoutineSeconds(prev => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (routineSeconds === 0) {
      setIsTimerRunning(false);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, routineSeconds]);

  const toggleTimer = () => setIsTimerRunning(prev => !prev);
  const resetTimer = () => {
    setIsTimerRunning(false);
    setRoutineSeconds(480);
  };

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const filteredExercises = selectedGroup === 'all'
    ? AB_EXERCISES
    : AB_EXERCISES.filter(ex => ex.group.includes(selectedGroup));

  const groups = [
    { id: 'all', label: 'Tüm Hareketler (15)' },
    { id: 'Legs', label: 'Alt Karın' },
    { id: 'Crunch', label: 'Üst Karın' },
    { id: 'Raises', label: 'Kaldırmalar' },
    { id: 'Plank', label: 'Plank' },
    { id: 'Bicycle', label: 'Bisiklet & Oblik' }
  ];

  return (
    <div className="space-y-6 pb-44 max-w-3xl mx-auto">
      {/* Header */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-widest flex items-center gap-1.5 font-body">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>ÖZEL CORE & KARIN PROTOKOLÜ</span>
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)] mt-0.5">
            8 DAKİKA KARIN KASI.
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-body">
            Veli Kaan Süzgün’ün en etkili ekipmansız karın kası antrenmanı, video analizi ve biyomekanik rehberi
          </p>
        </div>

        {/* Live Timer Pill */}
        <div className="flex items-center gap-2 titanium-card p-2 rounded-xl shadow-xs self-start sm:self-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] rounded-lg font-mono text-xs font-bold tabular-numbers border border-[var(--accent-primary)]/30">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimer(routineSeconds)}</span>
          </div>
          <button
            type="button"
            onClick={toggleTimer}
            className="p-2 rounded-lg btn-titanium-primary text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
            title={isTimerRunning ? 'Duraklat' : 'Sayacı Başlat'}
          >
            {isTimerRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            title="Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Embedded YouTube Video Container */}
      <div className="rounded-2xl overflow-hidden bg-black border border-[var(--border-subtle)] shadow-xl relative">
        <div className="aspect-video w-full">
          <iframe
            src="https://www.youtube-nocookie.com/embed/zc5Er7QQRUM?rel=0&modestbranding=1"
            title="8 Min Hardest Abs Workout at Home // The Most Effective! - Veli Kaan Süzgün"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
        <div className="p-4 bg-zinc-900/90 backdrop-blur-md text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Youtube className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-bold truncate">
              8 Min Hardest Abs Workout at Home // The Most Effective! (No Equipment)
            </span>
          </div>
          <a
            href="https://youtu.be/zc5Er7QQRUM?si=kFqfh3WJHV5T5Oeq"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-[var(--accent-primary)] transition-colors shrink-0 font-medium"
          >
            <span>YouTube'da Aç</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Routine Architecture Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl titanium-card shadow-xs">
          <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
            Toplam Süre
          </span>
          <div className="text-lg font-display italic uppercase text-[var(--text-main)] mt-0.5 tabular-numbers">
            8 Dakika
          </div>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Aralıksız Yoğunluk</span>
        </div>

        <div className="p-4 rounded-2xl titanium-card shadow-xs">
          <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
            Dinlenme Formatı
          </span>
          <div className="text-lg font-display italic uppercase text-[var(--text-main)] mt-0.5">
            4 × 5 saniye
          </div>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Mikro toparlanma</span>
        </div>

        <div className="p-4 rounded-2xl titanium-card shadow-xs">
          <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
            Ekipman
          </span>
          <div className="text-lg font-display italic uppercase text-[var(--accent-primary)] mt-0.5">
            Sıfır Ekipman
          </div>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Sadece Mat / Zemin</span>
        </div>

        <div className="p-4 rounded-2xl titanium-card shadow-xs">
          <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
            Hedef
          </span>
          <div className="text-lg font-display italic uppercase text-[var(--text-main)] mt-0.5">
            Sixpack & Core
          </div>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Tüm lif açıları</span>
        </div>
      </div>

      {/* Movement Filter Tabs */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs">
        <div className="flex items-center gap-1.5 min-w-max">
          {groups.map(g => (
            <button
              key={g.id}
              onClick={() => setSelectedGroup(g.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                selectedGroup === g.id
                  ? 'bg-rose-600 text-white shadow-xs font-bold'
                  : 'bg-white dark:bg-[#15181F] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-zinc-200/90 dark:border-zinc-800'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-zinc-400 tabular-numbers whitespace-nowrap hidden sm:inline">
          {filteredExercises.length} egzersiz
        </span>
      </div>

      {/* Drawers / Accordion of Exercises */}
      <div className="space-y-3">
        {filteredExercises.map((exercise, idx) => {
          const isExpanded = expandedExerciseId === exercise.id;

          return (
            <div
              key={exercise.id}
              className="rounded-2xl bg-white/85 dark:bg-[#15181F]/75 backdrop-blur-md border border-zinc-200/70 dark:border-zinc-800/70 shadow-xs transition-all overflow-hidden"
            >
              {/* Drawer Header (Always visible & tap to toggle) */}
              <div
                onClick={() => setExpandedExerciseId(isExpanded ? null : exercise.id)}
                className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${exercise.groupBadge}`}>
                        {exercise.group.split(' ')[0]}
                      </span>
                      <span className="text-xs text-zinc-400 tabular-numbers font-medium">
                        {exercise.duration}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      {exercise.name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                    {exercise.targetMuscles.split('&')[0]}
                  </span>
                  <div className="p-1 rounded-lg text-zinc-400">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              {/* Drawer Expanded Details */}
              {isExpanded && (
                <div className="px-4 pb-5 pt-1 space-y-3.5 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
                  {/* Scientific Benefit Callout */}
                  <div className="p-3.5 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/20 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Biyomekanik Faydası (Neden En Etkili?):</span>
                    </div>
                    <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      {exercise.benefits}
                    </p>
                  </div>

                  {/* Proper Form Instructions */}
                  <div className="space-y-1">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 block">
                      Kusursuz Form & Püf Noktası:
                    </span>
                    <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {exercise.technique}
                    </p>
                  </div>

                  {/* Target muscles pill */}
                  <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                    <span className="font-medium">Hedef Odak:</span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      {exercise.targetMuscles}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
