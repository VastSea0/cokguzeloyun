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
    const prev = this.lastPlayedAt.get(tag) || 0;
    if (now - prev < minGapMs) return false;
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
  }) {
    if (this.muted || !this.ensureContext()) return;

    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + duration);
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

    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  playUiClick() {
    if (!this.canTrigger('ui', 35)) return;
    this.playTone({ type: 'triangle', freq: 520, endFreq: 390, duration: 0.045, gain: 0.11 });
  }

  playInvalid() {
    if (!this.canTrigger('invalid', 110)) return;
    this.playTone({ type: 'triangle', freq: 210, endFreq: 165, duration: 0.09, gain: 0.15 });
    this.playTone({ type: 'triangle', freq: 165, endFreq: 130, duration: 0.11, gain: 0.14, delay: 0.075 });
  }

  playPlace() {
    this.playTone({ type: 'sine', freq: 195, endFreq: 92, duration: 0.11, gain: 0.28 });
    this.playNoise({ duration: 0.085, gain: 0.12, filterType: 'bandpass', freq: 680, endFreq: 340, q: 1.2 });
    this.playTone({ type: 'triangle', freq: 523.25, endFreq: 659.25, duration: 0.14, gain: 0.12, delay: 0.03, filterFreq: 1800 });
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

    switch (catTypeId) {
      case 'tekir':
        this.playNoise({ duration: 0.06, gain: 0.12, filterType: 'bandpass', freq: 1450, endFreq: 620, q: 1.8 });
        this.playTone({ type: 'sine', freq: 360, endFreq: 190, duration: 0.05, gain: 0.08 });
        break;
      case 'siyam':
        this.playTone({ type: 'sine', freq: 340, endFreq: 590, duration: 0.085, gain: 0.11 });
        break;
      case 'smokin':
        this.playNoise({ duration: 0.045, gain: 0.1, filterType: 'highpass', freq: 2100, q: 1.5 });
        this.playTone({ type: 'triangle', freq: 680, endFreq: 340, duration: 0.055, gain: 0.09, filterFreq: 2200 });
        break;
      case 'sarman':
        this.playTone({ type: 'triangle', freq: 165, endFreq: 95, duration: 0.13, gain: 0.17, filterFreq: 700 });
        break;
      case 'ankara':
        this.playTone({ type: 'sine', freq: 587.33, endFreq: 880, duration: 0.18, gain: 0.1 });
        this.playTone({ type: 'triangle', freq: 880, duration: 0.16, gain: 0.07, delay: 0.04, filterFreq: 2200 });
        break;
      case 'van':
        this.playTone({ type: 'triangle', freq: 920, endFreq: 520, duration: 0.08, gain: 0.11, filterFreq: 2600 });
        this.playNoise({ duration: 0.04, gain: 0.06, filterType: 'highpass', freq: 1800, q: 1.4 });
        break;
      case 'calico':
        this.playTone({ type: 'sine', freq: 310, endFreq: 460, duration: 0.1, gain: 0.1 });
        this.playNoise({ duration: 0.07, gain: 0.08, filterType: 'bandpass', freq: 950, q: 1.6 });
        break;
      case 'boz':
        this.playTone({ type: 'sawtooth', freq: 980, endFreq: 280, duration: 0.09, gain: 0.11, filterFreq: 2400 });
        this.playNoise({ duration: 0.065, gain: 0.11, filterType: 'bandpass', freq: 2200, endFreq: 900, q: 2.2 });
        break;
      default:
        break;
    }
  }

  playMortarImpact() {
    if (!this.canTrigger('mortar_hit', 75)) return;
    this.playTone({ type: 'sine', freq: 135, endFreq: 46, duration: 0.22, gain: 0.28 });
    this.playNoise({ duration: 0.15, gain: 0.16, filterType: 'lowpass', freq: 480, endFreq: 140, q: 0.9 });
  }

  playBossRoar() {
    if (!this.canTrigger('boss_roar', 800)) return;
    this.playTone({ type: 'sawtooth', freq: 145, endFreq: 78, duration: 0.36, gain: 0.18, filterFreq: 520 });
  }

  playHit(isArmored = false) {
    if (!this.canTrigger(isArmored ? 'hit_armor' : 'hit_soft', 42)) return;
    if (isArmored) {
      this.playTone({ type: 'triangle', freq: 720, endFreq: 460, duration: 0.042, gain: 0.08, filterFreq: 1900 });
    } else {
      this.playTone({ type: 'sine', freq: 290, endFreq: 155, duration: 0.042, gain: 0.09 });
    }
  }

  playPestDefeat(isBoss = false) {
    if (!this.canTrigger(isBoss ? 'boss_die' : 'pest_die', isBoss ? 120 : 45)) return;
    if (isBoss) {
      this.playTone({ type: 'sawtooth', freq: 170, endFreq: 52, duration: 0.38, gain: 0.22, filterFreq: 580 });
      this.playNoise({ duration: 0.3, gain: 0.2, filterType: 'lowpass', freq: 620, endFreq: 150, q: 1.1 });
      this.playReward(true);
    } else {
      const pitchJitter = 0.92 + Math.random() * 0.18;
      this.playTone({
        type: 'sine',
        freq: 380 * pitchJitter,
        endFreq: 620 * pitchJitter,
        duration: 0.065,
        gain: 0.1,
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
      this.playTone({ type: 'sawtooth', freq: 196, duration: 0.28, gain: 0.16, filterFreq: 900 });
      this.playTone({ type: 'sawtooth', freq: 293.66, duration: 0.42, gain: 0.18, delay: 0.16, filterFreq: 1100 });
    } else {
      this.playTone({ type: 'triangle', freq: 392, duration: 0.18, gain: 0.15, filterFreq: 1600 });
      this.playTone({ type: 'triangle', freq: 587.33, duration: 0.28, gain: 0.17, delay: 0.12, filterFreq: 1900 });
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
