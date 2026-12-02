import React, { useState, useEffect } from 'react';
import {
  Flame,
  Snowflake,
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Info,
  ChevronRight,
  ShieldCheck,
  Zap,
  Activity,
  Heart,
  Sparkles,
  Youtube
} from 'lucide-react';

interface ProtocolItem {
  id: string;
  type: 'warmup' | 'cooldown';
  phase?: 'Raise' | 'Activate' | 'Mobilize' | 'Potentiate' | 'Down-Regulate' | 'Static-Stretch';
  title: string;
  targetMuscles: string;
  durationOrReps: string;
  defaultSeconds: number;
  scientificBenefit: string;
  instructions: string[];
  whyImportant: string;
  badgeColor: string;
}

const PROTOCOLS: ProtocolItem[] = [
  // --- ISINMA (WARM-UP / RAMP PROTOKOLÜ) ---
  {
    id: 'w-raise',
    type: 'warmup',
    phase: 'Raise',
    title: 'Hafif Kardiyo & Dolaşım Artışı',
    targetMuscles: 'Kardiyovasküler Sistem & Tüm Vücut',
    durationOrReps: '3–5 Dakika',
    defaultSeconds: 240,
    scientificBenefit:
      'Kas dokusu ısısını ve sinir iletim hızını artırır. Kas viskozitesini düşürerek liflerin daha esnek ve yırtılmaya dirençli olmasını sağlar.',
    instructions: [
      'Eliptik, hafif tempolu kürek veya koşu bandında %50-60 maksimum kalp ritminde hareket edin.',
      'Nefes nefese kalmadan, hafif terleme başlayana kadar sürdürün.',
      'Enerji depolarını tüketmeyin; amaç yorulmak değil, kan akışını hızlandırmaktır.'
    ],
    whyImportant:
      'Her 1°C vücut ısısı artışı, sinir iletim hızını %4–5 oranında hızlandırır ve kas kasılma verimini yükseltir.',
    badgeColor: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
  },
  {
    id: 'w-scapular',
    type: 'warmup',
    phase: 'Activate',
    title: 'Skapular Duvar Kayması (Scapular Wall Slides)',
    targetMuscles: 'Serratus Anterior & Alt Trapezius',
    durationOrReps: '2 Set × 10–12 Tekrar',
    defaultSeconds: 45,
    scientificBenefit:
      'Kürek kemiğinin torasik kafes üzerindeki ritmini (scapulohumeral rhythm) optimize eder. İtiş egzersizlerinde omuz sıkışmasını engeller.',
    instructions: [
      'Sırtınızı, kalçanızı ve başınızı duvara yaslayın.',
      'Kollarınızı "W" pozisyonundan duvara temasını kesmeden yavaşça yukarı doğru "Y" pozisyonuna kaydırın.',
      'Tepe noktada kürek kemiklerinizi yukarı ve dışa doğru hissettikten sonra kontrollüce geri indirin.'
    ],
    whyImportant:
      'Bench press ve Shoulder Press gibi ağır itişlerde omuz eklemini sabitleyerek rotator manşet sakatlıklarını önler.',
    badgeColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  },
  {
    id: 'w-glute-bridge',
    type: 'warmup',
    phase: 'Activate',
    title: 'Glute Bridge (Kalça Aktivasyonu)',
    targetMuscles: 'Gluteus Maximus & Hamstring',
    durationOrReps: '2 Set × 12 Tekrar (2 sn Tepe Sıkma)',
    defaultSeconds: 45,
    scientificBenefit:
      'Gün boyu oturmaktan kaynaklanan "glute amnesia" (kalça uyuşukluğu) durumunu kırar. Squat ve Leg Press sırasında kalçanın tam devreye girmesini sağlar.',
    instructions: [
      'Sırtüstü uzanın, dizlerinizi bükün ve ayak tabanlarınızı kalça genişliğinde yere basın.',
      'Topuklarınızdan güç alarak kalçanızı yukarı itin.',
      'Tepe noktada glute kaslarınızı 2 saniye kuvvetlice sıkın, belinizi aşırı bükmeyin.'
    ],
    whyImportant:
      'Aktivasyon yapılmadığında kalça yerine bel omurları (erector spinae) kompensasyon yapar ve bel fıtığı riskini artırır.',
    badgeColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  },
  {
    id: 'w-worlds-greatest',
    type: 'warmup',
    phase: 'Mobilize',
    title: "Dünyanın En İyi Esnemesi (World's Greatest Stretch)",
    targetMuscles: 'Torasik Omurga, Kalça Fleksörleri, Hamstring & Kasık',
    durationOrReps: 'Her İki Taraf İçin 5–6 Tekrar',
    defaultSeconds: 60,
    scientificBenefit:
      'Vücudun en önemli üç hareket kavşağı olan kalça, ayak bileği ve torasik omurgayı aynı anda mobilize eder.',
    instructions: [
      'Derin bir lunge pozisyonuna geçin (sağ ayak önde, sol bacak geride gergin).',
      'Sağ dirseğinizi sağ ayak bileğinizin iç tarafına doğru yaklaştırın.',
      'Ardından sağ kolunuzu tavana doğru açarak göğsünüzü yana döndürün ve yukarı bakın.',
      'Hareketi akıcı ve kontrollü şekilde tekrarlayın.'
    ],
    whyImportant:
      'Torasik omurga hareketliliği olmadan yapılan ağır hareketlerde boyun ve bel omurları bükülerek aşırı basınca maruz kalır.',
    badgeColor: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20'
  },
  {
    id: 'w-band-dislocates',
    type: 'warmup',
    phase: 'Mobilize',
    title: 'Direnç Bandı / Sopa ile Omuz Rotasyonu (Dislocates)',
    targetMuscles: 'Rotator Manşet, Pektoralis Minor & Ön Omuz',
    durationOrReps: '2 Set × 12–15 Akıcı Tekrar',
    defaultSeconds: 45,
    scientificBenefit:
      'Omuz eklem kapsülünün iç ve dış rotasyon açıklığını artırır. Eklem kapsülüne sinovyal sıvı pompalar.',
    instructions: [
      'Bir lastik bandı veya hafif sopayı geniş tutuşla kavrayın.',
      'Dirsekleri kırmadan, kontrollü bir yay çizerek başınızın üzerinden sırtınıza doğru geçirin.',
      'Zorlanma hissettiğiniz noktada tutuşunuzu biraz daha genişletin; asla zorlamayın.'
    ],
    whyImportant:
      'Omuz eklemi vücudun en hareketli ve en dengesiz eklemidir; mobilizasyon omuz başının yuvasında kalmasını sağlar.',
    badgeColor: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20'
  },
  {
    id: 'w-pap',
    type: 'warmup',
    phase: 'Potentiate',
    title: 'Piramit Ramp Setleri (Potentiation / PAP)',
    targetMuscles: 'Günün İlk Ana Egzersizi',
    durationOrReps: '3 Isınma Seti (Boş Bar, %50, %75)',
    defaultSeconds: 90,
    scientificBenefit:
      'Post-Activation Potentiation (PAP) mekanizması ile yüksek eşikli tip IIx motor üniteleri ateşler. Ana çalışma setinde %5–8 daha yüksek kuvvet üretimi sağlar.',
    instructions: [
      '1. Set: Yalnızca boş bar veya hafif dambıl ile 8–10 kontrollü tekrar.',
      '2. Set: Çalışma ağırlığınızın %50’si ile 4–5 patlayıcı tekrar.',
      '3. Set: Çalışma ağırlığınızın %75’i ile 2 patlayıcı tekrar (asla yorulmayın).',
      '2 dakika dinlenin ve ana çalışma setlerinize başlayın.'
    ],
    whyImportant:
      'Soğuk kasla doğrudan ağır sete girmek motor ünitelerin sadece bir kısmını devreye sokar ve kas yırtılmalarının 1 numaralı sebebidir.',
    badgeColor: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20'
  },

  // --- SOĞUMA (COOL-DOWN / YENİLENME & PARASEMPATİK PROTOKOLÜ) ---
  {
    id: 'c-breathing',
    type: 'cooldown',
    phase: 'Down-Regulate',
    title: '4-7-8 Diyafram Nefesi & Parasempatik Geçiş',
    targetMuscles: 'Merkezi Sinir Sistemi (Vagus Siniri Aktivasyonu)',
    durationOrReps: '2–3 Dakika (5–8 Döngü)',
    defaultSeconds: 120,
    scientificBenefit:
      'Sempatik (savaş-kaç) durumdan parasempatik (dinlen-büyü) duruma geçişi tetikler. Nabzı düşürür, kortizol yıkımını durdurur ve protein sentezini (MPS) başlatır.',
    instructions: [
      'Rahat bir pozisyonda matın üzerine uzanın veya bağdaş kurun.',
      'Burnunuzdan 4 saniye boyunca derin ve sessizce nefes alın (karnınız şişsin).',
      'Nefesinizi 7 saniye tutun.',
      'Ağzınızdan 8 saniye boyunca yavaşça ve "vuuş" sesi çıkararak verin.'
    ],
    whyImportant:
      'Kas antrenmanda değil, toparlanma sırasında büyür. Antrenman sonrası sempatik durumda kalmak kas protein sentezinin başlamasını geciktirir.',
    badgeColor: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
  },
  {
    id: 'c-pec-doorway',
    type: 'cooldown',
    phase: 'Static-Stretch',
    title: 'Kapı Eşiği Göğüs Esnetmesi (Doorway Chest Stretch)',
    targetMuscles: 'Pectoralis Major & Pectoralis Minor',
    durationOrReps: '2 Set × 30–40 Saniye',
    defaultSeconds: 40,
    scientificBenefit:
      'Ağır göğüs itişleri sonrası kısalan göğüs liflerini orijinal dinlenme boyuna uzatır. Omuzların öne yuvarlanmasını (kamburluk postürü) engeller.',
    instructions: [
      'Bir kapı eşiğinde veya dikey direkte durun.',
      'Ön kolunuzu kapı pervazına 90 derece açıyla yaslayın.',
      'Gövdenizi hafifçe ileri ve zıt yöne doğru döndürerek göğüs liflerinde tatlı bir gerginlik hissedin.',
      'Derin nefes vererek 30-40 saniye gerginliği koruyun.'
    ],
    whyImportant:
      'Antrenman sonrasında yapılan 30-45 saniyelik statik esneme kan dolaşımını ve metabolit temizliğini artırırken kas boyunu korur.',
    badgeColor: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
  },
  {
    id: 'c-dead-hang',
    type: 'cooldown',
    phase: 'Static-Stretch',
    title: 'Barfiks Barında Pasif Asılma (Dead Hang)',
    targetMuscles: 'Latissimus Dorsi & Omurga Diskleri',
    durationOrReps: '2–3 Set × 30–45 Saniye',
    defaultSeconds: 45,
    scientificBenefit:
      'Squat, deadlift ve barbell row sonrası omurlar üzerinde biriken kompresyon basıncını (yerçekimi baskısını) dekomprese eder. Diskler arasındaki sıvıyı yeniler.',
    instructions: [
      'Barfiks barını omuz genişliğinde tutun.',
      'Ayaklarınızı yerden keserek tamamen serbest bırakın.',
      'Omuzlarınızı kulaklarınıza doğru rahat bırakın ve derin nefes alıp vererek omurganızın uzadığını hissedin.'
    ],
    whyImportant:
      'Ağır yükler omurga disklerini birkaç milimetre sıkıştırır; pasif asılma disk sağlığını ve omurga boyunu hemen yeniler.',
    badgeColor: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
  },
  {
    id: 'c-couch-stretch',
    type: 'cooldown',
    phase: 'Static-Stretch',
    title: 'Couch Stretch (Kalça Fleksörü & Üst Bacak Esnetmesi)',
    targetMuscles: 'Psoas, İliakus & Rectus Femoris',
    durationOrReps: 'Her İki Bacak İçin 45–60 Saniye',
    defaultSeconds: 45,
    scientificBenefit:
      'Bacak antrenmanı sonrası aşırı gerilen iliopsoas grubunu uzatarak pelvik eğimi (anterior pelvic tilt) dengeler. Bel ağrısını engeller.',
    instructions: [
      'Arka ayağınızın üstünü duvara veya bir sehpaya dayayarak lunge pozisyonuna geçin.',
      'Ön bacağınız 90 derece bükülü olsun.',
      'Gövdenizi dikleştirin ve arka bacağınızın kalçasını ileri doğru sıkın.',
      'Ön uyluk ve kasıkta derin esnemeyi hissedin.'
    ],
    whyImportant:
      'Kalça fleksörlerinin kısalması, bel omurlarına sürekli çekme kuvveti uygulayarak kronik bel spazmlarına yol açar.',
    badgeColor: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
  },
  {
    id: 'c-hamstring-floor',
    type: 'cooldown',
    phase: 'Static-Stretch',
    title: 'Oturarak Hamstring & Gastrocnemius Esnetmesi',
    targetMuscles: 'Arka Bacak (Hamstrings) & Kalf',
    durationOrReps: 'Her İki Bacak İçin 30–45 Saniye',
    defaultSeconds: 35,
    scientificBenefit:
      'Antrenman kaynaklı laktat birikimini ve doku içi ödemi azaltır. Gecikmiş kas ağrısının (DOMS) şiddetini hafifletir.',
    instructions: [
      'Yere oturun, bir bacağınızı düz uzatın, diğer ayak tabanınızı iç uyluğa dayayın.',
      'Belinizi yuvarlamadan, göğsünüzü dizinize doğru uzatın.',
      'Ayak parmak ucunuzu hafifçe kendinize çekerek kalf esnemesini de artırın.'
    ],
    whyImportant:
      'Doku elastikiyetini koruyarak sonraki bacak seansında hamstring yırtılmalarını ve kalça gerginliğini önler.',
    badgeColor: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
  }
];

