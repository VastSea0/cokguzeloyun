import { MAPS } from '../data/maps.js';
import { PEST_TYPES } from '../data/pests.js';
import { DIFFICULTIES, buildWavesForStage, createEndlessWave } from '../data/waves.js';

/**
 * 10 Bölümün 16–25 dalgalık akışını, çoklu giriş kolu dağıtımını ve zorluk çarpanlarını yönetir.
 */
export class WaveManager {
  constructor() {
    this.difficulty = DIFFICULTIES.normal;
    this.stageConfig = MAPS.stage1;
    this.stageWaves = buildWavesForStage(this.stageConfig);
    this.maxCampaignWave = this.stageWaves.length;
    this.laneCount = 1;
    this.reset();
  }

  configureStage(stageConfig) {
    this.stageConfig = stageConfig;
    this.stageWaves = buildWavesForStage(stageConfig);
    this.maxCampaignWave = this.stageWaves.length;
    this.laneCount = (stageConfig.paths && stageConfig.paths.length) || 1;
  }

  setDifficulty(diffId) {
    if (DIFFICULTIES[diffId]) {
      this.difficulty = DIFFICULTIES[diffId];
    }
  }

  reset() {
    this.currentWaveNumber = 1;
    this.endlessMode = false;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.spawnQueue = [];
    this.spawnCursor = 0;
    this.activeWaveConfig = this.stageWaves[0];
  }

  getWaveConfig(waveNumber) {
    if (waveNumber <= this.stageWaves.length) {
      return this.stageWaves[waveNumber - 1];
    }
    return createEndlessWave(waveNumber, this.maxCampaignWave);
  }

  getUpcomingWaveConfig() {
    return this.getWaveConfig(this.currentWaveNumber);
  }

  getWavePreviewSummary(waveConfig = this.getUpcomingWaveConfig()) {
    const counts = new Map();
    for (const group of waveConfig.groups) {
      counts.set(group.type, (counts.get(group.type) || 0) + group.count);
    }

    const items = [];
    for (const [typeId, totalCount] of counts.entries()) {
      const pestConfig = PEST_TYPES[typeId];
      if (pestConfig) {
        items.push({ pestConfig, totalCount });
      }
    }
    return items;
  }

  startNextWave() {
    if (this.waveActive) return null;

    const waveConfig = this.getWaveConfig(this.currentWaveNumber);
    this.activeWaveConfig = waveConfig;
    this.waveActive = true;
    this.waveElapsed = 0;
    this.spawnCursor = 0;
    this.spawnQueue = [];

    let timeline = 0;
    let hasBoss = false;
    let laneCounter = 0;

    for (const group of waveConfig.groups) {
      timeline += group.delay || 0;
      const pestDef = PEST_TYPES[group.type];
      if (pestDef && pestDef.isBoss) hasBoss = true;

      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({
          spawnAt: timeline + i * group.interval,
          typeId: group.type,
          hpScale: (group.hpScale || 1) * this.difficulty.hpMult,
          speedScale: this.difficulty.speedMult,
          laneIndex: laneCounter % this.laneCount,
        });
        laneCounter++;
      }
      // İleri dalgalarda gruplar kısmen üst üste binerek gerçek baskı oluşturur
      timeline += group.count * group.interval * 0.72;
    }

    this.spawnQueue.sort((a, b) => a.spawnAt - b.spawnAt);

    return {
      waveConfig,
      hasBoss,
    };
  }

  update(dt, onSpawnPest) {
    if (!this.waveActive) return;

    this.waveElapsed += dt;
    while (
      this.spawnCursor < this.spawnQueue.length &&
      this.spawnQueue[this.spawnCursor].spawnAt <= this.waveElapsed
    ) {
      const entry = this.spawnQueue[this.spawnCursor++];
      const typeConfig = PEST_TYPES[entry.typeId];
      if (typeConfig) {
        onSpawnPest(typeConfig, entry.hpScale, entry.speedScale, entry.laneIndex);
      }
    }
  }

  isSpawningComplete() {
    return this.waveActive && this.spawnCursor >= this.spawnQueue.length;
  }

  completeCurrentWave() {
    this.waveActive = false;
    const finishedWave = this.activeWaveConfig;
    const reachedCampaignVictory =
      !this.endlessMode && this.currentWaveNumber >= this.maxCampaignWave;

    if (!reachedCampaignVictory) {
      this.currentWaveNumber += 1;
    }

    return {
      finishedWave,
      clearBonus: finishedWave.clearBonus,
      reachedCampaignVictory,
    };
  }

  enableEndlessMode() {
    this.endlessMode = true;
    this.currentWaveNumber = this.maxCampaignWave + 1;
    this.waveActive = false;
  }
}
