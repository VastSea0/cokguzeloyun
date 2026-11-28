/**
 * 10 Bölüm ve 4 Zorluk Derecesi için dinamik ve zorlayıcı dalga üreteci (16–25 Dalga + Sonsuz Mod).
 * İlk dalgalardan itibaren karma paketler, hızlı sızmalar ve erken taktik testleri sunar!
 */
export const DIFFICULTIES = {
  normal: {
    id: 'normal',
    label: 'Normal',
    stars: 1,
    hpMult: 1.0,
    speedMult: 1.0,
    startFood: 130,
    startLives: 18,
  },
  hard: {
    id: 'hard',
    label: 'Çetin',
    stars: 2,
    hpMult: 1.22,
    speedMult: 1.07,
    startFood: 125,
    startLives: 12,
  },
  nightmare: {
    id: 'nightmare',
    label: 'Kabus',
    stars: 3,
    hpMult: 1.48,
    speedMult: 1.13,
    startFood: 125,
    startLives: 8,
  },
  ironpaw: {
    id: 'ironpaw',
    label: 'Demir Pati (1 Can)',
    stars: 3,
    hpMult: 1.24,
    speedMult: 1.08,
    startFood: 130,
    startLives: 1,
  },
};

export const DIFFICULTY_ORDER = ['normal', 'hard', 'nightmare', 'ironpaw'];

const FRONT_GARDEN_WAVES = [
  {
    title: 'Çitin Altında',
    description: 'Karıncalar geliyor!',
    clearBonus: 27,
    groups: [
      { type: 'ant', count: 8, interval: 1.12, delay: 0.25, hpScale: 1 },
    ],
  },
  {
    title: 'Hızlı Misafirler',
    description: 'Siyam’ın yumağı hızlı böcekleri yavaşlatır.',
    clearBonus: 26,
    groups: [
      { type: 'roach', count: 5, interval: 1.35, delay: 0.3, hpScale: 1 },
      { type: 'ant', count: 6, interval: 0.96, delay: 2.8, hpScale: 1 },
    ],
  },
  {
    title: 'Mama İçin Hücum',
    description: 'Pençe ve yumak aynı virajı tutsun.',
    clearBonus: 30,
    groups: [
      { type: 'ant', count: 11, interval: 0.68, delay: 0.25, hpScale: 1 },
      { type: 'roach', count: 7, interval: 1.08, delay: 0.45, hpScale: 1.05 },
    ],
  },
  {
    title: 'Çitin Üstünden',
    description: 'Arılar yolu kısaltıyor. Siyam veya Smokin’le havayı tut.',
    clearBonus: 24,
    groups: [
      { type: 'ant', count: 9, interval: 0.62, delay: 0.25, hpScale: 1.12 },
      { type: 'wasp', count: 5, interval: 1.00, delay: 0.65, hpScale: 1.04 },
      { type: 'wasp', count: 3, interval: 0.82, delay: 1.35, hpScale: 1.08 },
    ],
  },
  {
    title: 'Kabukların Arkasında',
    description: 'Yeşil şifacılar zırhlıları ayakta tutuyor. Smokin’in dikeni şifayı keser.',
    clearBonus: 27,
    groups: [
      { type: 'pillbug', count: 5, interval: 1.10, delay: 0.25, hpScale: 1.12 },
      { type: 'healer', count: 3, interval: 1.25, delay: 0.25, hpScale: 1.12 },
      { type: 'beetle', count: 4, interval: 1.18, delay: 0.78, hpScale: 1.18 },
    ],
  },
  {
    title: 'Yapış Yapış',
    description: 'Reçine kedileri yavaşlatır. Ankara’nın aurası yakındaki dostları temizler.',
    clearBonus: 29,
    groups: [
      { type: 'spitter', count: 5, interval: 0.95, delay: 0.2, hpScale: 1.18 },
      { type: 'roach', count: 11, interval: 0.51, delay: 0.5, hpScale: 1.2 },
      { type: 'wasp', count: 7, interval: 0.67, delay: 0.7, hpScale: 1.22 },
    ],
  },
  {
    title: 'Çimlerin Altındaki Gölge',
    description: 'Örümcekleri Ankara’nın aurası veya Calico’nun nanesi açığa çıkarır.',
    clearBonus: 33,
    groups: [
      { type: 'spider', count: 9, interval: 0.77, delay: 0.2, hpScale: 1.26 },
      { type: 'spitter', count: 5, interval: 0.92, delay: 0.55, hpScale: 1.26 },
      { type: 'locust', count: 9, interval: 0.57, delay: 0.72, hpScale: 1.31 },
    ],
  },
];

