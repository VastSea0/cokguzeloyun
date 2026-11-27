import { DIFFICULTIES } from '../data/waves.js';

const STORAGE_KEY = 'pati_nobeti_save_v2';

const DEFAULT_DATA = {
  settings: {
    volume: 0.7,
    muted: false,
    musicEnabled: true,
    musicVolume: 0.52,
    screenShake: true,
    floatingNumbers: true,
    autoWave: false,
  },
  stats: {
    totalKills: 0,
    gamesWon: 0,
    bestWaves: {},
    starsByMap: {},
  },
};

/**
 * Oyun ayarlarını ve 10 bölümlük yıldız/dalga rekorlarını localStorage üzerinde saklar.
 */
export class Storage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneObj(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
        stats: {
          ...DEFAULT_DATA.stats,
          ...(parsed.stats || {}),
          bestWaves: { ...((parsed.stats && parsed.stats.bestWaves) || {}) },
          starsByMap: { ...((parsed.stats && parsed.stats.starsByMap) || {}) },
        },
      };
    } catch {
      return cloneObj(DEFAULT_DATA);
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Depolama kısıtlıysa sessizce devam et
    }
  }

  get settings() {
    return this.data.settings;
  }

  get stats() {
    return this.data.stats;
  }

  updateSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  recordMatchProgress({ mapId, waveReached, killsDelta = 0, won = false, difficultyId = 'normal' }) {
    if (killsDelta > 0) {
      this.data.stats.totalKills += killsDelta;
    }

    const prevWave = this.data.stats.bestWaves[mapId] || 0;
    if (waveReached > prevWave) {
      this.data.stats.bestWaves[mapId] = waveReached;
    }

    if (won) {
      this.data.stats.gamesWon += 1;
      const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
      const earnedStars = diff.stars || 1;
      const prevStars = this.data.stats.starsByMap[mapId] || 0;
      if (earnedStars > prevStars) {
        this.data.stats.starsByMap[mapId] = earnedStars;
      }
    }

    this.save();
  }

  resetProgress() {
    const currentSettings = { ...this.data.settings };
    this.data = cloneObj(DEFAULT_DATA);
    this.data.settings = currentSettings;
    this.save();
  }
}

function cloneObj(obj) {
  return JSON.parse(JSON.stringify(obj));
}