export const WarmupView: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'warmup' | 'cooldown'>('all');
  const [activeProtocolId, setActiveProtocolId] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(30);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  // Timer countdown hook
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0) {
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds]);

  const handleStartTimerFor = (item: ProtocolItem) => {
    setActiveProtocolId(item.id);
    setTimerSeconds(item.defaultSeconds);
    setIsTimerRunning(true);
  };

  const filteredList = PROTOCOLS.filter(p => {
    if (activeFilter === 'warmup') return p.type === 'warmup';
    if (activeFilter === 'cooldown') return p.type === 'cooldown';
    return true;
  });

  const toggleDrawer = (id: string) => {
    setOpenIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    const allOpen = filteredList.every(item => openIds[item.id]);
    if (allOpen) {
      setOpenIds({});
    } else {
      const nextMap: Record<string, boolean> = {};
      filteredList.forEach(item => {
        nextMap[item.id] = true;
      });
      setOpenIds(nextMap);
    }
  };

  return (
    <div className="space-y-6 pb-44 max-w-3xl mx-auto">
      {/* Header */}
      <div className="pt-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5" />
          <span>Bilimsel Performans & Rejenerasyon Protokolü</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight mt-0.5">
          Isınma & Soğuma Rehberi
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
          Kuvvet potansiyelini maksimize eden RAMP dinamik ısınma mimarisi ve kortizolü düşürüp toparlanmayı başlatan parasempatik soğuma adımları.
        </p>
      </div>

      {/* Floating Active Timer Banner (if running or selected) */}
      {activeProtocolId && (
        <div className="p-4 rounded-2xl bg-zinc-900 dark:bg-[#15181F] text-white border border-zinc-800 dark:border-zinc-700/80 shadow-lg flex items-center justify-between gap-4 sticky top-18 z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Aktif Zamanlayıcı</div>
              <div className="text-sm font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                {PROTOCOLS.find(p => p.id === activeProtocolId)?.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="text-xl sm:text-2xl font-bold tabular-numbers font-mono text-emerald-400">
              {Math.floor(timerSeconds / 60)}:
              {String(timerSeconds % 60).padStart(2, '0')}
            </div>

            <button
              onClick={() => setIsTimerRunning(prev => !prev)}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white transition-colors cursor-pointer"
              title={isTimerRunning ? 'Duraklat' : 'Başlat'}
            >
              {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                const item = PROTOCOLS.find(p => p.id === activeProtocolId);
                setTimerSeconds(item?.defaultSeconds || 30);
                setIsTimerRunning(false);
              }}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Sıfırla"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Key Science Banner (Myth vs Fact) */}
      <div className="p-5 sm:p-6 rounded-3xl liquid-glass shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              Altın Kural: Spordan Önce Statik Esneme Yapılmaz!
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Klinik çalışmalar antrenman öncesi yapılan uzun süreli statik esnemenin kas gücünü %5–8 düşürdüğünü kanıtlamıştır.
              <strong className="text-zinc-900 dark:text-zinc-100 font-bold"> Spordan önce Dinamik Mobilite (RAMP), spordan sonra Statik Esneme & Nefes</strong> uygulanmalıdır.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Toggle All Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-zinc-100 dark:bg-white/5 rounded-2xl gap-1 border border-zinc-200/80 dark:border-white/10 shadow-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-white text-zinc-900 dark:bg-emerald-500/25 dark:text-emerald-400 shadow-xs font-bold border border-zinc-200/90 dark:border-emerald-500/40'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Tüm Hareketler ({PROTOCOLS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('warmup')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeFilter === 'warmup'
                ? 'bg-white text-zinc-900 dark:bg-amber-500/25 dark:text-amber-400 shadow-xs font-bold border border-zinc-200/90 dark:border-amber-500/40'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Isınma (RAMP)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('cooldown')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeFilter === 'cooldown'
                ? 'bg-white text-zinc-900 dark:bg-cyan-500/25 dark:text-cyan-400 shadow-xs font-bold border border-zinc-200/90 dark:border-cyan-500/40'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5 text-cyan-500" />
            <span>Soğuma & Yenilenme</span>
          </button>
        </div>

        <button
          type="button"
          onClick={toggleAll}
          className="self-end sm:self-auto px-3.5 py-2 rounded-xl text-[11px] font-bold btn-liquid-secondary cursor-pointer flex items-center gap-1.5 shadow-xs"
        >
          <Zap className="w-3 h-3 text-emerald-500" />
          <span>{filteredList.every(item => openIds[item.id]) ? 'Tümünü Kapat' : 'Tümünü Aç'}</span>
        </button>
      </div>

      {/* Protocols List */}
      <div className="space-y-3">
        {filteredList.map((item) => {
          const isExpanded = openIds[item.id] ?? false;
          const isWarmup = item.type === 'warmup';

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white/85 dark:bg-[#15181F]/80 backdrop-blur-md border border-zinc-200/70 dark:border-zinc-800/70 shadow-xs transition-all overflow-hidden"
            >
              {/* Header Row */}
              <div
                onClick={() => toggleDrawer(item.id)}
                className="p-4 sm:p-4.5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                      isWarmup
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                    }`}
                  >
                    {isWarmup ? <Flame className="w-4 h-4" /> : <Snowflake className="w-4 h-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${item.badgeColor}`}
                      >
                        {item.phase}
                      </span>
                      <span className="text-xs text-zinc-400 tabular-numbers font-medium">
                        {item.durationOrReps}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                      {item.title}
                    </h3>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {item.targetMuscles}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(item.title + ' form guide exercise')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="p-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    title="YouTube'da hareket videosunu izle"
                    aria-label="YouTube Videosu"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleStartTimerFor(item);
                    }}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Bu egzersiz için sayacı başlat"
                  >
                    <Timer className="w-4 h-4" />
                  </button>

                  <ChevronRight
                    className={`w-4 h-4 text-zinc-400 transition-transform ${
                      isExpanded ? 'rotate-90' : ''
                    }`}
                  />
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3.5 text-xs">
                  {/* Scientific Benefit Callout */}
                  <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Bilimsel Faydası (Neden Yapılmalı?):</span>
                    </div>
                    <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {item.scientificBenefit}
                    </p>
                  </div>

                  {/* Why Important */}
                  <div className="flex items-start gap-2 text-zinc-500 dark:text-zinc-400">
                    <Info className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                    <span>
                      <strong className="text-zinc-700 dark:text-zinc-300">Klinik Önemi: </strong>
                      {item.whyImportant}
                    </span>
                  </div>

                  {/* Step by Step Instructions */}
                  <div className="space-y-1.5 pt-1">
                    <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Doğru Form & Uygulama Adımları:
                    </div>
                    <ul className="space-y-1 list-disc list-inside text-zinc-600 dark:text-zinc-400 pl-1">
                      {item.instructions.map((step, sIdx) => (
                        <li key={sIdx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Quick Action Button */}
                  <div className="pt-1 flex items-center justify-end">
                    <button
                      onClick={() => handleStartTimerFor(item)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{item.defaultSeconds} sn Sayacı Başlat</span>
                    </button>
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
