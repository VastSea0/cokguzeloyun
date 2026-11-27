/**
 * Zorluk seviyeleri ve 15 taktiksel dalga + Sonsuz mod üreticisi.
 */
export const DIFFICULTIES = {
  normal: {
    id: 'normal',
    label: 'Normal',
    hpMult: 1.0,
    speedMult: 1.0,
    startFood: 165,
    startLives: 20,
  },
  hard: {
    id: 'hard',
    label: 'Çetin',
    hpMult: 1.28,
    speedMult: 1.08,
    startFood: 150,
    startLives: 15,
  },
  nightmare: {
    id: 'nightmare',
    label: 'Kabus',
    hpMult: 1.6,
    speedMult: 1.15,
    startFood: 140,
    startLives: 10,
  },
};

export const DIFFICULTY_ORDER = ['normal', 'hard', 'nightmare'];

export const WAVES = [
  {
    number: 1,
    title: 'Bahçe Keşifçileri',
    description: 'Öncü kızıl karıncalar taş patikayı yokluyor. Viraj içlerine ilk kedilerini yerleştir.',
    clearBonus: 30,
    groups: [{ type: 'ant', count: 12, interval: 0.72, delay: 0.2, hpScale: 1.0 }],
  },
  {
    number: 2,
    title: 'Hızlı Sızma',
    description: 'Karıncaların arkasından hızlı hamam böcekleri koşuyor. Yavaşlatma çok işine yarar!',
    clearBonus: 35,
    groups: [
      { type: 'ant', count: 12, interval: 0.58, delay: 0.2, hpScale: 1.1 },
      { type: 'roach', count: 7, interval: 0.85, delay: 1.4, hpScale: 1.0 },
    ],
  },
  {
    number: 3,
    title: 'Çekirge Sıçraması',
    description: 'Bahçe çekirgeleri ileri sıçrayarak mesafe kapatır. Siyam ile yavaşlatırsan sıçrayamazlar.',
    clearBonus: 40,
    groups: [
      { type: 'locust', count: 8, interval: 0.85, delay: 0.2, hpScale: 1.05 },
      { type: 'roach', count: 8, interval: 0.68, delay: 1.2, hpScale: 1.1 },
    ],
  },
  {
    number: 4,
    title: 'Vızıldayan Hava Akını',
    description: 'DİKKAT: Uçan Yaban Arıları geliyor! Siyam, Smokin, Ankara, Van veya Boz Duman hava hedeflerini vurabilir.',
    clearBonus: 48,
    groups: [
      { type: 'wasp', count: 9, interval: 0.82, delay: 0.2, hpScale: 1.0 },
      { type: 'ant', count: 16, interval: 0.38, delay: 1.2, hpScale: 1.22 },
    ],
  },
  {
    number: 5,
    title: 'Zırhlı Kabuk Kıtası',
    description: 'Kalın kabuklu böcekler sahada! Gürbüz Sarman zırhlarını kırar, Asil Van Kedisi zırhı yok sayar.',
    clearBonus: 55,
    groups: [
      { type: 'beetle', count: 6, interval: 1.35, delay: 0.2, hpScale: 1.08 },
      { type: 'roach', count: 10, interval: 0.55, delay: 1.2, hpScale: 1.25 },
      { type: 'wasp', count: 6, interval: 0.78, delay: 1.0, hpScale: 1.15 },
    ],
  },
  {
    number: 6,
    title: 'Tespih Kalkanı ve Sürü',
    description: 'Tespih böcekleri yarı canda top olup zırhlanır; zırh delici veya kanama hasarı kullan.',
    clearBonus: 62,
    groups: [
      { type: 'pillbug', count: 8, interval: 1.05, delay: 0.2, hpScale: 1.12 },
      { type: 'ant', count: 24, interval: 0.28, delay: 1.0, hpScale: 1.4 },
      { type: 'locust', count: 8, interval: 0.68, delay: 0.8, hpScale: 1.3 },
    ],
  },
  {
    number: 7,
    title: 'Sinsi Gölge Örümcekleri',
    description: 'DİKKAT: Kamuflajlı örümcekler uzaktan görünmez! Ankara Kedisi aurası veya Calico tuzağı onları açığa çıkarır.',
    clearBonus: 70,
    groups: [
      { type: 'spider', count: 9, interval: 0.92, delay: 0.2, hpScale: 1.15 },
      { type: 'wasp', count: 12, interval: 0.62, delay: 1.0, hpScale: 1.32 },
      { type: 'beetle', count: 5, interval: 1.2, delay: 0.8, hpScale: 1.3 },
    ],
  },
  {
    number: 8,
    title: 'İlk Kiler Kabusu',
    description: 'BOSS DALGASI: Dev Geyik Böceği kükreyerek sürüyü hızlandırıyor! Kedilerini geliştirmeyi unutma.',
    clearBonus: 90,
    groups: [
      { type: 'ant', count: 22, interval: 0.26, delay: 0.2, hpScale: 1.55 },
      { type: 'stagBoss', count: 1, interval: 2.2, delay: 1.4, hpScale: 1.0 },
      { type: 'pillbug', count: 6, interval: 0.95, delay: 1.2, hpScale: 1.4 },
    ],
  },
  {
    number: 9,
    title: 'Kuluçka İstila Kolları',
    description: 'Kuluçka böcekleri öldüğünde 3 hızlı kurtçuk çıkarır! Sarman, Tekir veya Boz Duman ile temizle.',
    clearBonus: 85,
    groups: [
      { type: 'broodmother', count: 7, interval: 1.25, delay: 0.2, hpScale: 1.25 },
      { type: 'spider', count: 10, interval: 0.72, delay: 1.0, hpScale: 1.45 },
      { type: 'roach', count: 14, interval: 0.44, delay: 0.8, hpScale: 1.6 },
    ],
  },
  {
    number: 10,
    title: 'Kraliçe Eşek Arısı Baskını',
    description: 'UÇAN BOSS: Kraliçe Eşek Arısı ve hava filosu! Hava vuran kedilerini Sv. 3-4 seviyesine yükselt.',
    clearBonus: 110,
    groups: [
      { type: 'wasp', count: 16, interval: 0.48, delay: 0.2, hpScale: 1.6 },
      { type: 'hornetBoss', count: 1, interval: 2.5, delay: 1.4, hpScale: 1.05 },
      { type: 'locust', count: 12, interval: 0.52, delay: 1.0, hpScale: 1.65 },
    ],
  },
  {
    number: 11,
    title: 'Zırh ve Gölge İttifakı',
    description: 'Ağır kabuklular önde tanklarken arkadan sinsi örümcekler ve arılar sızıyor.',
    clearBonus: 105,
    groups: [
      { type: 'beetle', count: 10, interval: 0.9, delay: 0.2, hpScale: 1.7 },
      { type: 'spider', count: 14, interval: 0.58, delay: 0.8, hpScale: 1.75 },
      { type: 'wasp', count: 14, interval: 0.46, delay: 0.8, hpScale: 1.75 },
    ],
  },
  {
    number: 12,
    title: 'Çifte Kuluçka ve Kabus',
    description: 'Kuluçka sürüleri ve güçlendirilmiş Dev Geyik Böceği birlikte yürüyor!',
    clearBonus: 125,
    groups: [
      { type: 'broodmother', count: 9, interval: 1.0, delay: 0.2, hpScale: 1.7 },
      { type: 'stagBoss', count: 1, interval: 2.4, delay: 1.2, hpScale: 1.35 },
      { type: 'pillbug', count: 10, interval: 0.75, delay: 1.0, hpScale: 1.8 },
    ],
  },
  {
    number: 13,
    title: 'Fırtına Öncesi Akın',
    description: 'Çok hızlı hamam böcekleri, sıçrayan çekirgeler ve sinsi örümcekler tam hızda!',
    clearBonus: 130,
    groups: [
      { type: 'roach', count: 24, interval: 0.28, delay: 0.2, hpScale: 2.05 },
      { type: 'locust', count: 18, interval: 0.4, delay: 0.8, hpScale: 2.0 },
      { type: 'spider', count: 16, interval: 0.45, delay: 0.8, hpScale: 1.95 },
    ],
  },
  {
    number: 14,
    title: 'Gökyüzü ve Yer Kuşatması',
    description: 'Kraliçe Eşek Arısı, kuluçka böcekleri ve ağır zırhlılar aynı anda saldırıyor!',
    clearBonus: 145,
    groups: [
      { type: 'beetle', count: 12, interval: 0.78, delay: 0.2, hpScale: 2.1 },
      { type: 'hornetBoss', count: 1, interval: 2.2, delay: 1.0, hpScale: 1.45 },
      { type: 'wasp', count: 20, interval: 0.36, delay: 0.8, hpScale: 2.05 },
      { type: 'broodmother', count: 10, interval: 0.85, delay: 0.8, hpScale: 2.0 },
    ],
  },
  {
    number: 15,
    title: 'Büyük Kiler Meydan Muharebesi',
    description: 'FİNAL DALGASI: İki Dev Geyik Böceği, Kraliçe Eşek Arısı ve tüm haşere ordusu verandaya yükleniyor!',
    clearBonus: 200,
    groups: [
      { type: 'pillbug', count: 12, interval: 0.65, delay: 0.2, hpScale: 2.25 },
      { type: 'stagBoss', count: 1, interval: 2.5, delay: 1.0, hpScale: 1.65 },
      { type: 'spider', count: 16, interval: 0.4, delay: 0.8, hpScale: 2.2 },
      { type: 'hornetBoss', count: 1, interval: 2.4, delay: 1.2, hpScale: 1.65 },
      { type: 'broodmother', count: 10, interval: 0.75, delay: 0.8, hpScale: 2.25 },
      { type: 'stagBoss', count: 1, interval: 2.5, delay: 1.5, hpScale: 1.85 },
    ],
  },
];

