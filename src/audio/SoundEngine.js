import { MusicEngine } from './MusicEngine.js';

/**
 * Web Audio API tabanlı prosedürel ses efektleri ve 8-Bit Flash tarzı arka plan müzik yöneticisi.
 * 8 kedi türünün her biri, tüm saha olayları ve sahneye duyarlı chiptune müzikleri üretir.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.volume = 0.7;
    this.muted = false;
    this.lastPlayedAt = new Map();
    this.music = new MusicEngine(this);
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(0.5);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.music.ensureNodes();
    return true;
  }

  createNoiseBuffer(durationSeconds) {
    const length = Math.floor(this.ctx.sampleRate * durationSeconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.18 * white) / 1.18;
      data[i] = last * 2.1;
    }
    return buffer;
  }

  setVolume(normValue) {
    this.volume = Math.max(0, Math.min(1, normValue));
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMusicEnabled(enabled) {
    this.music.setEnabled(enabled);
  }

  setMusicVolume(vol) {
    this.music.setVolume(vol);
  }

  setMusicState(state) {
    this.music.setState(state);
  }

  updateMusic() {
    this.music.update();
  }

  canTrigger(tag, minGapMs) {
    const now = performance.now();
    const prev = this.lastPlayedAt.get(tag);
    if (prev !== undefined && now - prev < minGapMs) return false;
    this.lastPlayedAt.set(tag, now);
    return true;
  }

  playTone({
    type = 'sine',
    freq = 440,
    endFreq = null,
    duration = 0.12,
    gain = 0.18,
    delay = 0,
    attack = 0.006,
    filterFreq = null,
    steps = 0,
  }) {
    if (this.muted || !this.ensureContext()) return;

    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      if (steps > 1) {
        const ratio = Math.max(24, endFreq) / freq;
        for (let i = 1; i < steps; i++) {
          osc.frequency.setValueAtTime(freq * ratio ** (i / (steps - 1)), t0 + duration * i / steps);
        }
      } else {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + duration);
      }
    }

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    if (filterFreq) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }

    env.connect(this.compressor);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playNoise({
    duration = 0.09,
    gain = 0.14,
    delay = 0,
    filterType = 'bandpass',
    freq = 900,
    endFreq = null,
    q = 1.6,
  }) {
    if (this.muted || !this.ensureContext() || !this.noiseBuffer) return;

    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t0 + duration);
    }
    filter.Q.setValueAtTime(q, t0);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.compressor);

    src.start(t0, Math.random() * Math.max(0, this.noiseBuffer.duration - duration - 0.02));
    src.stop(t0 + duration + 0.02);
  }

  playUiClick() {
    if (!this.canTrigger('ui', 35)) return;
    this.playTone({ type: 'square', freq: 610, endFreq: 380, duration: 0.031, gain: 0.07,
      attack: 0.002, filterFreq: 1900, steps: 2 });
  }

  playInvalid() {
    if (!this.canTrigger('invalid', 110)) return;
    this.playTone({ type: 'triangle', freq: 210, endFreq: 165, duration: 0.09, gain: 0.15 });
    this.playTone({ type: 'triangle', freq: 165, endFreq: 130, duration: 0.11, gain: 0.14, delay: 0.075 });
  }

  playPlace() {
    this.playTone({ type: 'triangle', freq: 208, endFreq: 111, duration: 0.078, gain: 0.20, attack: 0.003, steps: 3 });
    this.playNoise({ duration: 0.064, gain: 0.1, freq: 770, endFreq: 335, q: 1.5 });
    this.playTone({ type: 'triangle', freq: 523.25, endFreq: 698.46, duration: 0.074, gain: 0.09, delay: 0.028, steps: 2 });
  }

  playUpgrade(isMastery = false) {
    const notes = isMastery
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone({
        type: 'triangle',
        freq,
        duration: isMastery ? 0.22 : 0.16,
        gain: 0.14,
        delay: idx * 0.052,
        filterFreq: 2600,
      });
    });
  }

  playSell() {
    this.playTone({ type: 'triangle', freq: 640, endFreq: 480, duration: 0.09, gain: 0.13 });
    this.playTone({ type: 'sine', freq: 440, endFreq: 330, duration: 0.12, gain: 0.14, delay: 0.06 });
  }

  playAttack(catTypeId) {
    if (!this.canTrigger(`atk_${catTypeId}`, 46)) return;

    const attack = ATTACK_CUES[catTypeId];
    if (!attack) return;
    const { tone, noise } = attack;
    this.playTone({ attack: 0.003, ...tone });
    if (noise) this.playNoise(noise);
  }

  playMortarImpact() {
    if (!this.canTrigger('mortar_hit', 75)) return;
    this.playTone({ type: 'triangle', freq: 137, endFreq: 52, duration: 0.18,
      gain: 0.24, attack: 0.002, filterFreq: 980, steps: 4 });
    this.playNoise({ duration: 0.15, gain: 0.21, filterType: 'lowpass', freq: 1520, endFreq: 270, q: 1.2 });
    this.playNoise({ duration: 0.047, gain: 0.095, freq: 1430, delay: 0.05 });
  }

  playBossRoar() {
    if (!this.canTrigger('boss_roar', 800)) return;
    this.playTone({ type: 'sawtooth', freq: 122, endFreq: 61, duration: 0.27,
      gain: 0.19, filterFreq: 650, steps: 5 });
    this.playNoise({ duration: 0.19, gain: 0.12, filterType: 'lowpass', freq: 570, endFreq: 210 });
  }

  playHit(resisted = false, catTypeId, critical = false) {
    if (resisted) {
      if (!this.canTrigger('hit_armor', 66)) return;
      this.playTone({ type: 'triangle', freq: 1190, endFreq: 770, duration: 0.061,
        gain: 0.10, attack: 0.002, steps: 2 });
      this.playTone({ type: 'square', freq: 570, duration: 0.03, gain: 0.055, filterFreq: 1700 });
      return;
    }

    if (catTypeId === 'sarman' || catTypeId === 'ankara' || catTypeId === 'boz') return;
    if (!this.canTrigger('hit_soft', 56)) return;
    const cue = HIT_CUES[catTypeId] || HIT_CUES.tekir;
    this.playTone({ type: 'triangle', gain: 0.09, attack: 0.002, steps: 3,
      ...(critical ? { freq: 685, endFreq: 1030, duration: 0.073, gain: 0.12 } : cue) });
    if (catTypeId === 'tekir' || catTypeId === 'smokin') {
      this.playNoise({ duration: 0.029, gain: 0.074, freq: 1500, endFreq: 730, q: 1.6 });
    }
  }

  playPestDefeat(isBoss = false) {
    if (!this.canTrigger(isBoss ? 'boss_die' : 'pest_die', isBoss ? 120 : 45)) return;
    if (isBoss) {
      this.playTone({ type: 'sawtooth', freq: 165, endFreq: 50, duration: 0.3,
        gain: 0.21, filterFreq: 760, steps: 5 });
      this.playNoise({ duration: 0.22, gain: 0.17, filterType: 'lowpass', freq: 810, endFreq: 180, q: 1.1 });
      this.playReward(true);
    } else {
      const pitchJitter = 0.92 + Math.random() * 0.18;
      this.playTone({
        type: 'triangle',
        freq: 435 * pitchJitter,
        endFreq: 210 * pitchJitter,
        duration: 0.059,
        gain: 0.105,
        steps: 3,
      });
      this.playNoise({ duration: 0.042, gain: 0.06, filterType: 'bandpass', freq: 1200, q: 2.2 });
    }
  }

  playReward(rich = false) {
    if (!rich && !this.canTrigger('reward', 95)) return;
    this.playTone({ type: 'sine', freq: 784, duration: 0.09, gain: 0.09 });
    this.playTone({ type: 'sine', freq: 1046.5, duration: 0.13, gain: 0.1, delay: 0.05 });
    if (rich) {
      this.playTone({ type: 'triangle', freq: 1318.5, duration: 0.2, gain: 0.12, delay: 0.1, filterFreq: 3000 });
    }
  }

  playWaveStart(hasBoss = false) {
    if (hasBoss) {
      this.playTone({ type: 'sawtooth', freq: 146.83, duration: 0.21, gain: 0.15, filterFreq: 970 });
      this.playTone({ type: 'triangle', freq: 220, duration: 0.25, gain: 0.13, delay: 0.12 });
      this.playNoise({ duration: 0.13, gain: 0.09, filterType: 'lowpass', freq: 870, endFreq: 300 });
    } else {
      this.playTone({ type: 'square', freq: 392, duration: 0.1, gain: 0.095, filterFreq: 1500 });
      this.playTone({ type: 'square', freq: 587.33, duration: 0.16, gain: 0.095, delay: 0.075, filterFreq: 1700 });
    }
  }

  playLifeLost() {
    if (!this.canTrigger('life_lost', 120)) return;
    this.playTone({ type: 'sawtooth', freq: 220, endFreq: 130, duration: 0.24, gain: 0.18, filterFreq: 680 });
    this.playTone({ type: 'triangle', freq: 164.81, endFreq: 110, duration: 0.28, gain: 0.18, delay: 0.08, filterFreq: 620 });
  }

  playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        freq,
        duration: 0.34,
        gain: 0.15,
        delay: i * 0.09,
        filterFreq: 2600,
      });
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        freq,
        duration: 0.28,
        gain: 0.15,
        delay: i * 0.12,
        filterFreq: 1200,
      });
    });
  }
}

const ATTACK_CUES = {
  tekir: {
    tone: { type: 'triangle', freq: 370, endFreq: 133, duration: 0.068, gain: 0.103, steps: 3 },
    noise: { duration: 0.067, gain: 0.14, freq: 2420, endFreq: 620, q: 1.4 },
  },
  siyam: {
    tone: { type: 'triangle', freq: 249, endFreq: 503, duration: 0.081, gain: 0.117, steps: 4 },
    noise: { duration: 0.037, gain: 0.055, freq: 1260, endFreq: 580 },
  },
  smokin: {
    tone: { type: 'square', freq: 815, endFreq: 375, duration: 0.048, gain: 0.068, filterFreq: 2380, steps: 3 },
    noise: { duration: 0.039, gain: 0.105, filterType: 'highpass', freq: 2230 },
  },
  sarman: {
    tone: { type: 'triangle', freq: 223, endFreq: 82, duration: 0.12, gain: 0.165, steps: 4 },
    noise: { duration: 0.055, gain: 0.09, freq: 920, endFreq: 370 },
  },
  ankara: {
    tone: { type: 'triangle', freq: 510, endFreq: 893, duration: 0.175, gain: 0.10, steps: 4 },
  },
  van: {
    tone: { type: 'triangle', freq: 1250, endFreq: 470, duration: 0.083, gain: 0.101, steps: 3 },
    noise: { duration: 0.062, gain: 0.075, freq: 2900, endFreq: 1100 },
  },
  calico: {
    tone: { type: 'triangle', freq: 297, endFreq: 416, duration: 0.074, gain: 0.11, steps: 3 },
    noise: { duration: 0.082, gain: 0.088, freq: 790, endFreq: 390 },
  },
  boz: {
    tone: { type: 'square', freq: 1050, endFreq: 225, duration: 0.11, gain: 0.095, filterFreq: 1700, steps: 5 },
    noise: { duration: 0.077, gain: 0.115, freq: 2340, endFreq: 990, q: 2.4 },
  },
};

const HIT_CUES = {
  tekir: { freq: 320, endFreq: 147, duration: 0.054 },
  siyam: { freq: 422, endFreq: 235, duration: 0.073 },
  smokin: { type: 'square', freq: 547, endFreq: 280, duration: 0.04, gain: 0.054, filterFreq: 1600 },
  van: { freq: 1090, endFreq: 620, duration: 0.061 },
  calico: { freq: 240, endFreq: 104, duration: 0.065 },
};