const BASE_WAVE_BLUEPRINTS = [
  {
    number: 1,
    title: 'Ani Keşif Baskını',
    description: 'Sıkı ateş karıncası kolunun hemen arkasından çevik hamam böcekleri fırlıyor! İki kediyle virajı tut.',
    clearBonus: 22,
    groups: [
      { type: 'ant', count: 14, interval: 0.48, delay: 0.15, hpScale: 1.0 },
      { type: 'roach', count: 4, interval: 0.82, delay: 1.1, hpScale: 1.0 },
    ],
  },
  {
    number: 2,
    title: 'Çift Koldan Sızma',
    description: 'Hızlı hamam böcekleri ve sıçrayan çekirgeler virajları zorluyor. Yavaşlatıcı kedi kur!',
    clearBonus: 24,
    groups: [
      { type: 'roach', count: 9, interval: 0.58, delay: 0.15, hpScale: 1.05 },
      { type: 'locust', count: 5, interval: 0.78, delay: 0.85, hpScale: 1.05 },
      { type: 'ant', count: 13, interval: 0.36, delay: 0.65, hpScale: 1.08 },
    ],
  },
  {
    number: 3,
    title: 'Erken Zırh Yoklaması',
    description: 'DİKKAT: İlk Gergedan Zırhlıları öncü olarak yürüyor; arkalarında çekirge sürüsü var!',
    clearBonus: 26,
    groups: [
      { type: 'beetle', count: 3, interval: 1.4, delay: 0.15, hpScale: 1.05 },
      { type: 'locust', count: 8, interval: 0.64, delay: 0.85, hpScale: 1.1 },
      { type: 'roach', count: 9, interval: 0.52, delay: 0.75, hpScale: 1.12 },
    ],
  },
  {
    number: 4,
    title: 'Vızıldayan Gökyüzü',
    description: 'UÇAN AKIN: Sarıca Yaban Arıları yerdeki engelleri aşarak geliyor! Hava vuran kedi şart.',
    clearBonus: 24,
    groups: [
      { type: 'wasp', count: 12, interval: 0.6, delay: 0.15, hpScale: 1.08 },
      { type: 'ant', count: 22, interval: 0.28, delay: 0.8, hpScale: 1.25 },
      { type: 'wasp', count: 6, interval: 0.52, delay: 0.6, hpScale: 1.15 },
    ],
  },
  {
    number: 5,
    title: 'Kalkan ve Zümrüt Şifa',
    description: 'Zümrüt Şifacı Böcekler önlerindeki tespih ve gergedan böceklerini iyileştiriyor! Hırçın Smokin şifayı keser.',
    clearBonus: 26,
    groups: [
      { type: 'pillbug', count: 7, interval: 0.9, delay: 0.15, hpScale: 1.18 },
      { type: 'healer', count: 4, interval: 1.3, delay: 0.5, hpScale: 1.15 },
      { type: 'beetle', count: 5, interval: 1.1, delay: 0.7, hpScale: 1.2 },
    ],
  },
  {
    number: 6,
    title: 'Yapışkan Reçine Pususu',
    description: 'Reçine Tüküren Böcekler yakındaki kedilerin hızını %40 düşürür! Ankara Kedisi ağları temizler.',
    clearBonus: 28,
    groups: [
      { type: 'spitter', count: 7, interval: 0.88, delay: 0.15, hpScale: 1.22 },
      { type: 'roach', count: 16, interval: 0.38, delay: 0.7, hpScale: 1.32 },
      { type: 'wasp', count: 10, interval: 0.54, delay: 0.7, hpScale: 1.28 },
    ],
  },
  {
    number: 7,
    title: 'Gölge Örümceği Sızması',
    description: 'Kamuflajlı Karadul Örümcekleri uzaktan görünmez! Ankara aurası veya Calico nane bulutu kur.',
    clearBonus: 30,
    groups: [
      { type: 'spider', count: 11, interval: 0.68, delay: 0.15, hpScale: 1.28 },
      { type: 'spitter', count: 6, interval: 0.85, delay: 0.8, hpScale: 1.3 },
      { type: 'locust', count: 12, interval: 0.5, delay: 0.6, hpScale: 1.35 },
    ],
  },
  {
    number: 8,
    title: 'İmparatorun Öncüsü',
    description: 'BOSS DALGASI: İmparator Geyik Böceği şifacı muhafızlarıyla yürüyor!',
    clearBonus: 42,
    groups: [
      { type: 'beetle', count: 6, interval: 0.95, delay: 0.15, hpScale: 1.35 },
      { type: 'stagBoss', count: 1, interval: 2.0, delay: 1.0, hpScale: 1.05 },
      { type: 'healer', count: 5, interval: 1.1, delay: 0.6, hpScale: 1.35 },
      { type: 'ant', count: 26, interval: 0.22, delay: 0.8, hpScale: 1.45 },
    ],
  },
  {
    number: 9,
    title: 'Kuluçka Patlaması',
    description: 'Kuluçka Anaları öldükleri yerde 4 hızlı kurtçuk bırakır! Alan hasarını hazır tut.',
    clearBonus: 34,
    groups: [
      { type: 'broodmother', count: 8, interval: 1.05, delay: 0.15, hpScale: 1.38 },
      { type: 'spider', count: 12, interval: 0.58, delay: 0.8, hpScale: 1.45 },
      { type: 'spitter', count: 7, interval: 0.75, delay: 0.7, hpScale: 1.42 },
    ],
  },
  {
    number: 10,
    title: 'Kızıl Kraliçe Hava Filosu',
    description: 'UÇAN BOSS: Kızıl Kraliçe Eşek Arısı ve arı sürüsü gökyüzünü kapatıyor!',
    clearBonus: 46,
    groups: [
      { type: 'wasp', count: 18, interval: 0.42, delay: 0.15, hpScale: 1.55 },
      { type: 'hornetBoss', count: 1, interval: 2.2, delay: 1.0, hpScale: 1.12 },
      { type: 'roach', count: 18, interval: 0.34, delay: 0.8, hpScale: 1.6 },
    ],
  },
  {
    number: 11,
    title: 'Zırh ve Reçine Duvarı',
    description: 'Kalkanlı tespih böcekleri, şifacılar ve reçine tükürenler tam koordinasyonla ilerliyor.',
    clearBonus: 38,
    groups: [
      { type: 'pillbug', count: 12, interval: 0.68, delay: 0.15, hpScale: 1.65 },
      { type: 'healer', count: 6, interval: 0.95, delay: 0.5, hpScale: 1.65 },
      { type: 'spitter', count: 9, interval: 0.68, delay: 0.6, hpScale: 1.65 },
      { type: 'beetle', count: 8, interval: 0.85, delay: 0.7, hpScale: 1.68 },
    ],
  },
  {
    number: 12,
    title: 'Gece Avcıları Akını',
    description: 'Çok hızlı gölge örümcekleri, çekirgeler ve uçan arılar aynı anda yükleniyor!',
    clearBonus: 40,
    groups: [
      { type: 'spider', count: 18, interval: 0.42, delay: 0.15, hpScale: 1.78 },
      { type: 'wasp', count: 18, interval: 0.38, delay: 0.6, hpScale: 1.78 },
      { type: 'locust', count: 16, interval: 0.42, delay: 0.6, hpScale: 1.8 },
    ],
  },
  {
    number: 13,
    title: 'Kuluçka ve Şifa Kervanı',
    description: 'Şifacıların koruduğu Kuluçka Anaları ve İmparator Böcek savunma hattını test ediyor!',
    clearBonus: 48,
    groups: [
      { type: 'broodmother', count: 10, interval: 0.88, delay: 0.15, hpScale: 1.88 },
      { type: 'healer', count: 7, interval: 0.9, delay: 0.5, hpScale: 1.88 },
      { type: 'stagBoss', count: 1, interval: 2.2, delay: 1.0, hpScale: 1.45 },
    ],
  },
  {
    number: 14,
    title: 'Kıyamet Sürüsü',
    description: 'Nefes aldırmayan hızda hamam böceği, örümcek ve sabotajcı akını!',
    clearBonus: 46,
    groups: [
      { type: 'roach', count: 28, interval: 0.24, delay: 0.15, hpScale: 2.05 },
      { type: 'spitter', count: 12, interval: 0.52, delay: 0.5, hpScale: 2.0 },
      { type: 'spider', count: 18, interval: 0.36, delay: 0.6, hpScale: 2.05 },
      { type: 'pillbug', count: 12, interval: 0.58, delay: 0.6, hpScale: 2.05 },
    ],
  },
  {
    number: 15,
    title: 'Çifte Krallık Taarruzu',
    description: 'Hem Kızıl Kraliçe Eşek Arısı hem İmparator Geyik Böceği aynı dalgada!',
    clearBonus: 58,
    groups: [
      { type: 'beetle', count: 10, interval: 0.72, delay: 0.15, hpScale: 2.15 },
      { type: 'hornetBoss', count: 1, interval: 2.0, delay: 0.9, hpScale: 1.55 },
      { type: 'wasp', count: 20, interval: 0.34, delay: 0.6, hpScale: 2.15 },
      { type: 'stagBoss', count: 1, interval: 2.2, delay: 1.1, hpScale: 1.6 },
    ],
  },
  {
    number: 16,
    title: 'Kiler Kuşatması Doruğu',
    description: 'Tüm haşere sınıfları tam güçle son hücuma kalkıyor! Sv.4 uzmanlıklarını konuştur.',
    clearBonus: 65,
    groups: [
      { type: 'broodmother', count: 10, interval: 0.72, delay: 0.15, hpScale: 2.28 },
      { type: 'healer', count: 8, interval: 0.78, delay: 0.4, hpScale: 2.25 },
      { type: 'spitter', count: 10, interval: 0.55, delay: 0.5, hpScale: 2.25 },
      { type: 'stagBoss', count: 1, interval: 2.0, delay: 0.9, hpScale: 1.78 },
      { type: 'hornetBoss', count: 1, interval: 2.0, delay: 1.0, hpScale: 1.72 },
    ],
  },
];

