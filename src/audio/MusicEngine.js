/**
 * 8-Bit Flash Player & Retro Konsol Tarzı Prosedürel Müzik Motoru (Web Audio API):
 * Harici ses dosyası kullanmadan 4 eşzamanlı kanal sentezler:
 *   1. Lead (Yumuşatılmış Square Dalga + Hafif Vibrato)
 *   2. Arpej / Armoni (Hızlı 8-bit Akor Kırılımları)
 *   3. Bas (Tok Triangle Yürüyüş Bası)
 *   4. Ritim (8-Bit Pitched Kick, Gürültü Trampet ve Hi-Hat)
 *
 * 4 Özgün Parça içerir:
 *   - 'menu'  : Neşeli ve kahramanca Flash oyun karşılama teması (120 BPM)
 *   - 'garden': Güneşli Bahçe taktik savunma teması (128 BPM)
 *   - 'siege' : Alacakaranlık Avlu & Sonbahar Kileri tempolu kuşatma teması (136 BPM)
 *   - 'boss'  : Yüksek gerilimli Boss savaşı chiptune teması (148 BPM)
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 64 adımlık (4 ölçü x 16 onaltılık nota) 4 özgün retro parça (A + B cümleli)
const TRACKS = {
  menu: {
    bpm: 120,
    // C Majör / A Minör sıcak Flash oyun tema melodisi
    lead: [
      72, 0, 76, 0, 79, 0, 84, -1, 83, 0, 79, 0, 76, -1, 72, 0,
      74, 0, 77, 0, 81, 0, 79, -1, 76, 0, 74, 0, 72, -1, 0, 0,
      76, 0, 79, 0, 81, 0, 84, -1, 86, 0, 84, 0, 81, 0, 79, 0,
      77, 0, 79, 0, 76, 0, 72, 0, 74, -1, 79, -1, 72, -1, 0, 0,
    ],
    // Her 16'lık adımda kırılan 4 ölçülük akor dizisi (C - Dm/G - Am/F - F/G/C)
    chords: [
      [60, 64, 67],
      [62, 65, 69],
      [57, 60, 64],
      [55, 59, 62],
    ],
    bass: [
      48, 0, 48, 0, 55, 0, 48, 0, 52, 0, 55, 0, 48, 0, 55, 0,
      50, 0, 50, 0, 57, 0, 50, 0, 43, 0, 47, 0, 50, 0, 55, 0,
      45, 0, 45, 0, 52, 0, 45, 0, 41, 0, 45, 0, 48, 0, 53, 0,
      43, 0, 43, 0, 50, 0, 47, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    drums:
      'K.H.S.H.K.K.S.H.' +
      'K.H.S.H.K.H.S.O.' +
      'K.H.S.H.K.K.S.H.' +
      'K.H.S.K.S.H.K.O.',
  },

  garden: {
    bpm: 128,
    // E Minör / G Majör enerjik kule savunma melodisi
    lead: [
      76, 0, 79, 76, 83, 0, 79, 0, 78, 0, 76, 0, 74, -1, 71, 0,
      72, 0, 76, 0, 79, -1, 78, 76, 74, 0, 71, 0, 76, -1, 0, 0,
      83, 0, 86, 0, 88, -1, 86, 83, 81, 0, 79, 0, 78, 0, 74, 0,
      76, 0, 79, 0, 81, 0, 78, 0, 79, 76, 74, 71, 76, -1, 0, 0,
    ],
    chords: [
      [64, 67, 71],
      [60, 64, 67],
      [62, 67, 71],
      [62, 66, 69],
    ],
    bass: [
      40, 0, 52, 0, 40, 0, 52, 0, 43, 0, 55, 0, 42, 0, 50, 0,
      48, 0, 60, 0, 48, 0, 55, 0, 47, 0, 59, 0, 40, 0, 52, 0,
      40, 0, 52, 0, 43, 0, 55, 0, 45, 0, 57, 0, 42, 0, 54, 0,
      48, 0, 55, 0, 45, 0, 52, 0, 47, 0, 47, 0, 40, 0, 52, 0,
    ],
    drums:
      'K.H.S.H.K.H.S.H.' +
      'K.K.S.H.K.H.S.O.' +
      'K.H.S.H.K.K.S.H.' +
      'K.H.S.K.S.S.K.O.',
  },

  siege: {
    bpm: 136,
    // D Minör sürükleyici çok cepheli kuşatma teması (Flash TD klasiği!)
    lead: [
      74, 0, 77, 81, 86, -1, 84, 81, 82, 0, 79, 74, 77, -1, 76, 0,
      74, 0, 76, 77, 79, 0, 81, 0, 76, -1, 73, 0, 74, -1, 0, 0,
      86, 0, 88, 89, 88, 0, 86, 84, 82, 0, 84, 86, 81, -1, 77, 0,
      79, 0, 82, 79, 76, 0, 81, 76, 74, 77, 81, 85, 86, -1, 0, 0,
    ],
    chords: [
      [62, 65, 69],
      [58, 62, 65],
      [60, 64, 67],
      [57, 61, 64],
    ],
    bass: [
      38, 50, 38, 50, 38, 50, 45, 50, 46, 58, 46, 58, 41, 53, 41, 53,
      48, 60, 48, 60, 48, 55, 48, 60, 45, 57, 45, 57, 38, 50, 45, 50,
      38, 50, 38, 50, 41, 53, 45, 57, 46, 58, 46, 58, 41, 53, 45, 57,
      43, 55, 43, 55, 45, 57, 49, 57, 38, 50, 45, 49, 50, 0, 38, 0,
    ],
    drums:
      'K.H.S.H.K.K.S.H.' +
      'K.H.S.K.K.H.S.O.' +
      'K.K.S.H.K.K.S.H.' +
      'K.H.S.K.S.K.S.O.',
  },

  boss: {
    bpm: 148,
    // A Harmonik Minör destansı 8-bit Boss savaşı teması
    lead: [
      81, 76, 81, 84, 83, 76, 80, 76, 81, 0, 88, -1, 86, 84, 83, 81,
      80, 76, 80, 83, 84, 81, 76, 72, 74, 77, 80, 83, 81, -1, 0, 0,
      88, 0, 88, 89, 88, 86, 84, 83, 84, 0, 81, -1, 79, 81, 83, 84,
      86, 83, 80, 77, 76, 80, 83, 86, 88, 84, 81, 80, 81, -1, 0, 0,
    ],
    chords: [
      [57, 60, 64],
      [56, 59, 64],
      [53, 57, 60],
      [52, 56, 59],
    ],
    bass: [
      33, 45, 33, 45, 32, 44, 32, 44, 33, 45, 33, 45, 36, 48, 35, 47,
      32, 44, 32, 44, 33, 45, 33, 45, 38, 50, 32, 44, 33, 45, 33, 0,
      33, 45, 33, 45, 35, 47, 36, 48, 33, 45, 33, 45, 31, 43, 31, 43,
      29, 41, 29, 41, 32, 44, 32, 44, 33, 45, 40, 44, 45, 0, 33, 0,
    ],
    drums:
      'K.H.S.K.K.H.S.H.' +
      'K.K.S.H.K.S.S.O.' +
      'K.H.S.K.K.K.S.H.' +
      'K.S.K.S.K.S.O.O.',
  },
};

export class MusicEngine {
  constructor(soundEngine) {
    this.sound = soundEngine;
    this.musicGain = null;
    this.muffleFilter = null;

    this.enabled = true;
    this.musicVolume = 0.52;

    this.currentTrackKey = 'menu';
    this.intensity = 'full'; // 'calm' (dalga arası) | 'full' (aktif savaş / menü)
    this.muffled = false; // duraklatma ekranında boğuk filtre

    this.stepIndex = 0;
    this.nextNoteTime = 0;
    this.scheduledCount = 0;
  }

  ensureNodes() {
    const ctx = this.sound.ctx;
    if (!ctx || !this.sound.masterGain) return false;

    if (!this.musicGain) {
      this.muffleFilter = ctx.createBiquadFilter();
      this.muffleFilter.type = 'lowpass';
      this.muffleFilter.frequency.value = this.muffled ? 680 : 4800;
      this.muffleFilter.Q.value = 0.7;

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.enabled ? this.musicVolume : 0;

      this.muffleFilter.connect(this.musicGain);
      this.musicGain.connect(this.sound.masterGain);
    }

    return true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.musicGain && this.sound.ctx) {
      const target = this.enabled ? this.musicVolume : 0;
      this.musicGain.gain.setTargetAtTime(target, this.sound.ctx.currentTime, 0.04);
    }
    if (this.enabled && this.sound.ctx) {
      this.nextNoteTime = Math.max(this.nextNoteTime, this.sound.ctx.currentTime + 0.03);
    }
  }

  setVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.sound.ctx && this.enabled) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.sound.ctx.currentTime, 0.03);
    }
  }

  setState({ track, intensity, muffled } = {}) {
    if (track && TRACKS[track] && track !== this.currentTrackKey) {
      this.currentTrackKey = track;
      this.stepIndex = 0;
      if (this.sound.ctx) {
        this.nextNoteTime = this.sound.ctx.currentTime + 0.04;
      }
    }

    if (intensity && intensity !== this.intensity) {
      this.intensity = intensity;
    }

    if (typeof muffled === 'boolean' && muffled !== this.muffled) {
      this.muffled = muffled;
      if (this.muffleFilter && this.sound.ctx) {
        this.muffleFilter.frequency.setTargetAtTime(
          this.muffled ? 640 : 4800,
          this.sound.ctx.currentTime,
          0.06
        );
      }
    }
  }

  /**
   * Oyun döngüsünden her kare çağrılır; Web Audio hassas saatine göre 150ms ilerisini planlar.
   */
  update() {
    if (!this.enabled || this.sound.muted) return;
    if (!this.sound.ctx || this.sound.ctx.state !== 'running') return;
    if (!this.ensureNodes()) return;

    const now = this.sound.ctx.currentTime;
    if (this.nextNoteTime < now - 0.1) {
      this.nextNoteTime = now + 0.025;
    }

    const lookahead = 0.15;
    while (this.nextNoteTime < now + lookahead) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime);
      const track = TRACKS[this.currentTrackKey] || TRACKS.menu;
      const stepDuration = 60 / track.bpm / 4; // 16'lık nota süresi
      this.nextNoteTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  scheduleStep(step, time) {
    const track = TRACKS[this.currentTrackKey] || TRACKS.menu;
    const stepDur = 60 / track.bpm / 4;
    const isCalm = this.intensity === 'calm' && this.currentTrackKey !== 'menu';

    // 1. KANAL: 8-Bit Square Lead Melodi (uzatmalı -1 adımlarını hesaplar)
    const leadNote = track.lead[step];
    if (leadNote > 0) {
      let holdSteps = 1;
      while (step + holdSteps < 64 && track.lead[step + holdSteps] === -1) {
        holdSteps++;
      }
      this.playChipOsc({
        type: 'square',
        freq: midiToFreq(leadNote),
        time,
        duration: stepDur * holdSteps * 0.88,
        gain: isCalm ? 0.055 : 0.088,
        vibrato: holdSteps >= 2,
        cutoff: isCalm ? 1500 : 2400,
      });
    }

    // 2. KANAL: Hızlı Flash/NES Chiptune Akor Arpeji
    const chordIdx = Math.floor(step / 16) % track.chords.length;
    const chord = track.chords[chordIdx];
    if (chord && (!isCalm || step % 2 === 0)) {
      const arpNote = chord[step % chord.length];
      this.playChipOsc({
        type: 'square',
        freq: midiToFreq(arpNote),
        time,
        duration: stepDur * 0.72,
        gain: isCalm ? 0.024 : 0.036,
        vibrato: false,
        cutoff: 1650,
      });
    }

    // 3. KANAL: Tok Triangle Bas Hattı
    const bassNote = track.bass[step];
    if (bassNote > 0) {
      this.playChipOsc({
        type: 'triangle',
        freq: midiToFreq(bassNote),
        time,
        duration: stepDur * 1.45,
        gain: isCalm ? 0.11 : 0.145,
        vibrato: false,
        cutoff: 900,
      });
    }

    // 4. KANAL: 8-Bit Gürültü & Pitched Kick Davul Seti
    const drumChar = track.drums[step] || '.';
    if (drumChar !== '.' && (!isCalm || drumChar === 'K' || drumChar === 'H')) {
      this.playChipDrum(drumChar, time, isCalm);
    }

    this.scheduledCount++;
  }

  playChipOsc({ type, freq, time, duration, gain, vibrato, cutoff }) {
    const ctx = this.sound.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    if (vibrato && typeof ctx.createOscillator === 'function') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(6.2, time);
      lfoGain.gain.setValueAtTime(freq * 0.011, time);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(time + duration + 0.02);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.006);
    env.gain.setValueAtTime(gain * 0.78, time + Math.min(0.03, duration * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.muffleFilter);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  playChipDrum(kind, time, isCalm) {
    const ctx = this.sound.ctx;
    const scale = isCalm ? 0.5 : 1.0;

    if (kind === 'K') {
      // Klasik 8-bit frekans düşüşlü kick
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.085);

      env.gain.setValueAtTime(0.16 * scale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

      osc.connect(env);
      env.connect(this.muffleFilter);
      osc.start(time);
      osc.stop(time + 0.1);
      return;
    }

    if (!this.sound.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.sound.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (kind === 'S') {
      // 8-bit gürültü trampet + kısa gövde vuruşu
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, time);
      filter.Q.setValueAtTime(1.1, time);
      const dur = 0.085;
      env.gain.setValueAtTime(0.095 * scale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.muffleFilter);
      src.start(time);
      src.stop(time + dur + 0.01);
    } else {
      // Kapalı ('H') veya Açık ('O') 8-bit hi-hat
      const dur = kind === 'O' ? 0.095 : 0.032;
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4200, time);
      env.gain.setValueAtTime((kind === 'O' ? 0.045 : 0.032) * scale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.muffleFilter);
      src.start(time);
      src.stop(time + dur + 0.01);
    }
  }
}
