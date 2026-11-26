import { CAT_ORDER, CAT_TYPES } from '../data/cats.js';
import { SoundEngine } from '../audio/SoundEngine.js';
import { Cat } from '../entities/Cat.js';
import { Pest } from '../entities/Pest.js';
import { drawCatPortrait } from '../render/CatSprites.js';
import { EffectsManager } from '../render/Effects.js';
import { drawPestPortrait } from '../render/PestSprites.js';
import { Renderer, drawEnvPreviewTile } from '../render/Renderer.js';
import {
  renderAllStaticHudIcons,
  renderAudioIcon,
  renderBotanicalBackdrop,
  renderCatStatIcon,
  renderCostFishIcon,
  renderEndEmblem,
  renderPauseIcon,
} from '../render/UIIcons.js';
import { Economy } from './Economy.js';
import { Grid, TILE_TYPES } from './Grid.js';
import { WaveManager } from './WaveManager.js';

const ENV_GUIDE_ITEMS = [
  {
    kind: 'path',
    title: 'Taş Patika',
    desc: 'Haşerelerin izlediği yürüyüş rotası. Üzerine kedi yerleştirilemez; viraj kenarlarını tut!',
  },
  {
    kind: 'home',
    title: 'Kiler Verandası',
    desc: 'Süt ve mama kaselerinin bulunduğu hedef nokta. Ulaşan her haşere kiler canını azaltır.',
  },
  {
    kind: 'pond',
    title: 'Nilüfer Havuzu',
    desc: 'Doğal bahçe süs havuzu. Yerleşime kapalıdır ancak mermiler ve bakışlar üzerinden geçer.',
  },
  {
    kind: 'flowerbed',
    title: 'Çiçek Tarhı',
    desc: 'Ahşap kasalı bahçe çiçekleri. Bu kareye kedi konulamaz, çevresindeki çimler açıktır.',
  },
  {
    kind: 'stump',
    title: 'Ağaç Kütüğü',
    desc: 'Eski bahçe kütüğü. Yerleşime kapalı doğal engel.',
  },
];

/**
 * Ana oyun denetleyicisi: simülasyon adımları, çarpışma çözümlemesi ve HUD etkileşimlerini koordine eder.
 */
export class Game {
  constructor() {
    this.grid = new Grid(12, 8, 80);
    this.sound = new SoundEngine();
    this.effects = new EffectsManager();
    this.waveManager = new WaveManager();
    this.economy = new Economy({
      initialFood: 160,
      initialLives: 20,
      onChange: () => this.syncHudEconomy(),
    });

    this.cats = [];
    this.pests = [];
    this.projectiles = [];

    this.placingCatConfig = null;
    this.selectedCat = null;
    this.hoveredCell = null;
    this.hoveringUpgradeBtn = false;
    this.activeSidebarTab = 'cats'; // 'cats' | 'env'

    this.speedMultiplier = 1;
    this.paused = false;
    this.status = 'playing'; // 'playing' | 'victory' | 'gameover'

    this.bannerTimeout = null;
    this.toastTimeout = null;

    this.dom = this.collectDomRefs();
    this.renderer = new Renderer(this.dom.canvas, this.grid);

    renderBotanicalBackdrop(this.dom.backdropCanvas);
    renderAllStaticHudIcons(this.dom, { paused: this.paused, muted: this.sound.muted });
    this.updateVolumeSliderFill();

    this.buildCatRosterUI();
    this.buildEnvGuideUI();
    this.bindEvents();
    this.syncFullHud();
  }