/**
 * Seçilen bölüme (Stage 1..10) göre ölçeklenmiş ve 16–25 dalgaya uzatılmış dalga listesini döndürür.
 */
export function buildWavesForStage(stageConfig) {
  const stageNum = stageConfig.stageNumber || 1;
  const totalWaves = stageConfig.waveCount || 16;

  const list = [];
  for (let w = 1; w <= totalWaves; w++) {
    let base;
    if (stageConfig.id === 'stage1' && w <= FRONT_GARDEN_WAVES.length) {
      base = FRONT_GARDEN_WAVES[w - 1];
    } else if (w <= BASE_WAVE_BLUEPRINTS.length) {
      base = BASE_WAVE_BLUEPRINTS[w - 1];
    } else {
      base = createLateCampaignWave(w, w === totalWaves);
    }

    // Erken dalgalarda başlangıç ekonomisine adil davranıp dalga ilerledikçe tam bölüm çarpanına çık
    const ramp = 0.25 + 0.75 * Math.min(1, (w - 1) / 5);
    const stageHpBoost = 1 + (stageNum - 1) * 0.095 * ramp;
    const countBoost = 1 + (stageNum - 1) * 0.035 * ramp;

    const groups = base.groups.map((g) => ({
      ...g,
      count: Math.max(1, Math.round(g.count * countBoost)),
      hpScale: +(g.hpScale * stageHpBoost).toFixed(2),
    }));

    if (stageNum >= 4 && w === 2) {
      groups.push({ type: 'locust', count: 3, interval: 0.8, delay: 0.7, hpScale: +(1.05 * stageHpBoost).toFixed(2) });
    }
    if (stageNum >= 6 && w === 3) {
      groups.push({ type: 'spitter', count: 2, interval: 1.05, delay: 0.8, hpScale: +(1.08 * stageHpBoost).toFixed(2) });
    }

    list.push({
      number: w,
      title: w === totalWaves ? `Bölüm Finali: ${base.title}` : base.title,
      description: base.description,
      clearBonus: base.clearBonus,
      groups,
    });
  }

  return list;
}

