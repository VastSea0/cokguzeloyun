/**
 * Haşere türleri ve temel istatistikleri.
 * speed: saniyede piksel (80px = 1 kare).
 */
export const PEST_TYPES = {
  ant: {
    id: 'ant',
    name: 'Kızıl Karınca',
    trait: 'Kalabalık sürü halinde ilerler',
    maxHp: 34,
    speed: 74,
    armor: 0,
    reward: 6,
    lifeDamage: 1,
    radius: 11,
    isBoss: false,
    palette: {
      body: '#8f3020',
      bodyDark: '#57190f',
      highlight: '#cf634c',
      legs: '#3d120a',
    },
  },

  roach: {
    id: 'roach',
    name: 'Çevik Hamam Böceği',
    trait: 'Çok hızlı koşar, yavaşlatmaya duyarlıdır',
    maxHp: 52,
    speed: 118,
    armor: 0,
    reward: 10,
    lifeDamage: 1,
    radius: 14,
    isBoss: false,
    palette: {
      body: '#7a441f',
      bodyDark: '#47250e',
      highlight: '#b87644',
      legs: '#2e1708',
    },
  },

  locust: {
    id: 'locust',
    name: 'Bahçe Çekirgesi',
    trait: 'Dengeli hız ve dayanıklılık',
    maxHp: 96,
    speed: 88,
    armor: 2,
    reward: 13,
    lifeDamage: 1,
    radius: 15,
    isBoss: false,
    palette: {
      body: '#5d7b31',
      bodyDark: '#394d1b',
      highlight: '#98ba59',
      legs: '#2e3f14',
    },
  },

  beetle: {
    id: 'beetle',
    name: 'Zırhlı Kabuklu',
    trait: 'Kalın kabuğu hafif vuruşları sönümler',
    maxHp: 195,
    speed: 50,
    armor: 9,
    reward: 20,
    lifeDamage: 2,
    radius: 18,
    isBoss: false,
    palette: {
      body: '#3b3942',
      bodyDark: '#1f1e24',
      highlight: '#7c788a',
      legs: '#19181d',
    },
  },

  stagBoss: {
    id: 'stagBoss',
    name: 'Kiler Kabusu (Dev Geyik Böceği)',
    trait: 'Ağır zırhlı elebaşı · Kilerden 5 can eksiltir',
    maxHp: 920,
    speed: 40,
    armor: 14,
    reward: 85,
    lifeDamage: 5,
    radius: 25,
    isBoss: true,
    palette: {
      body: '#4a1d1f',
      bodyDark: '#260c0e',
      highlight: '#9e473e',
      trim: '#d49a35',
      legs: '#1c090a',
    },
  },
};
