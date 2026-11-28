import { CAT_ORDER, CAT_TYPES } from '../data/cats.js';
import { MAP_ORDER, MAPS } from '../data/maps.js';
import { PEST_TYPES } from '../data/pests.js';
import { DIFFICULTIES } from '../data/waves.js';
import { SoundEngine } from '../audio/SoundEngine.js';
import { Cat } from '../entities/Cat.js';
import { Pest } from '../entities/Pest.js';
import { Projectile } from '../entities/Projectile.js';
import { drawCatPortrait } from '../render/CatSprites.js';
import { EffectsManager } from '../render/Effects.js';
import { drawPestPortrait, pestDrawLift } from '../render/PestSprites.js';
import { Renderer, drawEnvPreviewTile } from '../render/Renderer.js';
import {
  renderAllStaticHudIcons,
  renderAudioIcon,
  renderBotanicalBackdrop,
  renderCostFishIcon,
  renderEndEmblem,
  renderMusicIcon,
  renderPauseIcon,
} from '../render/UIIcons.js';
import { MenuManager } from '../ui/MenuManager.js';
import { Economy } from './Economy.js';
import { Grid, TILE_TYPES } from './Grid.js';
import { Storage } from './Storage.js';
import { WaveManager } from './WaveManager.js';

const ENV_GUIDE_ITEMS = [
  {
    kind: 'path',
    title: 'Patikalar ve Girişler',
    desc: 'Haşereler bu yolu izler. İleri bölümlerde 2–3 giriş aynı anda açılır.',
  },
  {
    kind: 'home',
    title: 'Kiler Verandası',
    desc: 'Haşereler kilere ulaşınca kiler canı azalır.',
  },
  {
    kind: 'pond',
    title: 'Nilüfer Havuzu',
    desc: 'Kedi konulamaz. Menzilli atışlar ve uçan arılar havuzu aşar.',
  },
  {
    kind: 'flowerbed',
    title: 'Çiçek Tarhı',
    desc: 'Çiçeklerin üzerine kedi konulamaz.',
  },
  {
    kind: 'stump',
    title: 'Ağaç Kütüğü',
    desc: 'Kedileri kütüğün çevresindeki çimlere yerleştir.',
  },
];

/**
 * Ana oyun denetleyicisi:
 * 10 Sefer bölümü, çoklu patika akışı, şifacı/sabotajcı böcek mekanikleri ve şeffaf yükseltme sistemini yönetir.
 */
