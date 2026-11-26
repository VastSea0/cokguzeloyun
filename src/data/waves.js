/**
 * 10 el yapımı savunma dalgası + Sonsuz mod üreticisi.
 */
export const WAVES = [
  {
    number: 1,
    title: 'Bahçe Keşifçileri',
    description: 'Öncü kızıl karıncalar taş patikayı yokluyor. İlk kedilerini virajlara yerleştir.',
    clearBonus: 30,
    groups: [
      { type: 'ant', count: 10, interval: 0.78, delay: 0.2, hpScale: 1.0 },
    ],
  },
  {
    number: 2,
    title: 'Karınca Kervanı ve Koşucular',
    description: 'Sürünün arkasından hızlı hamam böcekleri sızmaya çalışacak.',
    clearBonus: 35,
    groups: [
      { type: 'ant', count: 12, interval: 0.62, delay: 0.2, hpScale: 1.1 },
      { type: 'roach', count: 5, interval: 0.95, delay: 2.2, hpScale: 1.0 },
    ],
  },
  {
    number: 3,
    title: 'Hızlı Sızma',
    description: 'Çevik hamam böcekleri hızla verandaya koşuyor. Usta Siyam ile onları yavaşlat!',
    clearBonus: 40,
    groups: [
      { type: 'roach', count: 10, interval: 0.72, delay: 0.2, hpScale: 1.12 },
      { type: 'ant', count: 14, interval: 0.45, delay: 1.4, hpScale: 1.2 },
    ],
  },
  {
    number: 4,
    title: 'Çekirge Sıçraması',
    description: 'Bahçe çekirgeleri ve kalabalık karınca kolları aynı anda ilerliyor.',
    clearBonus: 45,
    groups: [
      { type: 'locust', count: 8, interval: 0.85, delay: 0.2, hpScale: 1.1 },
      { type: 'ant', count: 18, interval: 0.36, delay: 1.2, hpScale: 1.28 },
      { type: 'roach', count: 6, interval: 0.68, delay: 1.0, hpScale: 1.2 },
    ],
  },
  {
    number: 5,
    title: 'Zırhlı Öncü Kıtası',
    description: 'Kalın kabuklu böcekler sahada! Sarman veya Asil Van Kedisi zırhlarını aşabilir.',
    clearBonus: 60,
    groups: [
      { type: 'beetle', count: 5, interval: 1.45, delay: 0.2, hpScale: 1.12 },
      { type: 'roach', count: 10, interval: 0.6, delay: 1.5, hpScale: 1.3 },
      { type: 'beetle', count: 3, interval: 1.3, delay: 1.2, hpScale: 1.2 },
    ],
  },
  {
    number: 6,
    title: 'Sıkışık Sürü Baskını',
    description: 'Yoğun karınca ve çekirge kümeleri alan hasarına karşı savunmasızdır.',
    clearBonus: 65,
    groups: [
      { type: 'ant', count: 28, interval: 0.26, delay: 0.2, hpScale: 1.5 },
      { type: 'locust', count: 12, interval: 0.65, delay: 1.0, hpScale: 1.38 },
      { type: 'roach', count: 10, interval: 0.52, delay: 1.0, hpScale: 1.45 },
    ],
  },
  {
    number: 7,
    title: 'Demir Kabuk Yürüyüşü',
    description: 'Ağır zırhlı böceklerin arkasından hızlı hamam böcekleri fırlıyor.',
    clearBonus: 75,
    groups: [
      { type: 'beetle', count: 8, interval: 1.15, delay: 0.2, hpScale: 1.38 },
      { type: 'roach', count: 14, interval: 0.46, delay: 0.8, hpScale: 1.6 },
      { type: 'locust', count: 10, interval: 0.62, delay: 1.0, hpScale: 1.55 },
    ],
  },
  {
    number: 8,
    title: 'İlk Kiler Kabusu',
    description: 'Dev Geyik Böceği bahçe kapısını zorluyor! Kedilerini geliştirmeyi unutma.',
    clearBonus: 90,
    groups: [
      { type: 'ant', count: 20, interval: 0.3, delay: 0.2, hpScale: 1.75 },
      { type: 'stagBoss', count: 1, interval: 2.0, delay: 1.6, hpScale: 1.0 },
      { type: 'beetle', count: 6, interval: 1.05, delay: 1.5, hpScale: 1.55 },
    ],
  },
  {
    number: 9,
    title: 'Alacakaranlık Fırtınası',
    description: 'Dört bir koldan hızlandırılmış ve zırhlı haşere akını geliyor.',
    clearBonus: 105,
    groups: [
      { type: 'roach', count: 18, interval: 0.38, delay: 0.2, hpScale: 1.9 },
      { type: 'beetle', count: 10, interval: 0.95, delay: 0.9, hpScale: 1.75 },
      { type: 'locust', count: 16, interval: 0.45, delay: 0.9, hpScale: 1.85 },
    ],
  },
  {
    number: 10,
    title: 'Büyük Kiler Kuşatması',
    description: 'Son dalga! İki Dev Geyik Böceği ve tüm haşere ordusu verandaya yükleniyor.',
    clearBonus: 150,
    groups: [
      { type: 'beetle', count: 8, interval: 0.9, delay: 0.2, hpScale: 1.95 },
      { type: 'stagBoss', count: 1, interval: 2.4, delay: 1.2, hpScale: 1.35 },
      { type: 'roach', count: 20, interval: 0.34, delay: 1.2, hpScale: 2.1 },
      { type: 'ant', count: 30, interval: 0.22, delay: 0.8, hpScale: 2.2 },
      { type: 'stagBoss', count: 1, interval: 2.5, delay: 1.6, hpScale: 1.55 },
    ],
  },
];

/**
 * 10. dalgadan sonra Sonsuz Mod seçildiğinde artan zorlukta dalga üretir.
 */
export function createEndlessWave(waveNumber) {
  const tier = waveNumber - 10;
  const hpScale = +(1.65 + tier * 0.34).toFixed(2);
  const bossCount = waveNumber % 2 === 0 ? 1 + Math.floor(tier / 3) : 0;

  const groups = [
    { type: 'roach', count: 16 + tier * 3, interval: Math.max(0.24, 0.42 - tier * 0.015), delay: 0.2, hpScale },
    { type: 'beetle', count: 8 + tier * 2, interval: Math.max(0.55, 0.95 - tier * 0.03), delay: 0.9, hpScale },
    { type: 'locust', count: 14 + tier * 2, interval: 0.42, delay: 0.8, hpScale },
  ];

  if (bossCount > 0) {
    groups.push({
      type: 'stagBoss',
      count: bossCount,
      interval: 2.6,
      delay: 1.4,
      hpScale: +(1.5 + tier * 0.38).toFixed(2),
    });
  } else {
    groups.push({
      type: 'ant',
      count: 28 + tier * 4,
      interval: 0.2,
      delay: 0.8,
      hpScale: +(hpScale * 1.15).toFixed(2),
    });
  }

  return {
    number: waveNumber,
    title: `Sonsuz Nöbet #${tier}`,
    description: 'Bahçe savunması sınırlarını zorluyor. Haşereler her dalgada daha dirençli!',
    clearBonus: 110 + tier * 15,
    groups,
  };
}
