/**
 * 3 Bölgeye yayılan 10 Özgün Sefer Bölümü (12x8 ızgara).
 * Bölüm 5'ten itibaren çoklu giriş kolları (paths dizisi) devreye girerek
 * haşerelerin aynı anda iki farklı kapıdan kıskaç kurmasını sağlar!
 */
export const MAPS = {
  stage1: {
    id: 'stage1',
    stageNumber: 1,
    biome: 'garden',
    biomeLabel: 'Güneşli Bahçe',
    name: 'Ön Bahçe Kapısı',
    waveCount: 16,
    difficultyTag: 'Başlangıç · Tek Hat',
    worldPos: { x: 0.1, y: 0.72 },
    description:
      'Çit kapısından sızan ilk istila kolu! Mamayı dikkatli harca; ilk dalgalardan itibaren sürüler ve hızlı koşucular birlikte gelir.',
    paths: [
      [
        { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 },
        { col: 3, row: 3 }, { col: 3, row: 4 }, { col: 3, row: 5 },
        { col: 4, row: 5 }, { col: 5, row: 5 }, { col: 6, row: 5 },
        { col: 6, row: 4 }, { col: 6, row: 3 }, { col: 6, row: 2 }, { col: 6, row: 1 },
        { col: 7, row: 1 }, { col: 8, row: 1 }, { col: 9, row: 1 },
        { col: 9, row: 2 }, { col: 9, row: 3 }, { col: 9, row: 4 }, { col: 9, row: 5 }, { col: 9, row: 6 },
        { col: 10, row: 6 }, { col: 11, row: 6 },
      ],
    ],
    decorCells: [
      { col: 1, row: 5, decorKind: 'pond' },
      { col: 4, row: 0, decorKind: 'flowerbed' },
      { col: 10, row: 2, decorKind: 'flowerbed' },
      { col: 1, row: 0, decorKind: 'stump' },
      { col: 7, row: 7, decorKind: 'stump' },
    ],
  },

  stage2: {
    id: 'stage2',
    stageNumber: 2,
    biome: 'garden',
    biomeLabel: 'Güneşli Bahçe',
    name: 'Yonca Kıvrımı',
    waveCount: 18,
    difficultyTag: 'Tempolu · S-Virajlar',
    worldPos: { x: 0.2, y: 0.48 },
    description:
      'Sıçrayan çekirgeler ve hızlı hamam böcekleri dar yonca virajlarını zorluyor. Yavaşlatma olmadan hattı tutmak çok zordur!',
    paths: [
      [
        { col: 0, row: 6 }, { col: 1, row: 6 }, { col: 2, row: 6 },
        { col: 2, row: 5 }, { col: 2, row: 4 }, { col: 2, row: 3 }, { col: 2, row: 2 }, { col: 2, row: 1 },
        { col: 3, row: 1 }, { col: 4, row: 1 }, { col: 5, row: 1 },
        { col: 5, row: 2 }, { col: 5, row: 3 }, { col: 5, row: 4 }, { col: 5, row: 5 }, { col: 5, row: 6 },
        { col: 6, row: 6 }, { col: 7, row: 6 }, { col: 8, row: 6 },
        { col: 8, row: 5 }, { col: 8, row: 4 }, { col: 8, row: 3 }, { col: 8, row: 2 },
        { col: 9, row: 2 }, { col: 10, row: 2 }, { col: 11, row: 2 },
      ],
    ],
    decorCells: [
      { col: 0, row: 2, decorKind: 'pond' },
      { col: 6, row: 2, decorKind: 'flowerbed' },
      { col: 10, row: 5, decorKind: 'pond' },
      { col: 3, row: 7, decorKind: 'stump' },
      { col: 10, row: 0, decorKind: 'stump' },
    ],
  },

  stage3: {
    id: 'stage3',
    stageNumber: 3,
    biome: 'garden',
    biomeLabel: 'Güneşli Bahçe',
    name: 'İkiz Havuzlu Geçit',
    waveCount: 18,
    difficultyTag: 'Hava & Zırh Baskısı',
    worldPos: { x: 0.3, y: 0.26 },
    description:
      'İki nilüfer havuzunun ortasından geçen taş geçit. Erken gelen yaban arısı filolarına ve zırhlı böceklere hazır ol!',
    paths: [
      [
        { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 4, row: 1 },
        { col: 4, row: 2 }, { col: 4, row: 3 }, { col: 3, row: 3 }, { col: 2, row: 3 },
        { col: 2, row: 4 }, { col: 2, row: 5 }, { col: 2, row: 6 },
        { col: 3, row: 6 }, { col: 4, row: 6 }, { col: 5, row: 6 }, { col: 6, row: 6 }, { col: 7, row: 6 },
        { col: 7, row: 5 }, { col: 7, row: 4 }, { col: 7, row: 3 }, { col: 7, row: 2 },
        { col: 8, row: 2 }, { col: 9, row: 2 }, { col: 10, row: 2 },
        { col: 10, row: 3 }, { col: 10, row: 4 }, { col: 10, row: 5 }, { col: 11, row: 5 },
      ],
    ],
    decorCells: [
      { col: 5, row: 4, decorKind: 'pond' },
      { col: 9, row: 6, decorKind: 'pond' },
      { col: 0, row: 5, decorKind: 'flowerbed' },
      { col: 8, row: 0, decorKind: 'flowerbed' },
      { col: 11, row: 1, decorKind: 'stump' },
    ],
  },

  stage4: {
    id: 'stage4',
    stageNumber: 4,
    biome: 'garden',
    biomeLabel: 'Güneşli Bahçe',
    name: 'Çiçek Serası Kestirmesi',
    waveCount: 20,
    difficultyTag: 'Kısa Rota · Şifacı Tehdidi',
    worldPos: { x: 0.41, y: 0.46 },
    description:
      'Çok daha kısa basamaklı patika! Şifacı zümrüt böcekleri ve reçine tüküren böcekler ilk kez bu serada ortaya çıkar.',
    paths: [
      [
        { col: 0, row: 4 }, { col: 1, row: 4 }, { col: 2, row: 4 },
        { col: 2, row: 3 }, { col: 2, row: 2 },
        { col: 3, row: 2 }, { col: 4, row: 2 }, { col: 5, row: 2 },
        { col: 5, row: 3 }, { col: 5, row: 4 }, { col: 5, row: 5 },
        { col: 6, row: 5 }, { col: 7, row: 5 }, { col: 8, row: 5 },
        { col: 8, row: 4 }, { col: 8, row: 3 },
        { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
    ],
    decorCells: [
      { col: 3, row: 6, decorKind: 'pond' },
      { col: 8, row: 1, decorKind: 'flowerbed' },
      { col: 1, row: 1, decorKind: 'flowerbed' },
      { col: 10, row: 6, decorKind: 'stump' },
      { col: 6, row: 0, decorKind: 'stump' },
    ],
  },

  stage5: {
    id: 'stage5',
    stageNumber: 5,
    biome: 'courtyard',
    biomeLabel: 'Alacakaranlık Avlu',
    name: 'Çatal Kavşak',
    waveCount: 20,
    difficultyTag: 'ÇİFT GİRİŞ · Kıskaç',
    worldPos: { x: 0.51, y: 0.72 },
    description:
      'İLK ÇİFT GİRİŞ! Haşereler hem üst hem alt bahçe kapısından aynı anda girip orta meydanda birleşiyor!',
    paths: [
      [
        { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 4, row: 1 },
        { col: 4, row: 2 }, { col: 4, row: 3 }, { col: 5, row: 3 }, { col: 6, row: 3 }, { col: 7, row: 3 },
        { col: 7, row: 2 }, { col: 8, row: 2 }, { col: 9, row: 2 },
        { col: 9, row: 3 }, { col: 9, row: 4 }, { col: 10, row: 4 }, { col: 11, row: 4 },
      ],
      [
        { col: 0, row: 6 }, { col: 1, row: 6 }, { col: 2, row: 6 }, { col: 3, row: 6 }, { col: 4, row: 6 },
        { col: 4, row: 5 }, { col: 4, row: 4 }, { col: 4, row: 3 }, { col: 5, row: 3 }, { col: 6, row: 3 }, { col: 7, row: 3 },
        { col: 7, row: 4 }, { col: 7, row: 5 }, { col: 8, row: 5 }, { col: 9, row: 5 },
        { col: 9, row: 4 }, { col: 10, row: 4 }, { col: 11, row: 4 },
      ],
    ],
    decorCells: [
      { col: 1, row: 3, decorKind: 'pond' },
      { col: 1, row: 4, decorKind: 'flowerbed' },
      { col: 6, row: 0, decorKind: 'stump' },
      { col: 6, row: 7, decorKind: 'stump' },
      { col: 10, row: 1, decorKind: 'flowerbed' },
    ],
  },

  stage6: {
    id: 'stage6',
    stageNumber: 6,
    biome: 'courtyard',
    biomeLabel: 'Alacakaranlık Avlu',
    name: 'Gölgeli Kuyu Meydanı',
    waveCount: 20,
    difficultyTag: 'Çift Giriş · Sinsi Akın',
    worldPos: { x: 0.61, y: 0.44 },
    description:
      'Üst duvar deliğinden ve sol kapıdan sızan kamuflajlı örümcekler ile ağ tüküren böcekler ön saftaki kedileri yavaşlatır!',
    paths: [
      [
        { col: 2, row: 0 }, { col: 2, row: 1 }, { col: 2, row: 2 },
        { col: 3, row: 2 }, { col: 4, row: 2 }, { col: 5, row: 2 }, { col: 6, row: 2 },
        { col: 6, row: 3 }, { col: 6, row: 4 }, { col: 6, row: 5 },
        { col: 7, row: 5 }, { col: 8, row: 5 }, { col: 9, row: 5 },
        { col: 9, row: 4 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
      [
        { col: 0, row: 5 }, { col: 1, row: 5 }, { col: 2, row: 5 }, { col: 3, row: 5 },
        { col: 3, row: 6 }, { col: 4, row: 6 }, { col: 5, row: 6 }, { col: 6, row: 6 },
        { col: 6, row: 5 }, { col: 7, row: 5 }, { col: 8, row: 5 }, { col: 9, row: 5 },
        { col: 9, row: 4 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
    ],
    decorCells: [
      { col: 4, row: 4, decorKind: 'pond' },
      { col: 8, row: 2, decorKind: 'pond' },
      { col: 0, row: 1, decorKind: 'stump' },
      { col: 10, row: 6, decorKind: 'flowerbed' },
      { col: 7, row: 0, decorKind: 'flowerbed' },
    ],
  },

  stage7: {
    id: 'stage7',
    stageNumber: 7,
    biome: 'courtyard',
    biomeLabel: 'Alacakaranlık Avlu',
    name: 'Asma Çardağı Koridorları',
    waveCount: 22,
    difficultyTag: 'İKİ AYRI HAT · Bölünmüş Savunma',
    worldPos: { x: 0.7, y: 0.22 },
    description:
      'İki paralel taş koridor yalnızca kiler kapısının hemen önünde birleşiyor! Savunmanı iki cepheye dengeli paylaştırmak zorundasın.',
    paths: [
      [
        { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 },
        { col: 3, row: 2 }, { col: 4, row: 2 }, { col: 5, row: 2 }, { col: 6, row: 2 },
        { col: 6, row: 1 }, { col: 7, row: 1 }, { col: 8, row: 1 }, { col: 9, row: 1 },
        { col: 9, row: 2 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
      [
        { col: 0, row: 6 }, { col: 1, row: 6 }, { col: 2, row: 6 }, { col: 3, row: 6 },
        { col: 3, row: 5 }, { col: 4, row: 5 }, { col: 5, row: 5 }, { col: 6, row: 5 },
        { col: 6, row: 6 }, { col: 7, row: 6 }, { col: 8, row: 6 }, { col: 9, row: 6 },
        { col: 9, row: 5 }, { col: 9, row: 4 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
    ],
    decorCells: [
      { col: 4, row: 3, decorKind: 'pond' },
      { col: 5, row: 4, decorKind: 'pond' },
      { col: 1, row: 3, decorKind: 'flowerbed' },
      { col: 8, row: 3, decorKind: 'stump' },
      { col: 10, row: 6, decorKind: 'flowerbed' },
    ],
  },

  stage8: {
    id: 'stage8',
    stageNumber: 8,
    biome: 'autumn',
    biomeLabel: 'Sonbahar Bağı',
    name: 'Kuru Yaprak Geçidi',
    waveCount: 22,
    difficultyTag: 'Uzman · Hızlı Akın',
    worldPos: { x: 0.79, y: 0.48 },
    description:
      'Sonbahar rüzgarıyla hızlanan kuluçka sürüleri, şifacı böcekler ve uçan kraliçe arılar dar bağ yolundan akıyor!',
    paths: [
      [
        { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 },
        { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 4, row: 1 },
        { col: 4, row: 2 }, { col: 4, row: 3 }, { col: 4, row: 4 },
        { col: 5, row: 4 }, { col: 6, row: 4 }, { col: 7, row: 4 },
        { col: 7, row: 5 }, { col: 7, row: 6 }, { col: 8, row: 6 }, { col: 9, row: 6 },
        { col: 9, row: 5 }, { col: 10, row: 5 }, { col: 11, row: 5 },
      ],
      [
        { col: 3, row: 7 }, { col: 3, row: 6 }, { col: 3, row: 5 }, { col: 3, row: 4 },
        { col: 4, row: 4 }, { col: 5, row: 4 }, { col: 6, row: 4 }, { col: 7, row: 4 },
        { col: 7, row: 3 }, { col: 7, row: 2 }, { col: 8, row: 2 }, { col: 9, row: 2 },
        { col: 9, row: 3 }, { col: 9, row: 4 }, { col: 9, row: 5 }, { col: 10, row: 5 }, { col: 11, row: 5 },
      ],
    ],
    decorCells: [
      { col: 1, row: 5, decorKind: 'pond' },
      { col: 6, row: 1, decorKind: 'flowerbed' },
      { col: 10, row: 1, decorKind: 'stump' },
      { col: 5, row: 6, decorKind: 'flowerbed' },
    ],
  },

  stage9: {
    id: 'stage9',
    stageNumber: 9,
    biome: 'autumn',
    biomeLabel: 'Sonbahar Bağı',
    name: 'İkiz Kapı Kıskacı',
    waveCount: 24,
    difficultyTag: 'Çok Zor · Kısa Çift Hat',
    worldPos: { x: 0.86, y: 0.72 },
    description:
      'Çok kısa iki hücum hattı! Zırhlı kollar ve şifacılar önden yürürken arka koldan hızlı koşucular ve arılar sızar.',
    paths: [
      [
        { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 },
        { col: 3, row: 3 }, { col: 4, row: 3 }, { col: 5, row: 3 }, { col: 6, row: 3 },
        { col: 6, row: 2 }, { col: 7, row: 2 }, { col: 8, row: 2 },
        { col: 8, row: 3 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
      [
        { col: 0, row: 5 }, { col: 1, row: 5 }, { col: 2, row: 5 }, { col: 3, row: 5 },
        { col: 3, row: 4 }, { col: 4, row: 4 }, { col: 5, row: 4 }, { col: 6, row: 4 },
        { col: 6, row: 5 }, { col: 7, row: 5 }, { col: 8, row: 5 },
        { col: 8, row: 4 }, { col: 8, row: 3 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
    ],
    decorCells: [
      { col: 4, row: 1, decorKind: 'pond' },
      { col: 4, row: 6, decorKind: 'pond' },
      { col: 1, row: 0, decorKind: 'stump' },
      { col: 10, row: 6, decorKind: 'flowerbed' },
    ],
  },

  stage10: {
    id: 'stage10',
    stageNumber: 10,
    biome: 'autumn',
    biomeLabel: 'Sonbahar Kileri',
    name: 'Büyük Kiler Son Savunması',
    waveCount: 25,
    difficultyTag: 'FİNAL · Üçlü Kuşatma',
    worldPos: { x: 0.92, y: 0.3 },
    description:
      'DESTANSI FİNAL: Üst, orta ve alt üç koldan birden gelen haşere ordusuna ve İmparator Böceklere karşı son sınav!',
    paths: [
      [
        { col: 1, row: 0 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 4, row: 1 },
        { col: 4, row: 2 }, { col: 5, row: 2 }, { col: 6, row: 2 }, { col: 7, row: 2 },
        { col: 7, row: 3 }, { col: 8, row: 3 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
      [
        { col: 0, row: 4 }, { col: 1, row: 4 }, { col: 2, row: 4 }, { col: 3, row: 4 }, { col: 4, row: 4 },
        { col: 5, row: 4 }, { col: 6, row: 4 }, { col: 7, row: 4 },
        { col: 7, row: 3 }, { col: 8, row: 3 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
      [
        { col: 1, row: 7 }, { col: 1, row: 6 }, { col: 2, row: 6 }, { col: 3, row: 6 }, { col: 4, row: 6 },
        { col: 4, row: 5 }, { col: 5, row: 5 }, { col: 6, row: 5 }, { col: 7, row: 5 },
        { col: 7, row: 4 }, { col: 7, row: 3 }, { col: 8, row: 3 }, { col: 9, row: 3 }, { col: 10, row: 3 }, { col: 11, row: 3 },
      ],
    ],
    decorCells: [
      { col: 2, row: 3, decorKind: 'pond' },
      { col: 9, row: 1, decorKind: 'flowerbed' },
      { col: 9, row: 6, decorKind: 'pond' },
      { col: 6, row: 0, decorKind: 'stump' },
      { col: 6, row: 7, decorKind: 'stump' },
    ],
  },
};

export const MAP_ORDER = [
  'stage1',
  'stage2',
  'stage3',
  'stage4',
  'stage5',
  'stage6',
  'stage7',
  'stage8',
  'stage9',
  'stage10',
];