export function createEndlessWave(waveNumber) {
  const tier = waveNumber - WAVES.length;
  const hpScale = +(2.2 + tier * 0.42).toFixed(2);

  const groups = [
    { type: 'spider', count: 14 + tier * 2, interval: Math.max(0.24, 0.44 - tier * 0.015), delay: 0.2, hpScale },
    { type: 'wasp', count: 16 + tier * 3, interval: Math.max(0.22, 0.4 - tier * 0.015), delay: 0.7, hpScale },
    { type: 'broodmother', count: 8 + tier * 2, interval: Math.max(0.45, 0.8 - tier * 0.02), delay: 0.8, hpScale },
    { type: 'pillbug', count: 10 + tier * 2, interval: 0.55, delay: 0.8, hpScale },
  ];

  if (waveNumber % 2 === 0) {
    groups.push({
      type: 'hornetBoss',
      count: 1 + Math.floor(tier / 3),
      interval: 2.2,
      delay: 1.2,
      hpScale: +(1.7 + tier * 0.35).toFixed(2),
    });
  }
  groups.push({
    type: 'stagBoss',
    count: 1 + Math.floor(tier / 2),
    interval: 2.5,
    delay: 1.4,
    hpScale: +(1.85 + tier * 0.4).toFixed(2),
  });

  return {
    number: waveNumber,
    title: `Sonsuz Nöbet #${tier}`,
    description: 'Sonsuz kuşatma! Haşereler her dalgada daha kalabalık ve ölümcül.',
    clearBonus: 140 + tier * 18,
    groups,
  };
}