  collectDomRefs() {
    return {
      backdropCanvas: document.getElementById('backdropCanvas'),
      canvas: document.getElementById('gameCanvas'),

      pennantCanvas: document.getElementById('pennantCanvas'),
      brandEmblem: document.getElementById('brandEmblem'),
      iconLives: document.getElementById('iconLives'),
      iconFood: document.getElementById('iconFood'),
      iconWave: document.getElementById('iconWave'),
      iconStartWave: document.getElementById('iconStartWave'),
      iconPause: document.getElementById('iconPause'),
      iconRestart: document.getElementById('iconRestart'),
      iconAudio: document.getElementById('iconAudio'),
      iconTabCats: document.getElementById('iconTabCats'),
      iconTabEnv: document.getElementById('iconTabEnv'),
      iconIntelFlag: document.getElementById('iconIntelFlag'),
      iconMouseLeft: document.getElementById('iconMouseLeft'),
      iconMouseRight: document.getElementById('iconMouseRight'),
      iconTips: document.getElementById('iconTips'),

      waveTitleLabel: document.getElementById('waveTitleLabel'),
      livesValue: document.getElementById('livesValue'),
      foodValue: document.getElementById('foodValue'),
      waveValue: document.getElementById('waveValue'),

      startWaveBtn: document.getElementById('startWaveBtn'),
      startWaveBtnText: document.getElementById('startWaveBtnText'),
      speedBtn: document.getElementById('speedBtn'),
      speedLabel: document.getElementById('speedLabel'),
      pauseBtn: document.getElementById('pauseBtn'),
      pauseLabel: document.getElementById('pauseLabel'),
      restartBtn: document.getElementById('restartBtn'),
      muteBtn: document.getElementById('muteBtn'),
      volumeSlider: document.getElementById('volumeSlider'),

      waveBanner: document.getElementById('waveBanner'),
      waveBannerTitle: document.getElementById('waveBannerTitle'),
      waveBannerSub: document.getElementById('waveBannerSub'),
      statusToast: document.getElementById('statusToast'),

      pauseOverlay: document.getElementById('pauseOverlay'),
      resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),

      tipsBtn: document.getElementById('tipsBtn'),
      tipsOverlay: document.getElementById('tipsOverlay'),
      closeTipsBtn: document.getElementById('closeTipsBtn'),

      endOverlay: document.getElementById('endOverlay'),
      endEmblemCanvas: document.getElementById('endEmblemCanvas'),
      endTitle: document.getElementById('endTitle'),
      endMessage: document.getElementById('endMessage'),
      endStatWave: document.getElementById('endStatWave'),
      endStatKills: document.getElementById('endStatKills'),
      endStatLives: document.getElementById('endStatLives'),
      endRestartBtn: document.getElementById('endRestartBtn'),
      endlessBtn: document.getElementById('endlessBtn'),

      tabCatsBtn: document.getElementById('tabCatsBtn'),
      tabEnvBtn: document.getElementById('tabEnvBtn'),
      catRoster: document.getElementById('catRoster'),
      envGuideList: document.getElementById('envGuideList'),
      placementHint: document.getElementById('placementHint'),

      waveIntelView: document.getElementById('waveIntelView'),
      intelHeading: document.getElementById('intelHeading'),
      waveRewardTag: document.getElementById('waveRewardTag'),
      intelDescription: document.getElementById('intelDescription'),
      pestPreviewList: document.getElementById('pestPreviewList'),

      placementPreviewView: document.getElementById('placementPreviewView'),
      previewCatName: document.getElementById('previewCatName'),
      previewCatRole: document.getElementById('previewCatRole'),
      previewCatDesc: document.getElementById('previewCatDesc'),
      previewStatGrid: document.getElementById('previewStatGrid'),
      cancelPlacementBtn: document.getElementById('cancelPlacementBtn'),

      catInspectorView: document.getElementById('catInspectorView'),
      inspectorPortrait: document.getElementById('inspectorPortrait'),
      inspCatName: document.getElementById('inspCatName'),
      inspLevelBadge: document.getElementById('inspLevelBadge'),
      inspCatRole: document.getElementById('inspCatRole'),
      inspStatGrid: document.getElementById('inspStatGrid'),
      priorityPills: document.getElementById('priorityPills'),
      closeInspectorBtn: document.getElementById('closeInspectorBtn'),
      upgradeCatBtn: document.getElementById('upgradeCatBtn'),
      upgradeBtnTitle: document.getElementById('upgradeBtnTitle'),
      upgradeBtnCost: document.getElementById('upgradeBtnCost'),
      sellCatBtn: document.getElementById('sellCatBtn'),
      sellBtnValue: document.getElementById('sellBtnValue'),
    };
  }

  buildCatRosterUI() {
    this.dom.catRoster.innerHTML = '';
    this.rosterButtons = new Map();

    for (const id of CAT_ORDER) {
      const cfg = CAT_TYPES[id];
      const lv1 = cfg.levels[0];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-slot';
      btn.dataset.catId = id;
      btn.setAttribute('role', 'option');

      const portrait = document.createElement('canvas');
      portrait.className = 'cat-slot-portrait';
      portrait.width = 52;
      portrait.height = 52;
      drawCatPortrait(portrait.getContext('2d'), cfg, 1, 52, 52);

      const info = document.createElement('div');
      info.className = 'cat-slot-info';

      const topRow = document.createElement('div');
      topRow.className = 'cat-slot-top';
      topRow.innerHTML = `
        <span class="cat-slot-name">${cfg.name}</span>
        <span class="cat-slot-badge">[${cfg.key}]</span>
      `;

      const roleSpan = document.createElement('span');
      roleSpan.className = 'cat-slot-role';
      roleSpan.textContent = cfg.role;

      const statsRow = document.createElement('div');
      statsRow.className = 'cat-slot-stats';

      const dmgIcon = document.createElement('canvas');
      renderCatStatIcon(dmgIcon, 'damage');
      const dmgStat = document.createElement('span');
      dmgStat.className = 'mini-stat';
      dmgStat.append(dmgIcon, document.createTextNode(`Hasar ${lv1.damage}`));

      const rngIcon = document.createElement('canvas');
      renderCatStatIcon(rngIcon, 'range');
      const rngStat = document.createElement('span');
      rngStat.className = 'mini-stat';
      rngStat.append(rngIcon, document.createTextNode(`Menzil ${lv1.range} kr`));

      statsRow.append(dmgStat, rngStat);
      info.append(topRow, roleSpan, statsRow);

      const costPill = document.createElement('div');
      costPill.className = 'cat-cost-pill';
      const fishIcon = document.createElement('canvas');
      renderCostFishIcon(fishIcon);
      const costNum = document.createElement('strong');
      costNum.textContent = String(cfg.cost);
      costPill.append(fishIcon, costNum);

      btn.append(portrait, info, costPill);
      btn.addEventListener('click', () => {
        this.sound.ensureContext();
        this.togglePlacementSelection(id);
      });

      this.dom.catRoster.appendChild(btn);
      this.rosterButtons.set(id, btn);
    }
  }

  buildEnvGuideUI() {
    this.dom.envGuideList.innerHTML = '';
    for (const item of ENV_GUIDE_ITEMS) {
      const row = document.createElement('div');
      row.className = 'env-item';

      const tileCanvas = document.createElement('canvas');
      drawEnvPreviewTile(tileCanvas, item.kind);

      const textCol = document.createElement('div');
      textCol.innerHTML = `<strong>${item.title}</strong><span>${item.desc}</span>`;

      row.append(tileCanvas, textCol);
      this.dom.envGuideList.appendChild(row);
    }
  }

  switchSidebarTab(tabName) {
    this.activeSidebarTab = tabName;
    const isCats = tabName === 'cats';

    this.dom.tabCatsBtn.classList.toggle('is-active', isCats);
    this.dom.tabCatsBtn.setAttribute('aria-selected', String(isCats));
    this.dom.tabEnvBtn.classList.toggle('is-active', !isCats);
    this.dom.tabEnvBtn.setAttribute('aria-selected', String(!isCats));

    this.dom.catRoster.hidden = !isCats;
    this.dom.envGuideList.hidden = isCats;

    if (!isCats) {
      this.dom.placementHint.textContent = 'Bahçe zemini ve engeller';
    } else {
      this.syncRosterSelection();
    }
  }

  updateVolumeSliderFill() {
    const pct = this.sound.muted ? 0 : Math.round(this.sound.volume * 100);
    this.dom.volumeSlider.style.setProperty('--vol-pct', `${pct}%`);
  }

  bindEvents() {
    const { canvas } = this.dom;

    canvas.addEventListener('pointermove', (e) => {
      this.hoveredCell = this.grid.screenToCell(e.clientX, e.clientY, canvas);
    });

    canvas.addEventListener('pointerleave', () => {
      this.hoveredCell = null;
    });

    canvas.addEventListener('pointerdown', (e) => {
      this.sound.ensureContext();
      if (e.button === 2) {
        this.cancelSelection();
        return;
      }
      if (e.button !== 0 || this.status !== 'playing') return;

      const cell = this.grid.screenToCell(e.clientX, e.clientY, canvas);
      if (!cell) return;
      this.hoveredCell = cell;
      this.handleGridClick(cell.col, cell.row);
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancelSelection();
    });

    this.dom.tabCatsBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.switchSidebarTab('cats');
    });

    this.dom.tabEnvBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.switchSidebarTab('env');
    });

    this.dom.startWaveBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.startWave();
    });

    this.dom.speedBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.toggleSpeed();
    });

    this.dom.pauseBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.togglePause();
    });

    this.dom.resumeOverlayBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      if (this.paused) this.togglePause();
    });

    this.dom.tipsBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.dom.tipsOverlay.hidden = !this.dom.tipsOverlay.hidden;
    });

    this.dom.closeTipsBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.dom.tipsOverlay.hidden = true;
    });

    this.dom.restartBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.restartGame();
    });

    this.dom.endRestartBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.restartGame();
    });

    this.dom.endlessBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.continueEndless();
    });

    this.dom.muteBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      const muted = this.sound.toggleMute();
      this.dom.muteBtn.setAttribute('aria-pressed', String(muted));
      renderAudioIcon(this.dom.iconAudio, muted);
      this.updateVolumeSliderFill();
      if (!muted) this.sound.playUiClick();
    });

    this.dom.volumeSlider.addEventListener('input', (e) => {
      this.sound.ensureContext();
      const val = Number(e.target.value) / 100;
      this.sound.setVolume(val);
      if (val > 0 && this.sound.muted) {
        this.sound.setMuted(false);
        this.dom.muteBtn.setAttribute('aria-pressed', 'false');
        renderAudioIcon(this.dom.iconAudio, false);
      }
      this.updateVolumeSliderFill();
    });

    this.dom.cancelPlacementBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.cancelSelection();
    });

    this.dom.closeInspectorBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.selectedCat = null;
      this.syncContextSidebar();
    });

    this.dom.priorityPills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-priority]');
      if (!btn || !this.selectedCat) return;
      this.sound.playUiClick();
      this.selectedCat.priority = btn.dataset.priority;
      this.syncContextSidebar();
    });

    this.dom.upgradeCatBtn.addEventListener('pointerenter', () => {
      this.hoveringUpgradeBtn = true;
      if (this.selectedCat) this.renderInspectorStats(this.selectedCat);
    });

    this.dom.upgradeCatBtn.addEventListener('pointerleave', () => {
      this.hoveringUpgradeBtn = false;
      if (this.selectedCat) this.renderInspectorStats(this.selectedCat);
    });

    this.dom.upgradeCatBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.upgradeSelectedCat();
    });

    this.dom.sellCatBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sellSelectedCat();
    });

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('resize', () => {
      renderBotanicalBackdrop(this.dom.backdropCanvas);
      renderAllStaticHudIcons(this.dom, { paused: this.paused, muted: this.sound.muted });
    });
  }

  handleKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    if (e.key === 'Escape') {
      if (!this.dom.tipsOverlay.hidden) {
        this.dom.tipsOverlay.hidden = true;
        return;
      }
      this.cancelSelection();
      return;
    }

    if (e.key >= '1' && e.key <= '4') {
      const id = CAT_ORDER[Number(e.key) - 1];
      if (id) {
        this.sound.ensureContext();
        if (this.activeSidebarTab !== 'cats') this.switchSidebarTab('cats');
        this.togglePlacementSelection(id);
      }
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      this.sound.ensureContext();
      this.dom.tipsOverlay.hidden = true;
      if (!this.waveManager.waveActive && this.status === 'playing' && !this.paused) {
        this.startWave();
      } else if (this.status === 'playing') {
        this.togglePause();
      }
      return;
    }

    if ((e.key === 'e' || e.key === 'E' || e.key === 'u' || e.key === 'U') && this.selectedCat) {
      this.sound.ensureContext();
      this.upgradeSelectedCat();
      return;
    }

    if ((e.key === 's' || e.key === 'S' || e.key === 'Backspace') && this.selectedCat) {
      e.preventDefault();
      this.sound.ensureContext();
      this.sellSelectedCat();
    }
  }

  togglePlacementSelection(catId) {
    if (this.status !== 'playing') return;
    const cfg = CAT_TYPES[catId];
    if (!cfg) return;

    if (this.placingCatConfig && this.placingCatConfig.id === catId) {
      this.placingCatConfig = null;
      this.sound.playUiClick();
    } else {
      if (!this.economy.canAfford(cfg.cost)) {
        this.sound.playInvalid();
        this.showToast(`${cfg.name} için yeterli Mama yok (${cfg.cost} Mama gerekli).`);
        return;
      }
      this.placingCatConfig = cfg;
      this.selectedCat = null;
      this.sound.playUiClick();
    }

    this.syncRosterSelection();
    this.syncContextSidebar();
  }

  cancelSelection() {
    if (this.placingCatConfig || this.selectedCat) {
      this.placingCatConfig = null;
      this.selectedCat = null;
      this.syncRosterSelection();
      this.syncContextSidebar();
    }
  }

  handleGridClick(col, row) {
    const tile = this.grid.getTile(col, row);
    if (!tile) return;

    if (tile.cat && !this.placingCatConfig) {
      this.sound.playUiClick();
      this.selectedCat = tile.cat;
      this.syncContextSidebar();
      return;
    }

    if (this.placingCatConfig) {
      if (tile.cat) {
        this.placingCatConfig = null;
        this.selectedCat = tile.cat;
        this.sound.playUiClick();
        this.syncRosterSelection();
        this.syncContextSidebar();
        return;
      }

      if (!this.grid.canPlaceAt(col, row)) {
        this.sound.playInvalid();
        const msg =
          tile.type === TILE_TYPES.PATH || tile.type === TILE_TYPES.HOME
            ? 'Taş patika üzerine kedi yerleştirilemez!'
            : 'Bu bahçe köşesi dolu!';
        this.showToast(msg);
        return;
      }

      if (!this.economy.spend(this.placingCatConfig.cost)) {
        this.sound.playInvalid();
        this.showToast('Yeterli Balık Maması yok!');
        return;
      }

      const center = this.grid.getCellCenter(col, row);
      const cat = new Cat(this.placingCatConfig, col, row, center.x, center.y);
      this.grid.placeCat(col, row, cat);
      this.cats.push(cat);

      this.sound.playPlace();
      this.effects.spawnPlacementBurst(center.x, center.y, this.placingCatConfig.palette.coatLight);

      if (!this.economy.canAfford(this.placingCatConfig.cost)) {
        this.placingCatConfig = null;
        this.selectedCat = cat;
      }

      this.syncRosterSelection();
      this.syncContextSidebar();
      return;
    }

    if (this.selectedCat) {
      this.selectedCat = null;
      this.syncContextSidebar();
    }
  }

  upgradeSelectedCat() {
    const cat = this.selectedCat;
    if (!cat || this.status !== 'playing') return;

    if (!cat.canUpgrade()) {
      this.sound.playInvalid();
      this.showToast(`${cat.config.name} zaten en yüksek seviyede!`);
      return;
    }

    const cost = cat.nextStats.upgradeCost;
    if (!this.economy.spend(cost)) {
      this.sound.playInvalid();
      this.showToast(`Geliştirme için ${cost} Mama gerekli.`);
      return;
    }

    cat.upgrade();
    this.sound.playUpgrade();
    this.effects.spawnUpgradeBurst(cat.x, cat.y);
    this.syncContextSidebar();
  }

  sellSelectedCat() {
    const cat = this.selectedCat;
    if (!cat || this.status !== 'playing') return;

    const refund = cat.sellValue;
    this.grid.removeCat(cat.col, cat.row);
    const idx = this.cats.indexOf(cat);
    if (idx !== -1) this.cats.splice(idx, 1);

    this.economy.earn(refund);
    this.sound.playSell();
    this.effects.spawnSellPuff(cat.x, cat.y);
    this.showToast(`${cat.config.name} dinlenmeye çekildi (+${refund} Mama).`);

    this.selectedCat = null;
    this.syncContextSidebar();
  }

  startWave() {
    if (this.status !== 'playing' || this.waveManager.waveActive) return;

    this.dom.tipsOverlay.hidden = true;
    if (this.paused) {
      this.setPausedState(false);
    }

    const launch = this.waveManager.startNextWave();
    if (!launch) return;

    this.sound.playWaveStart(launch.hasBoss);
    this.showWaveBanner(
      `${launch.waveConfig.number}. Dalga: ${launch.waveConfig.title}`,
      launch.waveConfig.description
    );
    this.syncFullHud();
  }

  toggleSpeed() {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.sound.playUiClick();
    this.dom.speedLabel.textContent = `${this.speedMultiplier}× Hız`;
    this.dom.speedBtn.setAttribute('aria-pressed', String(this.speedMultiplier === 2));
  }

  setPausedState(paused) {
    this.paused = paused;
    this.dom.pauseBtn.setAttribute('aria-pressed', String(this.paused));
    this.dom.pauseLabel.textContent = this.paused ? 'Devam' : 'Durdur';
    renderPauseIcon(this.dom.iconPause, this.paused);
    this.dom.pauseOverlay.hidden = !this.paused;
  }

  togglePause() {
    if (this.status !== 'playing') return;
    this.sound.playUiClick();
    this.dom.tipsOverlay.hidden = true;
    this.setPausedState(!this.paused);
  }

  restartGame() {
    this.grid.reset();
    this.economy.reset();
    this.waveManager.reset();
    this.effects.reset();

    this.cats.length = 0;
    this.pests.length = 0;
    this.projectiles.length = 0;

    this.placingCatConfig = null;
    this.selectedCat = null;
    this.status = 'playing';

    this.dom.tipsOverlay.hidden = true;
    this.dom.endOverlay.hidden = true;
    this.setPausedState(false);

    this.syncFullHud();
    this.showToast('Bahçe savunması sıfırlandı. Kedilerini yerleştir!');
  }

  continueEndless() {
    this.waveManager.enableEndlessMode();
    this.status = 'playing';
    this.dom.endOverlay.hidden = true;
    this.syncFullHud();
    this.showToast('Sonsuz Nöbet başladı! Bakalım kaç dalga dayanabileceksin?');
  }

  tick(dt) {
    const tipsOpen = !this.dom.tipsOverlay.hidden;
    if (this.status === 'playing' && !this.paused && !tipsOpen) {
      const steps = this.speedMultiplier;
      for (let s = 0; s < steps; s++) {
        this.simulateStep(dt);
        if (this.status !== 'playing') break;
      }
    } else {
      this.effects.update(dt * 0.5);
    }

    this.renderer.render(this, this.paused || tipsOpen ? 0 : dt * this.speedMultiplier);
  }

  simulateStep(dt) {
    this.waveManager.update(dt, (pestConfig, hpScale) => {
      this.pests.push(new Pest(pestConfig, this.grid.waypoints, hpScale));
    });

    for (let i = this.pests.length - 1; i >= 0; i--) {
      const pest = this.pests[i];
      pest.update(dt);

      if (pest.dead) {
        this.pests.splice(i, 1);
        continue;
      }

      if (pest.reachedGoal) {
        this.pests.splice(i, 1);
        this.sound.playLifeLost();
        this.effects.triggerBreachFlash();
        const depleted = this.economy.loseLives(pest.lifeDamage);
        if (depleted) {
          this.triggerEndState(false);
          return;
        }
      }
    }

    const simContext = this.createCombatContext();
    for (const cat of this.cats) {
      cat.update(dt, simContext);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(dt, simContext);
      if (proj.dead) {
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.pests.length - 1; i >= 0; i--) {
      if (this.pests[i].dead) {
        this.pests.splice(i, 1);
      }
    }

    this.effects.update(dt);

    if (this.waveManager.isSpawningComplete() && this.pests.length === 0) {
      const result = this.waveManager.completeCurrentWave();
      this.economy.earn(result.clearBonus);
      this.sound.playReward(true);

      if (result.reachedCampaignVictory) {
        this.triggerEndState(true);
      } else {
        this.showToast(
          `${result.finishedWave.number}. Dalga temizlendi! +${result.clearBonus} Mama ödülü`
        );
        this.syncFullHud();
      }
    }
  }

  createCombatContext() {
    return {
      pests: this.pests,
      tileSize: this.grid.tileSize,
      worldWidth: this.grid.width,
      worldHeight: this.grid.height,
      sound: this.sound,
      spawnProjectile: (proj) => this.projectiles.push(proj),
      resolveMeleeSlash: (cat, primaryTarget) => this.resolveMeleeSlash(cat, primaryTarget),
      resolveYarnImpact: (proj) => this.resolveYarnImpact(proj),
      resolveMortarImpact: (proj) => this.resolveMortarImpact(proj),
      resolvePierceHit: (proj, pest) => this.resolvePierceHit(proj, pest),
    };
  }

  resolveMeleeSlash(cat, primaryTarget) {
    const stats = cat.stats;
    const isCrit = Math.random() < (stats.critChance || 0);
    const dmg = isCrit ? Math.round(stats.damage * 1.6) : stats.damage;

    this.effects.spawnClawSlash(
      cat.x,
      cat.y,
      cat.angle,
      cat.getRangePx(this.grid.tileSize) * 0.46,
      cat.swipeSide,
      isCrit,
      cat.level
    );

    const strikeCenterX = cat.x + Math.cos(cat.angle) * 28;
    const strikeCenterY = cat.y + Math.sin(cat.angle) * 28;
    const maxTargets = cat.level >= 3 ? 4 : 3;

    const hitCandidates = [primaryTarget];
    for (const pest of this.pests) {
      if (pest === primaryTarget || pest.dead || pest.reachedGoal) continue;
      const d = Math.hypot(pest.x - strikeCenterX, pest.y - strikeCenterY);
      if (d <= stats.cleaveRadius + pest.radius) {
        hitCandidates.push(pest);
      }
    }

    hitCandidates.slice(0, maxTargets).forEach((pest, index) => {
      const mult = index === 0 ? 1 : 0.75;
      this.damagePest(pest, Math.round(dmg * mult), cat);
    });
  }

  resolveYarnImpact(proj) {
    this.effects.spawnYarnImpact(proj.x, proj.y, proj.color, proj.splashRadius);

    if (proj.target && !proj.target.dead && !proj.target.reachedGoal) {
      proj.target.applySlow(proj.slowFactor, proj.slowDuration);
      this.damagePest(proj.target, proj.damage, proj.ownerCat);
    }

    if (proj.splashRadius > 0) {
      for (const pest of this.pests) {
        if (pest === proj.target || pest.dead || pest.reachedGoal) continue;
        const d = Math.hypot(pest.x - proj.x, pest.y - proj.y);
        if (d <= proj.splashRadius + pest.radius) {
          pest.applySlow(proj.slowFactor * 0.85, proj.slowDuration * 0.85);
          this.damagePest(pest, Math.round(proj.damage * 0.55), proj.ownerCat);
        }
      }
    }
  }

  resolveMortarImpact(proj) {
    this.sound.playMortarImpact();
    this.effects.spawnMortarExplosion(proj.x, proj.y, proj.splashRadius);

    for (const pest of this.pests) {
      if (pest.dead || pest.reachedGoal) continue;
      const d = Math.hypot(pest.x - proj.x, pest.y - proj.y);
      if (d <= proj.splashRadius + pest.radius) {
        const falloff = d <= proj.splashRadius * 0.5 ? 1 : 0.72;
        pest.applyStun(proj.stunDuration);
        this.damagePest(pest, Math.round(proj.damage * falloff), proj.ownerCat, {
          armorShred: proj.armorShred,
        });
      }
    }
  }

  resolvePierceHit(proj, pest) {
    this.effects.spawnPierceSpark(pest.x, pest.y, proj.angle);
    this.damagePest(pest, proj.damage, proj.ownerCat, {
      ignoreArmor: proj.armorIgnore,
    });
  }

  damagePest(pest, rawDamage, ownerCat, damageOptions = {}) {
    const res = pest.takeDamage(rawDamage, damageOptions);
    if (res.dealt <= 0) return;

    if (res.killed) {
      if (ownerCat) ownerCat.kills += 1;
      this.economy.earn(pest.reward);
      this.economy.recordKill();
      this.sound.playPestDefeat(pest.isBoss);
      this.effects.spawnPestDefeat(pest.x, pest.y, pest);

      if (this.selectedCat && this.selectedCat === ownerCat) {
        this.dom.inspCatRole.textContent = `${ownerCat.config.role} · ${ownerCat.kills} Av`;
      }
    } else {
      this.sound.playHit(res.resisted);
      this.effects.spawnPestHit(pest.x, pest.y, pest.palette.body, res.resisted);
    }
  }

  triggerEndState(isVictory) {
    this.status = isVictory ? 'victory' : 'gameover';
    this.placingCatConfig = null;
    this.selectedCat = null;

    if (isVictory) {
      this.sound.playVictory();
      this.dom.endTitle.textContent = 'Bahçe Kurtuldu!';
      this.dom.endMessage.textContent =
        'Kedilerin tüm haşere ordusunu püskürttü. Kilerdeki süt ve balıklar güvende!';
      this.dom.endlessBtn.hidden = false;
    } else {
      this.sound.playGameOver();
      this.dom.endTitle.textContent = 'Kiler İstilaya Uğradı!';
      this.dom.endMessage.textContent =
        'Haşereler verandayı aşmayı başardı. Yeni bir savunma dizilimiyle tekrar dene!';
      this.dom.endlessBtn.hidden = true;
    }

    renderEndEmblem(this.dom.endEmblemCanvas, isVictory);
    this.dom.endStatWave.textContent = String(this.waveManager.currentWaveNumber);
    this.dom.endStatKills.textContent = String(this.economy.totalKills);
    this.dom.endStatLives.textContent = String(this.economy.lives);
    this.dom.endOverlay.hidden = false;

    this.syncFullHud();
  }

  showWaveBanner(title, subtitle) {
    clearTimeout(this.bannerTimeout);
    this.dom.waveBannerTitle.textContent = title;
    this.dom.waveBannerSub.textContent = subtitle;
    this.dom.waveBanner.hidden = false;

    this.bannerTimeout = setTimeout(() => {
      this.dom.waveBanner.hidden = true;
    }, 3200);
  }

  showToast(message) {
    clearTimeout(this.toastTimeout);
    this.dom.statusToast.textContent = message;
    this.dom.statusToast.hidden = false;

    this.toastTimeout = setTimeout(() => {
      this.dom.statusToast.hidden = true;
    }, 2400);
  }

  syncFullHud() {
    this.syncHudEconomy();
    this.syncWaveHeader();
    this.syncRosterSelection();
    this.syncContextSidebar();
  }

  syncHudEconomy() {
    this.dom.livesValue.textContent = String(this.economy.lives);
    this.dom.foodValue.textContent = String(this.economy.food);

    for (const [id, btn] of this.rosterButtons.entries()) {
      const affordable = this.economy.canAfford(CAT_TYPES[id].cost);
      btn.classList.toggle('is-unaffordable', !affordable);
    }

    if (this.selectedCat) {
      this.syncUpgradeButtonState(this.selectedCat);
    }
  }

  syncWaveHeader() {
    const waveNum = this.waveManager.currentWaveNumber;
    const waveCfg = this.waveManager.waveActive
      ? this.waveManager.activeWaveConfig
      : this.waveManager.getUpcomingWaveConfig();

    this.dom.waveValue.textContent = this.waveManager.endlessMode
      ? `${waveNum}/∞`
      : `${waveNum}/${this.waveManager.maxCampaignWave}`;

    this.dom.waveTitleLabel.textContent = `${waveCfg.number}. Dalga · ${waveCfg.title}`;

    if (this.waveManager.waveActive) {
      this.dom.startWaveBtn.disabled = true;
      this.dom.startWaveBtnText.textContent = 'Dalga Sürüyor...';
    } else {
      this.dom.startWaveBtn.disabled = this.status !== 'playing';
      this.dom.startWaveBtnText.textContent = `${waveNum}. Dalgayı Başlat`;
    }
  }

  syncRosterSelection() {
    const selectedId = this.placingCatConfig ? this.placingCatConfig.id : null;
    for (const [id, btn] of this.rosterButtons.entries()) {
      const active = id === selectedId;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-selected', String(active));
    }

    if (this.activeSidebarTab === 'cats') {
      this.dom.placementHint.textContent = selectedId
        ? 'Yeşil çim kareye sol tıkla'
        : 'Kedi seç ve çime yerleştir';
    }
  }

  syncContextSidebar() {
    if (this.selectedCat) {
      this.dom.waveIntelView.hidden = true;
      this.dom.placementPreviewView.hidden = true;
      this.dom.catInspectorView.hidden = false;
      this.renderCatInspector(this.selectedCat);
      return;
    }

    if (this.placingCatConfig) {
      this.dom.waveIntelView.hidden = true;
      this.dom.catInspectorView.hidden = true;
      this.dom.placementPreviewView.hidden = false;
      this.renderPlacementPreview(this.placingCatConfig);
      return;
    }

    this.dom.placementPreviewView.hidden = true;
    this.dom.catInspectorView.hidden = true;
    this.dom.waveIntelView.hidden = false;
    this.renderWaveIntel();
  }

  renderWaveIntel() {
    const waveCfg = this.waveManager.waveActive
      ? this.waveManager.activeWaveConfig
      : this.waveManager.getUpcomingWaveConfig();

    this.dom.intelHeading.textContent = this.waveManager.waveActive
      ? `Aktif: ${waveCfg.number}. Dalga`
      : `Sıradaki: ${waveCfg.number}. Dalga`;
    this.dom.waveRewardTag.textContent = `+${waveCfg.clearBonus} Mama Ödülü`;
    this.dom.intelDescription.textContent = waveCfg.description;

    const summary = this.waveManager.getWavePreviewSummary(waveCfg);
    this.dom.pestPreviewList.innerHTML = '';

    for (const { pestConfig, totalCount } of summary) {
      const row = document.createElement('div');
      row.className = 'pest-preview-item';

      const cnv = document.createElement('canvas');
      cnv.className = 'pest-preview-canvas';
      cnv.width = 38;
      cnv.height = 38;
      drawPestPortrait(cnv.getContext('2d'), pestConfig, 38, 38);

      const copy = document.createElement('div');
      copy.innerHTML = `
        <span class="pest-preview-name">${pestConfig.name}</span>
        <span class="pest-preview-trait">${pestConfig.trait}</span>
      `;

      const countBadge = document.createElement('span');
      countBadge.className = 'pest-preview-count';
      countBadge.textContent = `×${totalCount}`;

      row.append(cnv, copy, countBadge);
      this.dom.pestPreviewList.appendChild(row);
    }
  }

  renderPlacementPreview(cfg) {
    const st = cfg.levels[0];
    this.dom.previewCatName.textContent = cfg.name;
    this.dom.previewCatRole.textContent = cfg.role;
    this.dom.previewCatDesc.textContent = cfg.description;

    this.dom.previewStatGrid.innerHTML = `
      <div class="stat-cell"><dt>Hasar</dt><dd>${st.damage}</dd></div>
      <div class="stat-cell"><dt>Saldırı Hızı</dt><dd>${st.fireRate.toFixed(2)} / sn</dd></div>
      <div class="stat-cell"><dt>Menzil</dt><dd>${st.range.toFixed(2)} kare</dd></div>
      <div class="stat-cell"><dt>Uzmanlık</dt><dd>${st.specialLabel}</dd></div>
    `;
  }

  renderCatInspector(cat) {
    drawCatPortrait(
      this.dom.inspectorPortrait.getContext('2d'),
      cat.config,
      cat.level,
      52,
      52
    );

    this.dom.inspCatName.textContent = cat.config.name;
    this.dom.inspLevelBadge.textContent = `Sv. ${cat.level} / 3`;
    this.dom.inspCatRole.textContent = `${cat.config.role} · ${cat.kills} Av`;

    this.renderInspectorStats(cat);

    const pills = this.dom.priorityPills.querySelectorAll('[data-priority]');
    pills.forEach((pill) => {
      const active = pill.dataset.priority === cat.priority;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-checked', String(active));
    });

    this.syncUpgradeButtonState(cat);
    this.dom.sellBtnValue.textContent = `+${cat.sellValue} Mama`;
  }

  renderInspectorStats(cat) {
    const st = cat.stats;
    const next = this.hoveringUpgradeBtn && cat.canUpgrade() ? cat.nextStats : null;

    const dmgDelta = next ? `<span class="stat-delta">+${next.damage - st.damage}</span>` : '';
    const rateDelta = next
      ? `<span class="stat-delta">+${(next.fireRate - st.fireRate).toFixed(2)}</span>`
      : '';
    const rangeDelta = next
      ? `<span class="stat-delta">+${(next.range - st.range).toFixed(2)}</span>`
      : '';

    this.dom.inspStatGrid.innerHTML = `
      <div class="stat-cell"><dt>Hasar</dt><dd>${st.damage}${dmgDelta}</dd></div>
      <div class="stat-cell"><dt>Saldırı Hızı</dt><dd>${st.fireRate.toFixed(2)}/sn${rateDelta}</dd></div>
      <div class="stat-cell"><dt>Menzil</dt><dd>${st.range.toFixed(2)} kr${rangeDelta}</dd></div>
      <div class="stat-cell"><dt>Özellik</dt><dd>${next ? next.specialLabel : st.specialLabel}</dd></div>
    `;
  }

  syncUpgradeButtonState(cat) {
    if (!cat.canUpgrade()) {
      this.dom.upgradeCatBtn.disabled = true;
      this.dom.upgradeBtnTitle.textContent = 'Azami Seviye';
      this.dom.upgradeBtnCost.textContent = 'Sv. 3';
      return;
    }

    const cost = cat.nextStats.upgradeCost;
    const canAfford = this.economy.canAfford(cost);
    this.dom.upgradeCatBtn.disabled = !canAfford;
    this.dom.upgradeBtnTitle.textContent = `Sv. ${cat.level + 1} Geliştir (E)`;
    this.dom.upgradeBtnCost.textContent = `${cost} Mama`;
  }
}