function createLateCampaignWave(waveNumber, isFinalBossWave) {
  const tier = waveNumber - 16;
  const hpScale = +(2.35 + tier * 0.22).toFixed(2);

  if (isFinalBossWave || waveNumber % 5 === 0) {
    return {
      number: waveNumber,
      title: isFinalBossWave ? 'Son Kiler Meydan Muharebesi' : `Ağır Kuşatma Dalgası #${waveNumber}`,
      description: 'İmparator Böcekler, Kraliçe Arılar, Şifacılar ve Sabotajcılar topyekûn saldırıyor!',
      clearBonus: 65 + tier * 4,
      groups: [
        { type: 'pillbug', count: 14 + tier, interval: 0.48, delay: 0.15, hpScale },
        { type: 'healer', count: 8 + Math.floor(tier / 2), interval: 0.72, delay: 0.4, hpScale },
        { type: 'stagBoss', count: isFinalBossWave ? 2 : 1, interval: 2.4, delay: 0.8, hpScale: +(1.8 + tier * 0.16).toFixed(2) },
        { type: 'spider', count: 18 + tier * 2, interval: 0.34, delay: 0.6, hpScale },
        { type: 'hornetBoss', count: isFinalBossWave ? 2 : 1, interval: 2.2, delay: 0.9, hpScale: +(1.75 + tier * 0.15).toFixed(2) },
        { type: 'spitter', count: 10 + tier, interval: 0.5, delay: 0.5, hpScale },
      ],
    };
  }

  const odd = waveNumber % 2 === 1;
  return {
    number: waveNumber,
    title: odd ? `Fırtına Hücumu #${waveNumber}` : `Zırhlı Kuluçka Akını #${waveNumber}`,
    description: odd
      ? 'Uçan yaban arıları, gölge örümcekleri ve reçine tükürenler nefes aldırmıyor!'
      : 'Kuluçka anaları, ağır zırhlılar ve zümrüt şifacılar omuz omuza yürüyor!',
    clearBonus: 48 + tier * 3,
    groups: odd
      ? [
          { type: 'wasp', count: 20 + tier * 2, interval: 0.32, delay: 0.15, hpScale },
          { type: 'spider', count: 18 + tier * 2, interval: 0.35, delay: 0.5, hpScale },
          { type: 'spitter', count: 10 + tier, interval: 0.5, delay: 0.5, hpScale },
          { type: 'roach', count: 24 + tier * 2, interval: 0.22, delay: 0.5, hpScale },
        ]
      : [
          { type: 'beetle', count: 12 + tier, interval: 0.65, delay: 0.15, hpScale },
          { type: 'healer', count: 8 + Math.floor(tier / 2), interval: 0.75, delay: 0.4, hpScale },
          { type: 'broodmother', count: 10 + tier, interval: 0.68, delay: 0.6, hpScale },
          { type: 'pillbug', count: 12 + tier, interval: 0.52, delay: 0.6, hpScale },
        ],
  };
}

