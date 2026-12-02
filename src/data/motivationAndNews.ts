export interface MotivationQuote {
  id: string;
  text: string;
  author: string;
  theme: 'Disiplin' | 'Stoacı Güç' | 'Tutarlılık' | 'Zihinsel Dayanıklılık';
}

export interface FitnessNewsItem {
  id: string;
  title: string;
  summary: string;
  category: 'Hipertrofi' | 'Beslenme' | 'Toparlanma' | 'Hidrasyon';
  readTime: string;
  dateLabel: string;
}

export const MOTIVATION_QUOTES: MotivationQuote[] = [
  {
    id: 'q1',
    text: 'Disiplin, o an ne hissettiğinle ilgilenmez; belirlediğin saatte barın altına girmeni sağlar.',
    author: 'Iron Journal Manifestosu',
    theme: 'Disiplin'
  },
  {
    id: 'q2',
    text: 'Büyük şeyler bir anda olmaz; her gün eklediğin 1 tekrar ve 1 litre su zamanla heykeli ortaya çıkarır.',
    author: 'Epiktetos (Uyarlama)',
    theme: 'Stoacı Güç'
  },
  {
    id: 'q3',
    text: 'Kendini fetheden, en ağır ağırlığı kaldırandan daha güçlüdür.',
    author: 'Seneca',
    theme: 'Stoacı Güç'
  },
  {
    id: 'q4',
    text: 'Motivasyon seni başlatır, tutarlılık ve kayıt tutmak seni hedefine ulaştırır.',
    author: 'Iron Journal',
    theme: 'Tutarlılık'
  },
  {
    id: 'q5',
    text: 'Zorlu setin son 2 tekrarı konfor alanının bittiği, gerçek gelişimin başladığı yerdir.',
    author: 'Hipertrofi İlkesi',
    theme: 'Zihinsel Dayanıklılık'
  },
  {
    id: 'q6',
    text: 'Engel, yolun ta kendisidir. Bugünkü yorgunluk yarınki kuvvetin hammaddesidir.',
    author: 'Marcus Aurelius',
    theme: 'Stoacı Güç'
  },
  {
    id: 'q7',
    text: 'Ölçmediğin gelişimi yönetemezsin. Her set, her öğün, her yudum kayda değer.',
    author: 'Iron Journal',
    theme: 'Disiplin'
  }
];

export const FITNESS_NEWS_FEED: FitnessNewsItem[] = [
  {
    id: 'n1',
    title: 'Kas Protein Sentezi ve Uyku Penceresi',
    summary: 'Geceleri 7.5 saatin üzerinde kesintisiz uyku, büyüme hormonu salınımını ve ertesi günkü bileşik hareket kuvvetini %12 artırıyor.',
    category: 'Toparlanma',
    readTime: '2 dk',
    dateLabel: 'Güncel Araştırma'
  },
  {
    id: 'n2',
    title: 'Hidrasyon Eksikliği Kuvvet Çıktısını Nasıl Düşürür?',
    summary: 'Vücut ağırlığının yalnızca %2’si kadar sıvı kaybı bile yüksek yoğunluklu setlerde tekrar performansını ve odaklanmayı düşürür.',
    category: 'Hidrasyon',
    readTime: '2 dk',
    dateLabel: 'Spor Bilimi'
  },
  {
    id: 'n3',
    title: 'Günlük Protein Dağılımı: Öğün Başına 30-45g Kuralı',
    summary: 'Toplam günlük proteini 3-4 dengeli öğüne bölmek, gün boyu lösin eşiğini tetikleyerek kas onarımını optimize eder.',
    category: 'Beslenme',
    readTime: '3 dk',
    dateLabel: 'Beslenme Özeti'
  },
  {
    id: 'n4',
    title: 'Esnetilmiş Pozisyonda Mekanik Gerilim',
    summary: 'Dumbbell Curl ve RDL gibi hareketlerde alt esneme noktasına kontrollü inmek, kas hacmi artışında en belirleyici faktörlerden biridir.',
    category: 'Hipertrofi',
    readTime: '2 dk',
    dateLabel: 'Biyomekanik'
  },
  {
    id: 'n5',
    title: 'Kreatin Monohidrat + Elektrolit Sinerjisi',
    summary: 'Düzenli su tüketimi ile birlikte alınan günlük 5g kreatin, kas içi fosfokreatin depolarını ve hücre hacmini destekler.',
    category: 'Beslenme',
    readTime: '2 dk',
    dateLabel: 'Takviye Rehberi'
  }
];

export function getDailyQuote(date = new Date()): MotivationQuote {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return MOTIVATION_QUOTES[dayOfYear % MOTIVATION_QUOTES.length];
}

export function getDailyNews(date = new Date()): FitnessNewsItem {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return FITNESS_NEWS_FEED[dayOfYear % FITNESS_NEWS_FEED.length];
}
