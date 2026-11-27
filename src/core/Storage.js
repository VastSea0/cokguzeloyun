const STORAGE_KEY = 'pati_nobeti_save_v1';

const DEFAULT_DATA = {
  settings: {
    volume: 0.7,
    muted: false,
    screenShake: true,
    floatingNumbers: true,
    autoWave: false,
  },
  stats: {
    totalKills: 0,
    gamesWon: 0,
    bestWaves: {
      courtyard: 0,
      fountain: 0,
      backyard: 0,
    },
    starsByMap: {
      courtyard: 0,
      fountain: 0,
      backyard: 0,
    },
  },
};

/**
 * Oyun ayarlarını ve harita bazlı rekor/yıldız ilerlemesini localStorage üzerinde saklar.
 */
export class Storage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredCloneFallback(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
        stats: {
          ...DEFAULT_DATA.stats,
          ...(parsed.stats || {}),
          bestWaves: {
            ...DEFAULT_DATA.stats.bestWaves,
            ...((parsed.stats && parsed.stats.bestWaves) || {}),
          },
          starsByMap: {
            ...DEFAULT_DATA.stats.starsByMap,
            ...((parsed.stats && parsed.stats.starsByMap) || {}),
          },
        },
      };
    } catch {
      return structuredCloneFallback(DEFAULT_DATA);
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Gizli sekme veya depolama kısıtlamasında sessizce devam et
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
      const earnedStars = difficultyId === 'nightmare' ? 3 : difficultyId === 'hard' ? 2 : 1;
      const prevStars = this.data.stats.starsByMap[mapId] || 0;
      if (earnedStars > prevStars) {
        this.data.stats.starsByMap[mapId] = earnedStars;
      }
    }

    this.save();
  }

  resetProgress() {
    const currentSettings = { ...this.data.settings };
    this.data = structuredCloneFallback(DEFAULT_DATA);
    this.data.settings = currentSettings;
    this.save();
  }
}

function structuredCloneFallback(obj) {
  return JSON.parse(JSON.stringify(obj));
}