export class Game {
  constructor() {
    this.storage = new Storage();
    this.grid = new Grid(12, 8, 80, MAPS.stage1);
    this.sound = new SoundEngine();
    this.effects = new EffectsManager();
    this.waveManager = new WaveManager();
    this.economy = new Economy({
      initialFood: DIFFICULTIES.normal.startFood,
      initialLives: DIFFICULTIES.normal.startLives,
      onChange: () => this.syncHudEconomy(),
    });

    this.sound.setVolume(this.storage.settings.volume);
    this.sound.setMuted(this.storage.settings.muted);
    this.sound.setMusicEnabled(this.storage.settings.musicEnabled !== false);
    this.sound.setMusicVolume(
      typeof this.storage.settings.musicVolume === 'number' ? this.storage.settings.musicVolume : 0.52
    );
    this.effects.enableShake = this.storage.settings.screenShake;
    this.effects.enableFloatingNumbers = this.storage.settings.floatingNumbers;

    this.cats = [];
    this.pests = [];
    this.projectiles = [];
    this.hazards = [];

    this.placingCatConfig = null;
    this.selectedCat = null;
    this.hoveredCell = null;
    this.activeSidebarTab = 'cats';

    this.speedMultiplier = 1;
    this.paused = false;
    this.tipsOpen = false;
    this.status = 'playing';
    this.hasActiveMatch = false;
    this.autoWaveTimer = 0;

    this.bannerTimeout = null;
    this.toastTimeout = null;
    this.prevFood = this.economy.food;
    this.prevLives = this.economy.lives;
    this.lastContextMode = 'intel';

    this.dom = this.collectDomRefs();
    this.renderer = new Renderer(this.dom.canvas, this.grid);

    renderBotanicalBackdrop(this.dom.backdropCanvas);
    window.addEventListener('resize', () => renderBotanicalBackdrop(this.dom.backdropCanvas));
    renderAllStaticHudIcons(this.dom, {
      paused: this.paused,
      muted: this.sound.muted,
      musicActive: this.sound.music.enabled && !this.sound.muted,
    });
    this.updateVolumeSliderFill();

    this.battlePagers = {
      cats: createBattlePager(this.dom.catRoster, 3, 'Kediler', 2),
      env: createBattlePager(this.dom.envGuideList, 1, 'Saha öğeleri'),
      wave: createBattlePager(this.dom.pestPreviewList, 2, 'Haşereler'),
    };
    this.buildCatRosterUI();
    this.buildEnvGuideUI();
    this.bindEvents();
    this.syncFullHud();

    this.menuManager = new MenuManager(this);

    // Tarayıcı otomatik çalma politikasına uyumlu: ilk etkileşimde 8-bit müziği uyandır
    const unlockAudio = () => {
      this.sound.ensureContext();
      this.syncMusicDirector();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
  }

  get hasUnfinishedProgress() {
    return this.hasActiveMatch && (this.cats.length > 0 || this.waveActive || this.waveManager.currentWaveNumber > 1);
  }

  get gardenIntro() {
    return this.grid.mapId === 'stage1' && this.waveManager.currentWaveNumber <= 3;
  }

  isCatAvailable(catId) {
    if (!this.gardenIntro || catId === 'tekir') return true;
    return catId === 'siyam' && this.waveManager.currentWaveNumber > 1;
  }

  get waveActive() {
    return this.waveManager.waveActive;
  }

  collectDomRefs() {
    return {
      backdropCanvas: document.getElementById('backdropCanvas'),
      screenGame: document.getElementById('screenGame'),
      gardenHint: document.getElementById('gardenHint'),
      canvas: document.getElementById('gameCanvas'),

      pennantCanvas: document.getElementById('pennantCanvas'),
      brandEmblem: document.getElementById('brandEmblem'),
      iconLives: document.getElementById('iconLives'),
      iconFood: document.getElementById('iconFood'),
      iconWave: document.getElementById('iconWave'),
      iconStartWave: document.getElementById('iconStartWave'),
      iconPause: document.getElementById('iconPause'),
      iconRestart: document.getElementById('iconRestart'),
      iconHudMusic: document.getElementById('iconHudMusic'),
      iconAudio: document.getElementById('iconAudio'),
      iconTabCats: document.getElementById('iconTabCats'),
      iconTabEnv: document.getElementById('iconTabEnv'),
      iconIntelFlag: document.getElementById('iconIntelFlag'),
      iconMouseLeft: document.getElementById('iconMouseLeft'),
      iconMouseRight: document.getElementById('iconMouseRight'),
      iconTips: document.getElementById('iconTips'),

      openMenuBtn: document.getElementById('openMenuBtn'),
      hudMapTitle: document.getElementById('hudMapTitle'),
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
      hudMusicBtn: document.getElementById('hudMusicBtn'),
      muteBtn: document.getElementById('muteBtn'),
      volumeSlider: document.getElementById('volumeSlider'),

      waveBanner: document.getElementById('waveBanner'),
      waveBannerTitle: document.getElementById('waveBannerTitle'),
      waveBannerSub: document.getElementById('waveBannerSub'),
      statusToast: document.getElementById('statusToast'),

      pauseOverlay: document.getElementById('pauseOverlay'),
      pauseSubInfo: document.getElementById('pauseSubInfo'),
      resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
      pauseCodexBtn: document.getElementById('pauseCodexBtn'),
      pauseSettingsBtn: document.getElementById('pauseSettingsBtn'),
      pauseRestartBtn: document.getElementById('pauseRestartBtn'),
      pauseStageBtn: document.getElementById('pauseStageBtn'),
      pauseExitMenuBtn: document.getElementById('pauseExitMenuBtn'),

      hudCodexBtn: document.getElementById('hudCodexBtn'),
      tipsBtn: document.getElementById('tipsBtn'),
      tipsOverlay: document.getElementById('tipsOverlay'),
      closeTipsBtn: document.getElementById('closeTipsBtn'),

      endOverlay: document.getElementById('endOverlay'),
      endStars: document.getElementById('endStars'),
      pauseTipsBtn: document.getElementById('pauseTipsBtn'),
      pauseSpeedBtn: document.getElementById('pauseSpeedBtn'),
      endEmblemCanvas: document.getElementById('endEmblemCanvas'),
      endTitle: document.getElementById('endTitle'),
      endMessage: document.getElementById('endMessage'),
      endStatWave: document.getElementById('endStatWave'),
      endStatKills: document.getElementById('endStatKills'),
      endStatLives: document.getElementById('endStatLives'),
      nextStageBtn: document.getElementById('nextStageBtn'),
      endRestartBtn: document.getElementById('endRestartBtn'),
      endlessBtn: document.getElementById('endlessBtn'),
      endStageSelectBtn: document.getElementById('endStageSelectBtn'),

      tabCatsBtn: document.getElementById('tabCatsBtn'),
      tabEnvBtn: document.getElementById('tabEnvBtn'),
      tabWaveBtn: document.getElementById('tabWaveBtn'),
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
      previewTargetBadge: document.getElementById('previewTargetBadge'),
      previewCatDesc: document.getElementById('previewCatDesc'),
      previewStatGrid: document.getElementById('previewStatGrid'),
      previewMasteryHint: document.getElementById('previewMasteryHint'),
      rosterCancelBtn: document.getElementById('rosterCancelBtn'),
      rosterDetailsBtn: document.getElementById('rosterDetailsBtn'),
      catInfoDialog: document.getElementById('catInfoDialog'),
      catInfoTitle: document.getElementById('catInfoTitle'),
      catInfoCopy: document.getElementById('catInfoCopy'),
      catInfoStats: document.getElementById('catInfoStats'),
      cancelPlacementBtn: document.getElementById('cancelPlacementBtn'),

      catInspectorView: document.getElementById('catInspectorView'),
      inspectorDetailsBtn: document.getElementById('inspectorDetailsBtn'),
      inspectorPortrait: document.getElementById('inspectorPortrait'),
      inspCatName: document.getElementById('inspCatName'),
      inspLevelBadge: document.getElementById('inspLevelBadge'),
      inspCatRole: document.getElementById('inspCatRole'),
      inspBuffBadge: document.getElementById('inspBuffBadge'),
      inspStatGrid: document.getElementById('inspStatGrid'),
      priorityPills: document.getElementById('priorityPills'),
      closeInspectorBtn: document.getElementById('closeInspectorBtn'),

      linearUpgradeBox: document.getElementById('linearUpgradeBox'),
      nextUpgradeTitle: document.getElementById('nextUpgradeTitle'),
      nextUpgradeDeltas: document.getElementById('nextUpgradeDeltas'),
      nextUpgradeSummary: document.getElementById('nextUpgradeSummary'),
      upgradeCatBtn: document.getElementById('upgradeCatBtn'),
      upgradeBtnTitle: document.getElementById('upgradeBtnTitle'),
      upgradeBtnCost: document.getElementById('upgradeBtnCost'),

      masteryChoiceBox: document.getElementById('masteryChoiceBox'),
      specBtnA: document.getElementById('specBtnA'),
      specTitleA: document.getElementById('specTitleA'),
      specCostA: document.getElementById('specCostA'),
      specDescA: document.getElementById('specDescA'),
      specBtnB: document.getElementById('specBtnB'),
      specTitleB: document.getElementById('specTitleB'),
      specCostB: document.getElementById('specCostB'),
      specDescB: document.getElementById('specDescB'),

      maxLevelBox: document.getElementById('maxLevelBox'),
      maxMasteryTitle: document.getElementById('maxMasteryTitle'),
      maxMasteryDesc: document.getElementById('maxMasteryDesc'),

      sellCatBtn: document.getElementById('sellCatBtn'),
      sellBtnValue: document.getElementById('sellBtnValue'),
    };
  }

  startNewMatch(mapId = 'stage1', difficultyId = 'normal') {
    const mapCfg = MAPS[mapId] || MAPS.stage1;
    const diffCfg = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;

    this.grid.loadMap(mapCfg);
    this.renderer.bakeStaticGarden();

    this.waveManager.configureStage(mapCfg);
    this.waveManager.setDifficulty(difficultyId);
    const laneStipend = Math.max(0, (mapCfg.paths.length - 1) * 45) + (mapCfg.bonusStartFood || 0);
    this.economy.configureDifficulty({
      startFood: diffCfg.startFood + laneStipend,
      startLives: diffCfg.startLives,
    });

    this.hasActiveMatch = true;
    this.dom.hudMapTitle.textContent = `Bölüm ${mapCfg.stageNumber}: ${mapCfg.name}`;
    this.restartGame(false);
  }

  applyAudioSettings({ volume, muted }) {
    this.sound.setVolume(volume);
    this.sound.setMuted(muted);
    this.storage.updateSetting('volume', this.sound.volume);
    this.storage.updateSetting('muted', this.sound.muted);

    this.dom.volumeSlider.value = String(Math.round(this.sound.volume * 100));
    this.dom.muteBtn.setAttribute('aria-pressed', String(this.sound.muted));
    renderAudioIcon(this.dom.iconAudio, this.sound.muted);
    this.syncMusicIcons();
    this.updateVolumeSliderFill();
  }

  applyMusicSettings({ enabled, musicVolume }) {
    if (typeof enabled === 'boolean') {
      this.sound.setMusicEnabled(enabled);
      this.storage.updateSetting('musicEnabled', enabled);
    }
    if (typeof musicVolume === 'number') {
      this.sound.setMusicVolume(musicVolume);
      this.storage.updateSetting('musicVolume', this.sound.music.musicVolume);
    }
    this.syncMusicIcons();
    if (this.menuManager) {
      this.menuManager.syncMenuMutePill();
      this.menuManager.syncSettingsControls();
    }
  }

  syncMusicIcons() {
    const active = this.sound.music.enabled && !this.sound.muted;
    this.dom.hudMusicBtn.setAttribute('aria-pressed', String(active));
    renderMusicIcon(this.dom.iconHudMusic, active);
  }

  buildCatRosterUI() {
    this.dom.catRoster.innerHTML = '';
    this.rosterButtons = new Map();

    for (const id of CAT_ORDER) {
      const cfg = CAT_TYPES[id];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-slot';
      btn.dataset.catId = id;
      btn.setAttribute('aria-label', `${cfg.name}, ${cfg.shortRole}, ${cfg.cost} Mama`);

      const portraitWrap = document.createElement('div');
      portraitWrap.className = 'cat-portrait-wrap';

      const portrait = document.createElement('canvas');
      portrait.className = 'cat-slot-portrait';
      portrait.width = 44;
      portrait.height = 44;
      drawCatPortrait(portrait.getContext('2d'), cfg, 1, 44, 44);

      const keyPip = document.createElement('span');
      keyPip.className = 'cat-key-pip';
      keyPip.textContent = cfg.key;
      portraitWrap.append(portrait, keyPip);

      const info = document.createElement('div');
      info.className = 'cat-slot-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'cat-slot-name';
      nameEl.textContent = cfg.name;

      const roleEl = document.createElement('span');
      roleEl.className = 'cat-slot-role';
      roleEl.textContent = cfg.shortRole;

      const bottomRow = document.createElement('div');
      bottomRow.className = 'cat-slot-bottom';

      const airTag = document.createElement('span');
      airTag.className = `cat-air-tag${cfg.canHitFlying ? '' : ' cat-air-tag--ground'}`;
      airTag.textContent = cfg.canHitFlying ? 'Hava+Kara' : 'Kara';

      const costPill = document.createElement('div');
      costPill.className = 'cat-cost-pill';
      const fishIcon = document.createElement('canvas');
      renderCostFishIcon(fishIcon);
      const costNum = document.createElement('strong');
      costNum.textContent = String(cfg.cost);
      costPill.append(fishIcon, costNum);

      bottomRow.append(airTag, costPill);
      info.append(nameEl, roleEl, bottomRow);

      btn.append(portraitWrap, info);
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
    this.dom.screenGame.dataset.sidebarTab = tabName;
    const isCats = tabName === 'cats';

    for (const [tab, button] of Object.entries({ cats: this.dom.tabCatsBtn, env: this.dom.tabEnvBtn, wave: this.dom.tabWaveBtn })) {
      button.classList.toggle('is-active', tab === tabName);
      button.setAttribute('aria-selected', String(tab === tabName));
    }

    this.dom.catRoster.hidden = !isCats;
    this.dom.envGuideList.hidden = tabName !== 'env';
    this.battlePagers.cats.update();
    this.battlePagers.env.update();

    if (!isCats) {
      this.dom.placementHint.textContent = 'Saha kuralları ve engeller';
    } else {
      this.syncRosterSelection();
    }
  }

  updateVolumeSliderFill() {
    const pct = this.sound.muted ? 0 : Math.round(this.sound.volume * 100);
    this.dom.volumeSlider.value = String(Math.round(this.sound.volume * 100));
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

    this.dom.openMenuBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.setPausedState(true);
    });

    this.dom.tabCatsBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.switchSidebarTab('cats');
    });

    this.dom.tabEnvBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.switchSidebarTab('env');
    });

    this.dom.tabWaveBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.switchSidebarTab('wave');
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
      this.sound.playUiClick();
      this.setPausedState(false);
    });

    this.dom.pauseCodexBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.menuManager.openCodex('game', 'cats');
    });

    this.dom.hudCodexBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.setPausedState(true);
      this.menuManager.openCodex('game', 'cats');
    });

    this.dom.pauseSettingsBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.menuManager.openSettings('game');
    });

    this.dom.pauseRestartBtn.addEventListener('click', () => this.requestRestart());
    this.dom.pauseTipsBtn.addEventListener('click', () => this.setTipsOpen(true));
    this.dom.pauseSpeedBtn.addEventListener('click', () => this.toggleSpeed());

    this.dom.pauseStageBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.menuManager.navigateTo('stageSelect', { biome: this.grid.biome });
    });

    this.dom.pauseExitMenuBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.menuManager.navigateTo('mainMenu', { biome: this.grid.biome });
    });

    this.dom.tipsBtn.addEventListener('click', () => this.setTipsOpen(true));
    this.dom.closeTipsBtn.addEventListener('click', () => this.setTipsOpen(false));
    this.dom.restartBtn.addEventListener('click', () => this.requestRestart());

    for (const dialog of [this.dom.pauseOverlay, this.dom.tipsOverlay, this.dom.endOverlay]) {
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        this.goBack();
      });
    }

    this.dom.nextStageBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      const idx = MAP_ORDER.indexOf(this.grid.mapId);
      const nextId = MAP_ORDER[idx + 1];
      if (nextId) {
        this.sound.playWaveStart(false);
        this.menuManager.transitionToMatch(nextId, this.waveManager.difficulty.id);
      }
    });

    this.dom.endRestartBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.restartGame(true);
    });

    this.dom.endlessBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.continueEndless();
    });

    this.dom.endStageSelectBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.hasActiveMatch = false;
      this.menuManager.navigateTo('stageSelect', { biome: this.grid.biome });
    });

    this.dom.hudMusicBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      const nextEnabled = !this.sound.music.enabled;
      this.applyMusicSettings({ enabled: nextEnabled });
      if (nextEnabled && !this.sound.muted) this.sound.playUiClick();
    });

    this.dom.muteBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.applyAudioSettings({ volume: this.sound.volume, muted: !this.sound.muted });
      if (!this.sound.muted) this.sound.playUiClick();
    });

    this.dom.volumeSlider.addEventListener('input', (e) => {
      this.sound.ensureContext();
      const val = Number(e.target.value) / 100;
      this.applyAudioSettings({ volume: val, muted: val === 0 ? this.sound.muted : false });
    });

    for (const button of [this.dom.cancelPlacementBtn, this.dom.rosterCancelBtn]) {
      button.addEventListener('click', () => {
        this.sound.playUiClick();
        this.cancelSelection();
      });
    }
    this.dom.rosterDetailsBtn.addEventListener('click', () => {
      this.dom.catInfoTitle.textContent = this.dom.previewCatName.textContent;
      this.dom.catInfoCopy.textContent = this.dom.previewCatDesc.textContent;
      this.dom.catInfoStats.replaceChildren(...Array.from(this.dom.previewStatGrid.children, (stat) => stat.cloneNode(true)));
      this.dom.catInfoDialog.showModal();
      this.sound.playUiClick();
    });

    this.dom.inspectorDetailsBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.showInspectorDetails(!this.dom.catInspectorView.classList.contains('is-showing-stats'));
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

    this.dom.upgradeCatBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.upgradeSelectedCatLinear();
    });

    this.dom.specBtnA.addEventListener('click', () => {
      this.sound.ensureContext();
      this.specializeSelectedCat('A');
    });

    this.dom.specBtnB.addEventListener('click', () => {
      this.sound.ensureContext();
      this.specializeSelectedCat('B');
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

  goBack(fromSystem = false) {
    if (this.dom.catInfoDialog.open) {
      this.dom.catInfoDialog.close();
      return true;
    }
    if (this.menuManager.closeConfirmation()) return true;
    if (this.menuManager.transition.active) return true;
    if (this.menuManager.currentScreen !== 'game') return this.menuManager.goBack();

    if (this.status !== 'playing') {
      this.menuManager.navigateTo('stageSelect', { biome: this.grid.biome });
    } else if (this.tipsOpen) {
      this.setTipsOpen(false);
    } else if (fromSystem && this.paused) {
      this.menuManager.navigateTo('mainMenu', { biome: this.grid.biome });
    } else if (this.paused) {
      this.setPausedState(false);
    } else if (this.placingCatConfig || this.selectedCat) {
      this.cancelSelection();
    } else {
      this.setPausedState(true);
    }
    return true;
  }

  handleKeyDown(e) {
    if (e.key === 'Escape') {
      if (this.goBack()) e.preventDefault();
      return;
    }

    if (this.menuManager.currentScreen !== 'game' || this.menuManager.transition.active ||
        this.menuManager.confirmOpen || this.dom.catInfoDialog.open || this.status !== 'playing' || this.tipsOpen) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, button, select, summary') && e.code === 'Space') return;
    if (e.target instanceof Element && e.target.matches('input, textarea, select')) return;
    if (this.paused && e.code !== 'Space') return;

    if (e.key >= '1' && e.key <= '8') {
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
      if (!this.waveManager.waveActive && this.status === 'playing' && !this.paused) {
        this.startWave();
      } else if (this.status === 'playing') {
        this.togglePause();
      }
      return;
    }

    if ((e.key === 'e' || e.key === 'E' || e.key === 'u' || e.key === 'U') && this.selectedCat) {
      this.sound.ensureContext();
      if (this.selectedCat.isReadyForSpecialization) {
        this.specializeSelectedCat('A');
      } else {
        this.upgradeSelectedCatLinear();
      }
      return;
    }

    if ((e.key === 'r' || e.key === 'R') && this.selectedCat && this.selectedCat.isReadyForSpecialization) {
      this.sound.ensureContext();
      this.specializeSelectedCat('B');
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      this.sound.ensureContext();
      const nextEnabled = !this.sound.music.enabled;
      this.applyMusicSettings({ enabled: nextEnabled });
      this.showToast(nextEnabled ? '8-Bit Müzik Açıldı' : '8-Bit Müzik Kapatıldı');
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
    if (!cfg || !this.isCatAvailable(catId)) return;

    if (this.placingCatConfig && this.placingCatConfig.id === catId) {
      this.placingCatConfig = null;
      this.sound.playUiClick();
    } else {
      if (!this.economy.canAfford(cfg.cost)) {
        this.sound.playInvalid();
        this.showToast(`${cfg.name} için ${cfg.cost} Mama gerekli!`);
        return;
      }
      this.placingCatConfig = cfg;
      this.battlePagers.cats.reveal(this.rosterButtons.get(catId));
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
        const onPath = tile.type === TILE_TYPES.PATH || tile.type === TILE_TYPES.HOME;
        const msg = onPath ? 'Kediler yolun kenarına yerleşir.' : 'Bu bahçe karesi dolu!';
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

      this.recalculateSupportAuras();
      this.sound.playPlace();
      this.effects.spawnPlacementBurst(center.x, center.y, this.placingCatConfig.palette.coatLight);

      if (this.gardenIntro || !this.economy.canAfford(this.placingCatConfig.cost)) {
        this.placingCatConfig = null;
        this.selectedCat = this.gardenIntro ? null : cat;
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

  upgradeSelectedCatLinear() {
    const cat = this.selectedCat;
    if (!cat || this.status !== 'playing' || !cat.canUpgradeLinear()) return;

    const cost = cat.nextLinearStats.upgradeCost;
    if (!this.economy.spend(cost)) {
      this.sound.playInvalid();
      this.showToast(`Geliştirme için ${cost} Mama gerekli.`);
      return;
    }

    cat.upgradeLinear();
    this.recalculateSupportAuras();
    this.sound.playUpgrade(false);
    this.effects.spawnUpgradeBurst(cat.x, cat.y, false);
    this.showToast(`${cat.config.name} -> Sv. ${cat.level} (${cat.stats.title})!`);
    this.syncContextSidebar();
  }

  specializeSelectedCat(branchKey) {
    const cat = this.selectedCat;
    if (!cat || this.status !== 'playing' || !cat.isReadyForSpecialization) return;

    const spec = cat.config.specializations.find((s) => s.branch === branchKey);
    if (!spec) return;

    if (!this.economy.spend(spec.upgradeCost)) {
      this.sound.playInvalid();
      this.showToast(`${spec.title} uzmanlığı için ${spec.upgradeCost} Mama gerekli.`);
      return;
    }

    cat.chooseSpecialization(branchKey);
    this.recalculateSupportAuras();
    this.sound.playUpgrade(true);
    this.effects.spawnUpgradeBurst(cat.x, cat.y, true, branchKey);
    this.showToast(`Uzmanlık Açıldı: ${spec.title}!`);
    this.syncContextSidebar();
  }

  sellSelectedCat() {
    const cat = this.selectedCat;
    if (!cat || this.status !== 'playing') return;

    const refund = cat.sellValue;
    this.grid.removeCat(cat.col, cat.row);
    const idx = this.cats.indexOf(cat);
    if (idx !== -1) this.cats.splice(idx, 1);

    this.recalculateSupportAuras();
    this.economy.earn(refund);
    this.sound.playSell();
    this.effects.spawnSellPuff(cat.x, cat.y);
    this.showToast(`${cat.config.name} dinlenmeye çekildi (+${refund} Mama).`);

    this.selectedCat = null;
    this.syncContextSidebar();
  }

  recalculateSupportAuras() {
    for (const c of this.cats) {
      c.resetAuraBuffs();
    }

    const ts = this.grid.tileSize;
    for (const src of this.cats) {
      if (src.typeId !== 'ankara') continue;
      const st = src.stats;
      const rPx = st.range * ts;
      const rSq = rPx * rPx;

      for (const ally of this.cats) {
        if (ally === src || ally.typeId === 'ankara') continue;
        const dx = ally.x - src.x;
        const dy = ally.y - src.y;
        if (dx * dx + dy * dy <= rSq) {
          ally.applyAuraBuff(st.buffRate, st.buffRange, st.buffDamage);
        }
      }
    }
  }

  startWave() {
    if (this.status !== 'playing' || this.waveManager.waveActive || this.paused || this.tipsOpen) return;
    if (this.gardenIntro && this.waveManager.currentWaveNumber === 1 && this.cats.length === 0) {
      this.showToast('Önce Tekir’i yol kenarına yerleştir.');
      return;
    }

    this.autoWaveTimer = 0;
    const launch = this.waveManager.startNextWave();
    if (!launch) return;

    clearTimeout(this.toastTimeout);
    this.dom.statusToast.hidden = true;
    this.sound.playWaveStart(launch.hasBoss);
    this.showWaveBanner(
      `${launch.waveConfig.number}. Dalga: ${launch.waveConfig.title}`,
      launch.hasBoss ? 'Büyük haşere yaklaşıyor!' : '',
      launch.hasBoss
    );
    this.syncFullHud();
  }

  toggleSpeed() {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.sound.playUiClick();
    this.dom.speedLabel.textContent = `${this.speedMultiplier}× Hız`;
    this.dom.speedBtn.setAttribute('aria-pressed', String(this.speedMultiplier === 2));
    this.dom.pauseSpeedBtn.textContent = `Hız · ${this.speedMultiplier}×`;
    this.dom.pauseSpeedBtn.setAttribute('aria-pressed', String(this.speedMultiplier === 2));
  }

  setPausedState(paused) {
    this.paused = paused;
    this.dom.pauseBtn.setAttribute('aria-pressed', String(this.paused));
    this.dom.pauseLabel.textContent = this.paused ? 'Devam' : 'Durdur';
    renderPauseIcon(this.dom.iconPause, this.paused);
    this.dom.pauseSubInfo.textContent = `Bölüm ${this.grid.stageNumber}: ${this.grid.mapName} · ${this.waveManager.difficulty.label} · ${this.waveManager.currentWaveNumber}. Dalga`;
    this.syncBattleDialogs();
  }

  togglePause() {
    if (this.status !== 'playing') return;
    this.sound.playUiClick();
    this.setPausedState(!this.paused);
  }

  setTipsOpen(open) {
    this.sound.ensureContext();
    this.sound.playUiClick();
    this.tipsOpen = open;
    this.syncBattleDialogs();
  }

  syncBattleDialogs() {
    const visible = this.menuManager?.currentScreen === 'game' && !this.menuManager.transition.active;
    const target = !visible ? null : this.status !== 'playing' ? this.dom.endOverlay
      : this.tipsOpen ? this.dom.tipsOverlay : this.paused ? this.dom.pauseOverlay : null;

    if ((!visible || target) && this.dom.catInfoDialog.open) this.dom.catInfoDialog.close();

    for (const dialog of [this.dom.pauseOverlay, this.dom.tipsOverlay, this.dom.endOverlay]) {
      if (dialog === target) continue;
      if (dialog.open) dialog.close();
      dialog.hidden = true;
    }
    if (target && !target.open) {
      target.hidden = false;
      target.showModal();
    }
  }

  requestRestart() {
    this.sound.ensureContext();
    this.sound.playUiClick();
    if (this.hasUnfinishedProgress) {
      this.menuManager.confirmAction('Nöbet baştan başlasın mı?',
        'Bu nöbetteki yerleştirmeler ve dalga ilerlemesi silinecek.', 'Yeniden Başlat',
        () => this.restartGame(true));
    } else {
      this.restartGame(true);
    }
  }

  pauseInBackground() {
    this.menuManager.flushTransition();
    if (this.menuManager.currentScreen === 'game' && this.status === 'playing') this.setPausedState(true);
  }

  restartGame(showNotice = true) {
    this.grid.reset();
    clearTimeout(this.bannerTimeout);
    clearTimeout(this.toastTimeout);
    this.dom.waveBanner.hidden = true;
    this.dom.statusToast.hidden = true;
    this.economy.reset();
    this.waveManager.reset();
    this.effects.reset();

    this.cats.length = 0;
    this.pests.length = 0;
    this.projectiles.length = 0;
    this.hazards.length = 0;

    this.placingCatConfig = null;
    this.selectedCat = null;
    this.status = 'playing';
    this.hasActiveMatch = true;
    this.autoWaveTimer = 0;
    this.tipsOpen = false;
    this.setPausedState(false);

    this.syncFullHud();
    if (showNotice) {
      this.showToast('Bölüm sıfırlandı. Kedilerini yerleştir!');
    }
  }

  continueEndless() {
    this.waveManager.enableEndlessMode();
    this.status = 'playing';
    this.hasActiveMatch = true;
    this.syncBattleDialogs();
    this.syncFullHud();
    this.showToast('Sonsuz Nöbet başladı!');
  }

  syncMusicDirector() {
    const inMenu = this.menuManager && this.menuManager.currentScreen !== 'game';
    if (inMenu) {
      this.sound.setMusicState({ track: 'menu', intensity: 'full', muffled: false });
      this.sound.updateMusic();
      return;
    }

    const bossAlive = this.pests.some((p) => p.isBoss && !p.dead && !p.reachedGoal);
    const biomeTrack = this.grid.biome === 'garden' ? 'garden' : 'siege';
    const track = bossAlive ? 'boss' : biomeTrack;
    const intensity = this.waveManager.waveActive ? 'full' : 'calm';
    const muffled = Boolean(this.paused || this.status !== 'playing');

    this.sound.setMusicState({ track, intensity, muffled });
    this.sound.updateMusic();
  }

  tick(dt) {
    this.syncMusicDirector();

    if (this.menuManager) {
      this.menuManager.updateTransition(dt);
      if (this.menuManager.currentScreen !== 'game') {
        this.menuManager.tickMenu(dt);
        return;
      }
    }

    const { tipsOpen } = this;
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
    if (!this.waveManager.waveActive && this.autoWaveTimer > 0) {
      this.autoWaveTimer -= dt;
      if (this.autoWaveTimer <= 0) {
        this.startWave();
      }
    }

    this.waveManager.update(dt, (pestConfig, hpScale, speedScale, laneIndex) => {
      const route = this.grid.getRouteWaypoints(laneIndex);
      this.pests.push(new Pest(pestConfig, route, hpScale, speedScale));
    });

    this.recalculateSupportAuras();
    for (const cat of this.cats) {
      if (cat.typeId === 'ankara') {
        const rPx = cat.getRangePx(this.grid.tileSize);
        for (const pest of this.pests) {
          if (pest.hasStealth && Math.hypot(pest.x - cat.x, pest.y - cat.y) <= rPx) {
            pest.reveal(0.6);
          }
        }
      }
    }

    this.updateGroundHazards(dt);

    const pestCallbacks = {
      onBossRally: (boss) => this.handleBossRally(boss),
      onHealerPulse: (healer) => this.handleHealerPulse(healer),
      onSpitWeb: (spitter) => this.handleSpitWeb(spitter),
      onBleedTick: (pest, tickDmg, ownerCat) => {
        this.damagePest(pest, tickDmg, ownerCat, { ignoreArmor: 1, isDoT: true });
      },
    };

    for (let i = this.pests.length - 1; i >= 0; i--) {
      const pest = this.pests[i];
      pest.update(dt, pestCallbacks);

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
      let extraCalicoFood = 0;
      for (const cat of this.cats) {
        if (cat.typeId === 'calico' && cat.stats.waveEndBonus) {
          extraCalicoFood += cat.stats.waveEndBonus;
          this.effects.spawnFloatingText(
            cat.x,
            cat.y - 22,
            `+${cat.stats.waveEndBonus}`,
            '#7ef79a'
          );
        }
      }

      const totalWaveBonus = result.clearBonus + extraCalicoFood;
      this.economy.earn(totalWaveBonus);
      this.sound.playReward(true);

      this.storage.recordMatchProgress({
        mapId: this.grid.mapId,
        waveReached: result.finishedWave.number,
        killsDelta: 0,
        won: result.reachedCampaignVictory,
        difficultyId: this.waveManager.difficulty.id,
      });

      if (result.reachedCampaignVictory) {
        this.triggerEndState(true);
      } else {
        const extraNote = extraCalicoFood > 0 ? ` (+${extraCalicoFood} Calico)` : '';
        this.showToast(
          `${result.finishedWave.number}. Dalga temizlendi! +${totalWaveBonus} Mama${extraNote}`
        );
        if (this.storage.settings.autoWave && !this.gardenIntro) {
          this.autoWaveTimer = 1.5;
        }
        this.syncFullHud();
      }
    }
  }

  updateGroundHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.life -= dt;
      hz.tickAccum += dt;

      if (hz.tickAccum >= 0.25) {
        hz.tickAccum -= 0.25;
        const tickDamage = Math.max(1, Math.round(hz.dps * 0.25));

        for (const pest of this.pests) {
          if (pest.dead || pest.reachedGoal || pest.flying) continue;
          if (Math.hypot(pest.x - hz.x, pest.y - hz.y) <= hz.radius + pest.radius) {
            pest.applySlow(hz.slowFactor, 0.5);
            pest.applyCatnipMark(hz.goldBonus, 1.8);
            this.damagePest(pest, tickDamage, hz.ownerCat, {
              ignoreArmor: 0.65,
              armorShred: hz.armorMelt > 0 ? 1 : 0,
              isDoT: true,
            });
          }
        }
      }

      if (hz.life <= 0) {
        this.hazards.splice(i, 1);
      }
    }
  }

  handleBossRally(boss) {
    this.sound.playBossRoar();
    this.effects.spawnBossRoar(boss.x, boss.y, 160);
    for (const p of this.pests) {
      if (p.dead || p.reachedGoal) continue;
      if (Math.hypot(p.x - boss.x, p.y - boss.y) <= 165) {
        p.rallyBoostTimer = 2.6;
      }
    }
  }

  handleHealerPulse(healer) {
    let healedAny = false;
    for (const p of this.pests) {
      if (p.dead || p.reachedGoal || p.hp >= p.maxHp) continue;
      if (Math.hypot(p.x - healer.x, p.y - healer.y) <= 110) {
        const amt = Math.max(10, Math.round(p.maxHp * 0.09));
        if (p.receiveHeal(amt) > 0) healedAny = true;
      }
    }
    if (healedAny) {
      this.effects.spawnHealPulse(healer.x, healer.y, 98);
    }
  }

  handleSpitWeb(spitter) {
    let nearest = null;
    let bestDist = 195;
    for (const cat of this.cats) {
      if (cat.typeId === 'ankara' || cat.isWebbed) continue;
      const d = Math.hypot(cat.x - spitter.x, cat.y - spitter.y);
      if (d <= bestDist) {
        bestDist = d;
        nearest = cat;
      }
    }

    if (nearest) {
      nearest.applyWebSlow(0.4, 2.8);
      this.effects.spawnWebSpit(spitter.x, spitter.y, nearest.x, nearest.y);
      if (this.selectedCat === nearest) {
        this.renderCatInspector(nearest);
      }
    }
  }

  createCombatContext() {
    return {
      pests: this.pests,
      waveActive: this.waveManager.waveActive,
      pathPoints: this.grid.getPathTileCenters(),
      tileSize: this.grid.tileSize,
      worldWidth: this.grid.width,
      worldHeight: this.grid.height,
      sound: this.sound,
      spawnProjectile: (proj) => this.projectiles.push(proj),
      resolveMeleeSlash: (cat, primary, dmg) => this.resolveMeleeSlash(cat, primary, dmg),
      resolveYarnImpact: (proj) => this.resolveYarnImpact(proj),
      resolveThornImpact: (proj) => this.resolveThornImpact(proj),
      resolveMortarImpact: (proj) => this.resolveMortarImpact(proj),
      resolveTrapLand: (proj) => this.resolveTrapLand(proj),
      resolveSupportPulse: (cat, dmg) => this.resolveSupportPulse(cat, dmg),
      resolvePierceHit: (proj, pest) => this.resolvePierceHit(proj, pest),
      resolveChainLightning: (cat, primary, dmg) => this.resolveChainLightning(cat, primary, dmg),
    };
  }

  resolveMeleeSlash(cat, primaryTarget, baseDmg) {
    const stats = cat.stats;
    const isCrit = Math.random() < (stats.critChance || 0);
    const critMult = stats.critMult || 1.65;
    const dmg = isCrit ? Math.round(baseDmg * critMult) : baseDmg;
    const spin = Boolean(stats.spinSlash);

    this.effects.spawnClawSlash(
      cat.x,
      cat.y,
      cat.angle,
      spin ? stats.cleaveRadius : cat.getRangePx(this.grid.tileSize) * 0.46,
      cat.swipeSide,
      isCrit,
      cat.level,
      spin
    );

    const strikeCenterX = spin ? cat.x : cat.x + Math.cos(cat.angle) * 28;
    const strikeCenterY = spin ? cat.y : cat.y + Math.sin(cat.angle) * 28;
    const maxTargets = stats.maxTargets || 2;

    const hitCandidates = [primaryTarget];
    for (const pest of this.pests) {
      if (pest === primaryTarget || pest.dead || pest.reachedGoal || pest.flying) continue;
      const d = Math.hypot(pest.x - strikeCenterX, pest.y - strikeCenterY);
      if (d <= stats.cleaveRadius + pest.radius) {
        hitCandidates.push(pest);
      }
    }

    hitCandidates.slice(0, maxTargets).forEach((pest, index) => {
      const mult = index === 0 || spin ? 1 : 0.78;
      this.damagePest(pest, Math.round(dmg * mult), cat, {
        ignoreArmor: stats.armorIgnore || 0,
        critical: isCrit,
      });
    });
  }

  resolveYarnImpact(proj) {
    const lift = proj.target ? pestDrawLift(proj.target) : 0;
    this.effects.spawnYarnImpact(proj.x, proj.y + lift, proj.color, proj.splashRadius);

    if (proj.target && !proj.target.dead && !proj.target.reachedGoal) {
      proj.target.applySlow(proj.slowFactor, proj.slowDuration);
      if (proj.stunDuration > 0) proj.target.applyStun(proj.stunDuration);
      this.damagePest(proj.target, proj.damage, proj.ownerCat);
    }

    if (proj.splashRadius > 0) {
      for (const pest of this.pests) {
        if (pest === proj.target || pest.dead || pest.reachedGoal) continue;
        const d = Math.hypot(pest.x - proj.x, pest.y - proj.y);
        if (d <= proj.splashRadius + pest.radius) {
          pest.applySlow(proj.slowFactor * 0.88, proj.slowDuration * 0.88);
          if (proj.stunDuration > 0) pest.applyStun(proj.stunDuration * 0.7);
          this.damagePest(pest, Math.round(proj.damage * 0.58), proj.ownerCat);
        }
      }
    }
  }

  resolveThornImpact(proj) {
    if (!proj.target || proj.target.dead || proj.target.reachedGoal) return;
    const t = proj.target;
    t.applyBleed(proj.bleedDps, proj.bleedDuration, proj.ownerCat);
    if (proj.exposeBonus > 0) {
      t.applyExpose(proj.exposeBonus, proj.bleedDuration);
    }
    this.damagePest(t, proj.damage, proj.ownerCat, { ignoreArmor: 0.35 });
  }

  resolveMortarImpact(proj) {
    this.sound.playMortarImpact();
    this.effects.spawnMortarExplosion(proj.x, proj.y, proj.splashRadius);

    for (const pest of this.pests) {
      if (pest.dead || pest.reachedGoal || pest.flying) continue;
      const d = Math.hypot(pest.x - proj.x, pest.y - proj.y);
      if (d <= proj.splashRadius + pest.radius) {
        const falloff = d <= proj.splashRadius * 0.52 ? 1 : 0.74;
        pest.applyStun(proj.stunDuration);
        this.damagePest(pest, Math.round(proj.damage * falloff), proj.ownerCat, {
          armorShred: proj.armorShred,
        });
      }
    }

    if (proj.clusterCount > 0 && !proj.isClusterChild) {
      for (let i = 0; i < proj.clusterCount; i++) {
        const a = (Math.PI * 2 * i) / proj.clusterCount + 0.4;
        this.projectiles.push(
          new Projectile({
            kind: 'mortar',
            ownerCat: proj.ownerCat,
            x: proj.x,
            y: proj.y,
            targetX: proj.x + Math.cos(a) * 52,
            targetY: proj.y + Math.sin(a) * 52,
            flightTime: 0.25,
            damage: Math.round(proj.damage * 0.45),
            splashRadius: 52,
            armorShred: 3,
            stunDuration: 0.12,
            isClusterChild: true,
          })
        );
      }
    }
  }

  resolveTrapLand(proj) {
    this.sound.playHit(false, 'calico');
    this.effects.spawnDustPuffs(proj.x, proj.y, 9, '#b6bf86', 4);
    if (this.hazards.length >= 6) {
      this.hazards.shift();
    }
    this.hazards.push({
      x: proj.x,
      y: proj.y,
      ownerCat: proj.ownerCat,
      radius: proj.trapRadius,
      life: proj.trapDuration,
      dps: proj.damage,
      slowFactor: proj.trapSlow,
      goldBonus: proj.trapGoldBonus,
      armorMelt: proj.trapArmorMelt,
      tickAccum: 0.2,
    });
  }

  resolveSupportPulse(cat, dmg) {
    const rPx = cat.getRangePx(this.grid.tileSize);
    const pulseStun = cat.stats.pulseStun || 0;
    this.effects.spawnSupportPulse(cat.x, cat.y, rPx, pulseStun > 0);

    for (const pest of this.pests) {
      if (pest.dead || pest.reachedGoal) continue;
      if (Math.hypot(pest.x - cat.x, pest.y - cat.y) <= rPx + pest.radius) {
        pest.reveal(3.0);
        if (pulseStun > 0) {
          pest.applyStun(pulseStun);
          pest.applySlow(0.35, 1.5);
        }
        this.damagePest(pest, dmg, cat, { ignoreArmor: 0.5 });
      }
    }
  }

  resolvePierceHit(proj, pest) {
    this.effects.spawnPierceSpark(pest.x, pest.y + pestDrawLift(pest), proj.angle);
    let dmg = proj.damage;
    if (proj.bossAirBonus > 0 && (pest.isBoss || pest.flying || pest.healsAllies)) {
      dmg = Math.round(dmg * (1 + proj.bossAirBonus));
    }
    this.damagePest(pest, dmg, proj.ownerCat, {
      ignoreArmor: proj.armorIgnore,
    });
  }

  resolveChainLightning(cat, primaryTarget, baseDmg) {
    const st = cat.stats;
    const chainPoints = [{ x: cat.x, y: cat.y }];
    const visited = new Set();
    let current = primaryTarget;

    for (let hop = 0; hop < st.chainCount && current; hop++) {
      visited.add(current.id);
      chainPoints.push({ x: current.x, y: current.y + pestDrawLift(current) });

      const falloff = Math.max(0.65, 1 - hop * 0.06);
      if (st.zapStun) current.applyStun(st.zapStun);
      this.damagePest(current, Math.round(baseDmg * falloff), cat, {
        ignoreArmor: st.armorIgnore || 0.5,
      });

      let nextBest = null;
      let bestDist = st.chainRange;
      for (const candidate of this.pests) {
        if (candidate.dead || candidate.reachedGoal || candidate.isStealthed || visited.has(candidate.id)) {
          continue;
        }
        const d = Math.hypot(candidate.x - current.x, candidate.y - current.y);
        if (d <= bestDist) {
          bestDist = d;
          nextBest = candidate;
        }
      }
      current = nextBest;
    }

    this.effects.spawnChainLightning(chainPoints, Boolean(st.zapStun));
  }

  damagePest(pest, rawDamage, ownerCat, damageOptions = {}) {
    const res = pest.takeDamage(rawDamage, damageOptions);
    if (res.dealt <= 0) return;

    const lift = pestDrawLift(pest);
    if (!damageOptions.isDoT) {
      this.sound.playHit(res.resisted, ownerCat?.typeId, damageOptions.critical);
    }
    if (res.killed) {
      const rewardEarned = pest.getRewardAmount();
      if (ownerCat) ownerCat.kills += 1;
      this.economy.earn(rewardEarned);
      this.economy.recordKill();
      this.storage.recordMatchProgress({
        mapId: this.grid.mapId,
        waveReached: this.waveManager.currentWaveNumber,
        killsDelta: 1,
        won: false,
      });

      this.sound.playPestDefeat(pest.isBoss);
      this.effects.spawnPestDefeat(pest.x, pest.y, pest, rewardEarned, lift);

      if (pest.spawnOnDeath) {
        const childCfg = PEST_TYPES[pest.spawnOnDeath.type];
        if (childCfg) {
          for (let c = 0; c < pest.spawnOnDeath.count; c++) {
            const jitter = (c - 1.5) * 11;
            this.pests.push(
              new Pest(
                childCfg,
                pest.waypoints,
                this.waveManager.difficulty.hpMult,
                this.waveManager.difficulty.speedMult,
                {
                  x: pest.x + Math.cos(pest.angle) * jitter,
                  y: pest.y + Math.sin(pest.angle) * jitter,
                  waypointIndex: pest.waypointIndex,
                  pathProgress: Math.max(0, pest.pathProgress + jitter),
                  angle: pest.angle,
                }
              )
            );
          }
        }
      }

      if (this.selectedCat && this.selectedCat === ownerCat) {
        this.dom.inspCatRole.textContent = `${ownerCat.config.shortRole} · ${ownerCat.kills} Av`;
      }
    } else if (!damageOptions.isDoT) {
      this.effects.spawnPestHit(pest.x, pest.y + lift, res.resisted, damageOptions.critical);
    }
  }

  triggerEndState(isVictory) {
    this.status = isVictory ? 'victory' : 'gameover';
    this.hasActiveMatch = false;
    this.placingCatConfig = null;
    this.selectedCat = null;

    const currentIdx = MAP_ORDER.indexOf(this.grid.mapId);
    const hasNextStage = currentIdx >= 0 && currentIdx < MAP_ORDER.length - 1;

    if (isVictory) {
      this.sound.playVictory();
      this.dom.endTitle.textContent = `Bölüm ${this.grid.stageNumber} Tamamlandı!`;
      this.dom.endMessage.textContent = `${this.grid.mapName} kuşatması başarıyla püskürtüldü!`;
      this.dom.endlessBtn.hidden = false;
      this.dom.nextStageBtn.hidden = !hasNextStage;
      if (hasNextStage) {
        this.dom.nextStageBtn.textContent = `Bölüm ${this.grid.stageNumber + 1}'e Geç`;
      }
    } else {
      this.sound.playGameOver();
      this.dom.endTitle.textContent = 'Kiler İstilaya Uğradı!';
      this.dom.endMessage.textContent =
        'Haşereler savunmayı yardı! Yavaşlatma, anti-şifa ve zırh kırma dengesini kurarak tekrar dene.';
      this.dom.endlessBtn.hidden = true;
      this.dom.nextStageBtn.hidden = true;
    }

    renderEndEmblem(this.dom.endEmblemCanvas, isVictory);
    this.dom.endStatWave.textContent = this.waveManager.endlessMode
      ? `${this.waveManager.currentWaveNumber}/∞`
      : `${this.waveManager.currentWaveNumber}/${this.waveManager.maxCampaignWave}`;
    this.dom.endStatKills.textContent = String(this.economy.totalKills);
    this.dom.endStatLives.textContent = String(this.economy.lives);
    this.dom.endOverlay.dataset.result = isVictory ? 'victory' : 'defeat';
    const stars = isVictory ? this.waveManager.difficulty.stars : 0;
    this.dom.endStars.textContent = '★'.repeat(stars);
    this.dom.endStars.setAttribute('aria-label', `${stars} yıldız`);
    this.dom.endStars.hidden = !stars;
    this.syncBattleDialogs();

    this.syncFullHud();
  }

  showWaveBanner(title, subtitle, hasBoss = false) {
    clearTimeout(this.bannerTimeout);
    this.dom.waveBanner.classList.toggle('has-boss', hasBoss);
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

  pulseHudValue(el, cls) {
    if (!el) return;
    el.classList.remove('is-gain', 'is-loss');
    el.classList.add(cls);
    if (typeof el.animate === 'function') {
      const isGain = cls === 'is-gain';
      el.animate(
        isGain
          ? [
              { transform: 'scale(1)', color: '#28180b' },
              { transform: 'scale(1.18)', color: '#2a7a32' },
              { transform: 'scale(1)', color: '#28180b' },
            ]
          : [
              { transform: 'translateX(0) scale(1)', color: '#28180b' },
              { transform: 'translateX(-3px) scale(1.16)', color: '#b82e1f' },
              { transform: 'translateX(3px) scale(1.12)', color: '#b82e1f' },
              { transform: 'translateX(0) scale(1)', color: '#28180b' },
            ],
        { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
  }

  syncHudEconomy() {
    this.dom.livesValue.textContent = String(this.economy.lives);
    this.dom.foodValue.textContent = String(this.economy.food);

    if (this.economy.food > this.prevFood) {
      this.pulseHudValue(this.dom.foodValue, 'is-gain');
    }
    if (this.economy.lives < this.prevLives) {
      this.pulseHudValue(this.dom.livesValue, 'is-loss');
    }
    this.prevFood = this.economy.food;
    this.prevLives = this.economy.lives;

    for (const [id, btn] of this.rosterButtons.entries()) {
      const affordable = this.economy.canAfford(CAT_TYPES[id].cost);
      btn.classList.toggle('is-unaffordable', !affordable);
    }

    if (this.selectedCat) {
      this.syncUpgradeControls(this.selectedCat);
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

    this.dom.screenGame.classList.toggle('garden-intro', this.gardenIntro);
    this.dom.waveTitleLabel.textContent = `${waveCfg.number}. Dalga · ${waveCfg.title}`;

    if (this.waveManager.waveActive) {
      this.dom.startWaveBtn.disabled = true;
      this.dom.startWaveBtn.classList.remove('is-ready-pulse');
      this.dom.startWaveBtnText.textContent = 'Dalga Sürüyor...';
    } else {
      const ready = this.status === 'playing';
      this.dom.startWaveBtn.disabled = !ready;
      this.dom.startWaveBtn.classList.toggle('is-ready-pulse', ready);
      this.dom.startWaveBtnText.textContent = `${waveNum}. Dalgayı Başlat`;
    }
  }

  syncRosterSelection() {
    const selectedId = this.placingCatConfig ? this.placingCatConfig.id : null;
    for (const [id, btn] of this.rosterButtons.entries()) {
      const active = id === selectedId;
      btn.hidden = !this.isCatAvailable(id);
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    this.battlePagers.cats.update();

    if (this.activeSidebarTab === 'cats') {
      this.dom.placementHint.textContent = selectedId
        ? 'Yeşil çim kareyi seç'
        : 'Kedi seç ve çime yerleştir';
    }
  }

  showInspectorDetails(show) {
    this.dom.catInspectorView.classList.toggle('is-showing-stats', show);
    this.dom.inspectorDetailsBtn.setAttribute('aria-pressed', String(show));
    this.dom.inspectorDetailsBtn.textContent = show ? 'Kedi İşlemleri' : 'Bilgi ve Hedef';
  }

  syncContextSidebar() {
    this.syncGardenHint();

    const nextMode = this.selectedCat ? 'inspector' : this.placingCatConfig ? 'preview' : 'intel';
    this.dom.screenGame.dataset.context = nextMode;
    const modeChanged = nextMode !== this.lastContextMode;
    this.lastContextMode = nextMode;

    if (this.selectedCat) {
      this.dom.waveIntelView.hidden = true;
      this.dom.placementPreviewView.hidden = true;
      this.dom.catInspectorView.hidden = false;
      if (modeChanged) {
        this.showInspectorDetails(false);
        this.triggerViewSwapAnim(this.dom.catInspectorView);
      }
      this.renderCatInspector(this.selectedCat);
      return;
    }

    if (this.placingCatConfig) {
      this.dom.waveIntelView.hidden = true;
      this.dom.catInspectorView.hidden = true;
      this.dom.placementPreviewView.hidden = false;
      if (modeChanged) this.triggerViewSwapAnim(this.dom.placementPreviewView);
      this.renderPlacementPreview(this.placingCatConfig);
      return;
    }

    this.dom.placementPreviewView.hidden = true;
    this.dom.catInspectorView.hidden = true;
    this.dom.waveIntelView.hidden = false;
    if (modeChanged) this.triggerViewSwapAnim(this.dom.waveIntelView);
    this.renderWaveIntel();
  }

  syncGardenHint() {
    const wave = this.waveManager.currentWaveNumber;
    let hint = '';
    if (this.placingCatConfig) {
      hint = 'Yol kenarında bir yer seç.';
    } else if (this.gardenIntro) {
      if (this.waveActive) {
        hint = this.waveManager.activeWaveConfig.description;
      } else if (wave === 1) {
        hint = this.cats.length ? 'Tekir hazır. İlk dalgayı başlat.' : 'Tekir’i seç ve ilk virajın içine koy.';
      } else if (wave === 2) {
        hint = this.cats.some((cat) => cat.typeId === 'siyam')
          ? 'Siyam hazır. İkinci dalgayı başlat.'
          : 'Siyam’ı yol kenarına koy. Yumağı hızlı böcekleri yavaşlatır.';
      } else {
        hint = this.cats.some((cat) => cat.level > 1)
          ? 'Kediler hazır. Üçüncü dalgayı başlat.'
          : 'Sahadaki bir kediyi seç, sonra Geliştir’e bas.';
      }
    }

    if (this.dom.gardenHint.textContent !== hint) this.dom.gardenHint.textContent = hint;
  }

  triggerViewSwapAnim(el) {
    if (!el) return;
    el.classList.remove('is-swapping');
    el.classList.add('is-swapping');
    if (typeof el.animate === 'function') {
      el.animate(
        [
          { opacity: 0.4, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 185, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
  }

  renderWaveIntel() {
    const waveCfg = this.waveManager.waveActive
      ? this.waveManager.activeWaveConfig
      : this.waveManager.getUpcomingWaveConfig();

    this.dom.intelHeading.textContent = this.waveManager.waveActive
      ? `Aktif: ${waveCfg.number}. Dalga`
      : `Sıradaki: ${waveCfg.number}. Dalga`;
    this.dom.waveRewardTag.textContent = `+${waveCfg.clearBonus} Mama`;
    this.dom.intelDescription.textContent = waveCfg.description;

    const summary = this.waveManager.getWavePreviewSummary(waveCfg);
    this.dom.pestPreviewList.innerHTML = '';

    for (const { pestConfig, totalCount } of summary) {
      const row = document.createElement('div');
      row.className = 'pest-preview-item';

      const cnv = document.createElement('canvas');
      cnv.className = 'pest-preview-canvas';
      cnv.width = 36;
      cnv.height = 36;
      drawPestPortrait(cnv.getContext('2d'), pestConfig, 36, 36);

      const copy = document.createElement('div');
      copy.innerHTML = `
        <div class="pest-name-line">
          <span class="pest-preview-name">${pestConfig.name}</span>
          <span class="pest-tag-chip">${pestConfig.tag}</span>
        </div>
        <span class="pest-preview-trait">${pestConfig.trait}</span>
      `;

      const countBadge = document.createElement('span');
      countBadge.className = 'pest-preview-count';
      countBadge.textContent = `×${totalCount}`;

      row.append(cnv, copy, countBadge);
      this.dom.pestPreviewList.appendChild(row);
    }
    this.battlePagers.wave.update();
  }

  renderPlacementPreview(cfg) {
    const st = cfg.levels[0];
    this.dom.previewCatName.textContent = cfg.name;
    this.dom.previewTargetBadge.textContent = cfg.canHitFlying ? 'Kara + Hava' : 'Yalnızca Kara';
    this.dom.previewCatDesc.textContent = cfg.description;

    this.dom.previewStatGrid.innerHTML = `
      <div class="stat-cell"><dt>Hasar</dt><dd>${st.damage}</dd></div>
      <div class="stat-cell"><dt>Hız</dt><dd>${st.fireRate.toFixed(2)}/sn</dd></div>
      <div class="stat-cell"><dt>Menzil</dt><dd>${st.range.toFixed(2)} kr</dd></div>
      <div class="stat-cell"><dt>Temel Güç</dt><dd>${st.specialLabel}</dd></div>
    `;

    const [spA, spB] = cfg.specializations;
    this.dom.previewMasteryHint.innerHTML = `
      <strong>Sv.4 Uzmanlık Yolları:</strong><br/>
      • <strong>4A ${spA.title}:</strong> ${spA.specialLabel}<br/>
      • <strong>4B ${spB.title}:</strong> ${spB.specialLabel}
    `;
  }

  renderCatInspector(cat) {
    drawCatPortrait(
      this.dom.inspectorPortrait.getContext('2d'),
      cat.config,
      cat.level,
      48,
      48
    );

    this.dom.inspCatName.textContent = cat.config.name;
    this.dom.inspLevelBadge.textContent =
      cat.level === 4 ? `Sv. 4${cat.specBranch} Uzman` : `Sv. ${cat.level} / 4`;
    this.dom.inspCatRole.textContent = `${cat.config.shortRole} · ${cat.kills} Av`;

    if (cat.isWebbed) {
      this.dom.inspBuffBadge.hidden = false;
      this.dom.inspBuffBadge.textContent = 'Reçine Ağı (-%40 Hız)';
    } else if (cat.isBuffed) {
      this.dom.inspBuffBadge.hidden = false;
      this.dom.inspBuffBadge.textContent = `+${Math.round(cat.auraRateBonus * 100)}% Hız Aurası`;
    } else {
      this.dom.inspBuffBadge.hidden = true;
    }

    const st = cat.stats;
    const effRange = (st.range * (1 + cat.auraRangeBonus)).toFixed(2);
    this.dom.inspStatGrid.innerHTML = `
      <div class="stat-cell"><dt>Hasar</dt><dd>${cat.effectiveDamage}</dd></div>
      <div class="stat-cell"><dt>Hız</dt><dd>${cat.effectiveFireRate.toFixed(2)}/s</dd></div>
      <div class="stat-cell"><dt>Menzil</dt><dd>${effRange} kr</dd></div>
      <div class="stat-cell"><dt>Hedef</dt><dd>${cat.config.canHitFlying ? 'Hava+Kara' : 'Kara'}</dd></div>
    `;

    const pills = this.dom.priorityPills.querySelectorAll('[data-priority]');
    pills.forEach((pill) => {
      const active = pill.dataset.priority === cat.priority;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-checked', String(active));
    });

    this.syncUpgradeControls(cat);
    this.dom.sellBtnValue.textContent = `+${cat.sellValue} Mama`;
  }

  syncUpgradeControls(cat) {
    if (cat.canUpgradeLinear()) {
      const cur = cat.stats;
      const nxt = cat.nextLinearStats;

      this.dom.linearUpgradeBox.hidden = false;
      this.dom.masteryChoiceBox.hidden = true;
      this.dom.maxLevelBox.hidden = true;

      this.dom.nextUpgradeTitle.textContent = `Sv. ${nxt.level} · ${nxt.title}`;
      this.dom.nextUpgradeDeltas.textContent = `Hasar ${cur.damage}→${nxt.damage} · Menzil ${cur.range}→${nxt.range}`;
      this.dom.nextUpgradeSummary.textContent = nxt.upgradeSummary;

      const affordable = this.economy.canAfford(nxt.upgradeCost);
      this.dom.upgradeCatBtn.disabled = !affordable;
      this.dom.upgradeBtnTitle.textContent = `Sv. ${nxt.level} Geliştir (E)`;
      this.dom.upgradeBtnCost.textContent = `${nxt.upgradeCost} Mama`;
      return;
    }

    if (cat.isReadyForSpecialization) {
      const [spA, spB] = cat.config.specializations;
      this.dom.linearUpgradeBox.hidden = true;
      this.dom.masteryChoiceBox.hidden = false;
      this.dom.maxLevelBox.hidden = true;

      this.dom.specTitleA.textContent = `A) ${spA.title}`;
      this.dom.specCostA.textContent = `${spA.upgradeCost} M`;
      this.dom.specDescA.textContent = spA.upgradeSummary;
      this.dom.specBtnA.disabled = !this.economy.canAfford(spA.upgradeCost);

      this.dom.specTitleB.textContent = `B) ${spB.title}`;
      this.dom.specCostB.textContent = `${spB.upgradeCost} M`;
      this.dom.specDescB.textContent = spB.upgradeSummary;
      this.dom.specBtnB.disabled = !this.economy.canAfford(spB.upgradeCost);
      return;
    }

    this.dom.linearUpgradeBox.hidden = true;
    this.dom.masteryChoiceBox.hidden = true;
    this.dom.maxLevelBox.hidden = false;
    this.dom.maxMasteryTitle.textContent = `Sv. 4${cat.specBranch} · ${cat.stats.title}`;
    this.dom.maxMasteryDesc.textContent = cat.stats.upgradeSummary;
  }
}

function createBattlePager(list, normalSize, label, compactSize = normalSize) {
  let page = 0;
  const pager = document.createElement('div');
  pager.className = 'battle-pager mobile-battle-only';
  pager.hidden = true;
  pager.setAttribute('role', 'group');
  pager.setAttribute('aria-label', `${label} · Sayfalar`);
  pager.innerHTML = '<button type="button" aria-label="Önceki sayfa">‹</button><span aria-live="polite"></span><button type="button" aria-label="Sonraki sayfa">›</button>';
  const [previous, counter, next] = pager.children;
  list.after(pager);

  const compact = window.matchMedia('(max-height: 370px) and (orientation: landscape)');
  if (compactSize !== normalSize) compact.addEventListener('change', update);

  function update() {
    const pageSize = compact.matches ? compactSize : normalSize;
    const items = [...list.children].filter((item) => !item.hidden);
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    page = Math.min(page, pages - 1);
    for (const [index, item] of items.entries()) {
      item.classList.toggle('is-off-page', Math.floor(index / pageSize) !== page);
    }
    pager.hidden = list.hidden || pages <= 1;
    previous.disabled = page === 0;
    next.disabled = page === pages - 1;
    const text = `${page + 1} / ${pages}`;
    if (counter.textContent !== text) counter.textContent = text;
  }

  previous.addEventListener('click', () => { page--; update(); });
  next.addEventListener('click', () => { page++; update(); });
  return {
    update,
    reveal(item) {
      const index = Array.from(list.children).filter((child) => !child.hidden).indexOf(item);
      if (index < 0) return;
      page = Math.floor(index / (compact.matches ? compactSize : normalSize));
      update();
    },
  };
}