export function createEndlessWave(waveNumber, baseMaxWave = 20) {
  const tier = Math.max(1, waveNumber - baseMaxWave);
  const hpScale = +(3.4 + tier * 0.52).toFixed(2);

  const groups = [
    { type: 'spider', count: 18 + tier * 3, interval: Math.max(0.2, 0.38 - tier * 0.012), delay: 0.15, hpScale },
    { type: 'spitter', count: 10 + tier * 2, interval: 0.44, delay: 0.5, hpScale },
    { type: 'wasp', count: 20 + tier * 3, interval: Math.max(0.18, 0.35 - tier * 0.012), delay: 0.5, hpScale },
    { type: 'healer', count: 8 + tier, interval: 0.65, delay: 0.5, hpScale },
    { type: 'broodmother', count: 10 + tier * 2, interval: 0.55, delay: 0.6, hpScale },
  ];

  groups.push({
    type: 'hornetBoss',
    count: 1 + Math.floor(tier / 2),
    interval: 2.0,
    delay: 0.9,
    hpScale: +(2.4 + tier * 0.42).toFixed(2),
  });
  groups.push({
    type: 'stagBoss',
    count: 1 + Math.floor(tier / 2),
    interval: 2.2,
    delay: 1.1,
    hpScale: +(2.5 + tier * 0.45).toFixed(2),
  });

  return {
    number: waveNumber,
    title: `Sonsuz Nöbet #${tier}`,
    description: 'Sonsuz kuşatma! Yalnızca kusursuz kedi sinerjileri bu tempoya dayanabilir.',
    clearBonus: 75 + tier * 8,
    groups,
  };
}
