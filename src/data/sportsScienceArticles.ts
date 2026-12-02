export interface SportsScienceArticle {
  id: string;
  title: string;
  originalTitle: string;
  authors: string;
  year: number;
  journal: string;
  pmidOrDoi: string;
  category: 'hypertrophy' | 'biomechanics' | 'nutrition' | 'recovery';
  categoryLabel: string;
  evidenceLevel: 'Meta-Analiz' | 'Sistematik Derleme' | 'Randomize Kontrollü (RCT)' | 'Kılavuz & Meta-Analiz';
  summary: string;
  keyFindings: string[];
  practicalApplication: string;
}

export const SPORTS_SCIENCE_ARTICLES: SportsScienceArticle[] = [
  {
    id: 'sci-01',
    title: 'Mekanik Gerilim ve Esnetilmiş Pozisyonda Hipertrofi (Lengthened Partials)',
    originalTitle: 'The effects of range of motion on muscle development during resistance training',
    authors: 'Brad J. Schoenfeld, Milo Wolf et al.',
    year: 2023,
    journal: 'Sports Medicine',
    pmidOrDoi: 'PMID: 37578562',
    category: 'hypertrophy',
    categoryLabel: 'Kas Büyümesi',
    evidenceLevel: 'Meta-Analiz',
    summary:
      'Kas liflerinin en uzun (esnetilmiş) pozisyonda maruz kaldığı mekanik gerilim, titin proteinini ve sarkomer oluşumunu tetikleyerek maksimum kas protein sentezi sağlar.',
    keyFindings: [
      'Kasın esnetildiği alt pozisyonda yapılan tekrarlar (Incline Curl, RDL, Preacher), kısalmış tepe pozisyona kıyasla %25-35 daha fazla hipertrofi sağlamaktadır.',
      'Tam hareket aralığı (Full ROM) özellikle eksantrik fazda esnemeye izin veren kısımlarda en etkilidir.',
      'Tükenişe yakın tekrarlarda son birkaç tekrarı esneme pozisyonunda yarım (lengthened partials) yapmak kas fibrillerini aşırı uyarır.'
    ],
    practicalApplication:
      'Incline Dumbbell Curl veya RDL yaparken alt esneme noktasında 1 saniye kontrollü bekleyin; kası tam esnetmeden aceleyle yukarı çekmeyin.'
  },
  {
    id: 'sci-02',
    title: 'Haftalık Set Hacmi ve Doz-Yanıt İlişkisi (Volume Landmark)',
    originalTitle: 'Dose-response relationship between weekly resistance training volume and muscle mass',
    authors: 'Brad J. Schoenfeld, Dan Ogborn, James W. Krieger',
    year: 2017,
    journal: 'Journal of Sports Sciences',
    pmidOrDoi: 'PMID: 27433960',
    category: 'hypertrophy',
    categoryLabel: 'Hacim Analizi',
    evidenceLevel: 'Meta-Analiz',
    summary:
      'Kas grubu başına haftalık 10 ila 20 zorlu set, kas gelişimi için optimal dozdur. Tek seansta 8-10 setten fazlası "hurda hacim" (junk volume) oluşturur.',
    keyFindings: [
      'Haftalık <5 set yapanlara kıyasla 10+ set yapan grupta kas hipertrofisi anlamlı derecede daha yüksek bulunmuştur.',
      'Bir kas grubunu tek günde 15 set çalıştırmak yerine, haftada 2 güne (örneğin Upper A & Upper B olarak 6-8 set) bölmek kas protein sentezini iki kez tetikler.',
      'Seans başına 10 setten sonra gelen setlerin kas inşasına katkısı sıfıra yaklaşırken merkezi sinir sistemi yorgunluğunu katlar.'
    ],
    practicalApplication:
      'Her kas grubu için haftada 12-16 kaliteli, yüksek odaklı set hedefleyin. Seansları göğüs için 6-8 set ile sınırlandırıp haftaya yayın.'
  },
  {
    id: 'sci-03',
    title: 'RIR ve Tükenişe Yakınlık: Her Sette Gerçekten Tükenmeli Miyiz?',
    originalTitle: 'Does training to failure maximize muscle hypertrophy? A meta-analysis',
    authors: 'Vieira et al. / Schoenfeld & Grgic',
    year: 2021,
    journal: 'Sports Medicine Open',
    pmidOrDoi: 'PMID: 33433856',
    category: 'hypertrophy',
    categoryLabel: 'Antrenman Şiddeti',
    evidenceLevel: 'Sistematik Derleme',
    summary:
      'Tükenişe 1-2 tekrar kala (RIR 1-2) bırakılan setler, mutlak tükenişe (RIR 0) kıyasla aynı oranda kas lifi uyarır ancak sinir sistemi toparlanma süresini yarı yarıya azaltır.',
    keyFindings: [
      'Motor ünite katılımı (Henneman ilkesi) tükenişten 3 tekrar önce maksimum seviyeye ulaşmaktadır.',
      'Her sette tükenişe gitmek kortizol ve kas hasarı belirteçlerini aşırı yükselterek sonraki hareketlerdeki ağırlık kapasitesini %15-20 düşürür.',
      'Bileşik serbest ağırlıklarda (Squat, RDL, Press) RIR 1-2 en güvenli ve sürdürülebilir gelişimi sağlarken, izole makinelerde son set RIR 0 uygulanabilir.'
    ],
    practicalApplication:
      'Ana ağır hareketlerde son tekrarı forma sadık kalarak 1 tekrar daha yapabilecek güçte (RIR 1) bitirin; sakatlanma riskini sıfırlayın.'
  },
  {
    id: 'sci-04',
    title: 'Hipertrofide Günlük Protein Miktarı ve Öğün Dağılımı',
    originalTitle: 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation',
    authors: 'Robert W. Morton, Kevin T. Murphy, Stuart M. Phillips',
    year: 2018,
    journal: 'British Journal of Sports Medicine',
    pmidOrDoi: 'PMID: 28698222',
    category: 'nutrition',
    categoryLabel: 'Sporcu Beslenmesi',
    evidenceLevel: 'Meta-Analiz',
    summary:
      'Direnç egzersizi yapan sporcularda kas kütlesi artışı için optimal protein alımı kilogram başına günlük 1.62 g ile 2.2 g arasındadır.',
    keyFindings: [
      'Günlük 1.62 g/kg üzerindeki alımlarda hipertrofi eğrisi platoya ulaşmakta, 2.2 g/kg ise definasyon döneminde kas korumak için üst sınır olmaktadır.',
      'Öğün başına ~0.40 g/kg kaliteli protein (en az 2.5-3g lösine denk) tüketmek kas protein sentezini (MPS) maksimum seviyede tetikler.',
      'Proteini gün içine 3 ila 5 eşit öğün şeklinde bölmek, tüm proteini 1-2 öğünde tüketmeye kıyasla 24 saatlik net protein dengesini yükseltir.'
    ],
    practicalApplication:
      '80 kg bir sporcu için günde 140-170 gram protein, öğün başına ~35-40 gram olacak şekilde 4 öğüne bölünmelidir.'
  },
  {
    id: 'sci-05',
    title: 'Dinlenme Süreleri: Kısa vs. Uzun Set Araları',
    originalTitle: 'Longer inter-set rest periods enhance muscle strength and hypertrophy in resistance-trained men',
    authors: 'Brad J. Schoenfeld, Nick Pope et al.',
    year: 2016,
    journal: 'Journal of Strength and Conditioning Research',
    pmidOrDoi: 'PMID: 26605807',
    category: 'biomechanics',
    categoryLabel: 'Biyomekanik',
    evidenceLevel: 'Randomize Kontrollü (RCT)',
    summary:
      'Bileşik hareketlerde 2 ila 3 dakika dinlenmek, 1 dakikalık kısa dinlenmeye kıyasla hem kas hacmi hem de 1RM kuvvet kazanımında belirgin üstünlük sağlamaktadır.',
    keyFindings: [
      'Uzun dinlenen grupta sonraki setlerde taşınan ağırlık ve toplam seans hacmi (kg × tekrar) %28 daha yüksek gerçekleşmiştir.',
      'Kas içi ATP ve fosfokreatin depolarının %95 yenilenmesi ortalama 120-150 saniye sürmektedir.',
      'Sadece küçük izole hareketlerde (Lateral Raise, Calf) kardiyovasküler talep az olduğu için 60-90 saniye dinlenme yeterli olmaktadır.'
    ],
    practicalApplication:
      'Squat, Dumbbell Press ve RDL gibi ağır hareketlerde saatinizi 2.5 - 3 dakikaya ayarlayın. Yeterince dinlenmeden girilen set, kas yerine kardiyo yorgunluğu yaratır.'
  },
  {
    id: 'sci-06',
    title: 'Kreatin Monohidrat: Güç, Hücresel Su ve Kas Kütlesi',
    originalTitle: 'International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation',
    authors: 'Richard B. Kreider, Douglas S. Kalman et al.',
    year: 2017,
    journal: 'JISSN (Journal of the International Society of Sports Nutrition)',
    pmidOrDoi: 'PMID: 28615996',
    category: 'nutrition',
    categoryLabel: 'Sporcu Beslenmesi',
    evidenceLevel: 'Sistematik Derleme',
    summary:
      'Kreatin monohidrat, literatürde etkinliği ve güvenliği en çok kanıtlanmış ergojenik destektir; kas içi fosfokreatin ve intrasellüler su oranını artırır.',
    keyFindings: [
      'Günlük 3-5 gram düzenli kreatin alımı, kas içi kreatin depolarını 3-4 haftada maksimum doygunluğa ulaştırır; yükleme evresi zorunlu değildir.',
      'Hücre içine su çekerek ozmotik basıncı artırır, bu da protein sentezini anabolik yönde uyarır.',
      'Maksimum güçte ortalama %5-15, seans başına tekrar kapasitesinde 1-2 tekrar artış sağlar.'
    ],
    practicalApplication:
      'Günde 5 gram standart Kreatin Monohidratı her gün aynı saatte, tercihen karbonhidrat içeren bir öğün veya antrenman sonrasında tüketin.'
  },
  {
    id: 'sci-07',
    title: 'Progresif Yükleme (Progressive Overload) Prensipleri',
    originalTitle: 'Progression models in resistance training for healthy adults',
    authors: 'American College of Sports Medicine (ACSM)',
    year: 2009,
    journal: 'Medicine & Science in Sports & Exercise',
    pmidOrDoi: 'PMID: 19204579',
    category: 'hypertrophy',
    categoryLabel: 'Antrenman Bilimi',
    evidenceLevel: 'Kılavuz & Meta-Analiz',
    summary:
      'Kas adaptasyonu ancak liflerin zaman içinde daha önce karşılaşmadığı bir uyarana maruz bırakılmasıyla gerçekleşir; en etkili yol yük veya tekrar artışıdır.',
    keyFindings: [
      'Double Progression Modeli: Önce hedeflenen tekrar aralığının tavanına ulaşın (örn. 8-12 aralığında 12 tekrar), ardından ağırlığı %2.5-5 artırarak 8 tekrara dönün.',
      'Form bozulmasıyla kazanılan ekstra tekrar sahte ilerlemedir; biyomekanik kaldıraç değiştiği için hedeflenen kasa binen yük azalabilir.',
      'Her antrenmanda ağırlık artmasa dahi, aynı kiloyla 1 tekrar fazla yapmak veya dinlenmeyi kontrol altında tutmak da ilerlemedir.'
    ],
    practicalApplication:
      'Iron Journal günlüğünüzde önceki seansın kilosunu ve tekrarını kontrol edin; hedefin daima 1 tekrar veya +1 kg eklemek olsun.'
  },
  {
    id: 'sci-08',
    title: 'Merkezi Sinir Sistemi (CNS) Yorgunluğu ve Deload Stratejisi',
    originalTitle: 'Fatigue and recovery in resistance training: a review of mechanisms',
    authors: 'Eric R. Helms, Laurent Bannock et al.',
    year: 2020,
    journal: 'Sports Medicine Open',
    pmidOrDoi: 'PMID: 32808167',
    category: 'recovery',
    categoryLabel: 'Toparlanma & MSS',
    evidenceLevel: 'Sistematik Derleme',
    summary:
      'Ağır yüklerle tükenişe yakın yapılan çalışmalar sinir iletim plaklarını ve eklem bağ dokularını yıpratır; periyodik hafifletme (Deload) şarttır.',
    keyFindings: [
      'Her 6 ila 8 haftalık yoğun blok sonrasında 1 hafta boyunca set sayısını %50 azaltmak kas kaybı yaratmaz, aksine süperkompensasyonu tetikler.',
      'Eklem sızıları, uyku kalitesinde düşüş ve antrenmana isteksizlik sinir sistemi aşırı yüklenmesinin (overreaching) ilk işaretleridir.',
      'Deload haftasından sonra vücut tekrar yüksek uyarana duyarlı hale gelir (resensitization).'
    ],
    practicalApplication:
      'Kaldırdığınız ağırlıklar 2 hafta üst üste geriliyorsa ve eklem ağrısı hissediyorsanız hemen 1 hafta hacmi yarıya indiren deload uygulayın.'
  }
];

export function getSportsScienceArticleForSlot(slotMinutes: number = 10): {
  article: SportsScienceArticle;
  nextUpdateSeconds: number;
  slotIndex: number;
} {
  const now = Date.now();
  const slotMs = slotMinutes * 60 * 1000;
  const currentSlot = Math.floor(now / slotMs);
  const articleIndex = currentSlot % SPORTS_SCIENCE_ARTICLES.length;
  const article = SPORTS_SCIENCE_ARTICLES[articleIndex];

  const elapsedInSlotMs = now % slotMs;
  const remainingMs = slotMs - elapsedInSlotMs;
  const nextUpdateSeconds = Math.max(1, Math.floor(remainingMs / 1000));

  return {
    article,
    nextUpdateSeconds,
    slotIndex: articleIndex
  };
}
