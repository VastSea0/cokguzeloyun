import { CAT_ORDER, CAT_TYPES } from '../data/cats.js';
import { MAP_ORDER, MAPS } from '../data/maps.js';
import { PEST_GUIDE_ORDER, PEST_TYPES } from '../data/pests.js';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../data/waves.js';
import { Grid } from '../core/Grid.js';
import { drawCampaignChart, drawTitleGarden } from '../render/CampaignArtwork.js';
import { drawCatOnField, drawCatPortrait } from '../render/CatSprites.js';
import { drawPest, drawPestPortrait } from '../render/PestSprites.js';
import { oval, shape } from '../render/GardenScene.js';
import { Renderer } from '../render/Renderer.js';
import { SceneTransition } from '../render/SceneTransition.js';
import { drawPawShape, renderAudioIcon, renderMusicIcon, setupHiDPICanvas } from '../render/UIIcons.js';

const PEST_COUNTER_TIPS = {
  ant: 'Çevik Tekir, Gürbüz Sarman ve Alacalı Calico sıkışık karınca kollarını hızla biçer.',
  roach: 'Usta Siyam ile yavaşlatıp viraj içindeki yüksek hasarlı kedilerle durdur.',
  locust: 'Usta Siyam (%35+ yavaşlatma) çekirgelerin ileri sıçrama yeteneğini tamamen kilitler.',
  wasp: 'Yerdeki tuzaklar ve yakın dövüş işlemez! Siyam, Smokin, Ankara, Van veya Boz Duman kullan.',
  beetle: 'Gürbüz Sarman kabuk zırhını kalıcı olarak çatlatır; Asil Van Kedisi zırhı %100 yok sayar.',
  pillbug: 'Yarı canda açtığı +22 zırhlı kalkanı aşmak için Smokin kanaması veya Van delici oku idealdir.',
  healer: 'Öncelikli hedef! Hırçın Smokin kanaması şifacı böceğin iyileştirmesini %70 oranında keser.',
  spitter: 'Kedilere attığı yapışkan reçine ağını Ankara Kedisi aurası anında temizler; uzun menzilden avla!',
  spider: 'Ankara Kedisi aurası ve Alacalı Calico bulutu sinsi örümceklerin kamuflajını uzaktan bozar.',
  broodmother: 'Öldüğü noktada fırlayan 4 hızlı kurtçuk için Sarman veya Tekir kasırgası hazır tut.',
  hornetBoss: 'Hırçın Smokin zayıflatma izi + Asil Van (Sv.4B Dev Avcısı) ikilisi uçan kraliçeyi hızla eritir.',
  stagBoss: 'Kükreyerek sürüyü hızlandırır; Sarman ile zırhını kırıp Smokin ve Van ile odaklan.',
};

export class MenuManager {
  constructor(game) {
    this.game = game;
    this.storage = game.storage;
    this.sound = game.sound;

    this.currentScreen = 'mainMenu';
    this.returnScreen = 'mainMenu';

    this.selectedMapId = 'stage1';
    this.selectedDifficultyId = 'normal';

    this.codexCategory = 'cats';
    this.codexSelectedId = 'tekir';
    this.codexPreviewVariant = '1';
    this.activeShowcaseCanvas = null;

    this.menuTime = 0;
    this.campaignMapDpr = 0;
    this.mapThumbCache = new Map();

    this.collectMenuDom();
    this.createCampaignControls();
    this.transition = new SceneTransition(this.dom.transitionCanvas);
    this.renderTitleIllustration();
    window.addEventListener('resize', () => {
      this.renderTitleIllustration();
      if (this.currentScreen === 'stageSelect') this.renderOverlandCampaignMap();
    });
    this.renderMenuIcons();
    this.bindMenuEvents();
    this.buildStageSelectUI();
    this.buildCodexGrid();
    this.syncSettingsControls();
    this.showScreen('mainMenu');
  }

  collectMenuDom() {
    this.dom = {
      screens: {
        mainMenu: document.getElementById('screenMainMenu'),
        stageSelect: document.getElementById('screenStageSelect'),
        codex: document.getElementById('screenCodex'),
        settings: document.getElementById('screenSettings'),
        game: document.getElementById('screenGame'),
      },
      titleGardenCanvas: document.getElementById('titleGardenCanvas'),
      transitionCanvas: document.getElementById('transitionCanvas'),
      menuHeroCrest: document.getElementById('menuHeroCrest'),
      iconMenuMusic: document.getElementById('iconMenuMusic'),
      menuMusicBtn: document.getElementById('menuMusicBtn'),
      menuMusicLabel: document.getElementById('menuMusicLabel'),
      iconMenuAudio: document.getElementById('iconMenuAudio'),
      menuQuickMuteBtn: document.getElementById('menuQuickMuteBtn'),
      menuQuickMuteLabel: document.getElementById('menuQuickMuteLabel'),

      iconPlankResume: document.getElementById('iconPlankResume'),
      iconPlankPlay: document.getElementById('iconPlankPlay'),
      iconPlankCodex: document.getElementById('iconPlankCodex'),
      iconPlankSettings: document.getElementById('iconPlankSettings'),

      menuResumeBtn: document.getElementById('menuResumeBtn'),
      menuPlayBtn: document.getElementById('menuPlayBtn'),
      menuCodexBtn: document.getElementById('menuCodexBtn'),
      menuSettingsBtn: document.getElementById('menuSettingsBtn'),

      codexItemPicker: document.getElementById('codexItemPicker'),
      codexSectionPicker: document.getElementById('codexSectionPicker'),
      settingsPages: document.getElementById('settingsPages'),
      campaignDifficultyPicker: document.getElementById('campaignDifficultyPicker'),
      stageInfoBtn: document.getElementById('stageInfoBtn'),
      stageInfoDialog: document.getElementById('stageInfoDialog'),
      stageInfoTitle: document.getElementById('stageInfoTitle'),
      stageInfoCopy: document.getElementById('stageInfoCopy'),
      stageBackBtn: document.getElementById('stageBackBtn'),
      stageResumeBtn: document.getElementById('stageResumeBtn'),
      actionConfirm: document.getElementById('actionConfirm'),
      confirmTitle: document.getElementById('confirmTitle'),
      confirmBody: document.getElementById('confirmBody'),
      confirmAccept: document.getElementById('confirmAccept'),
      saveStatus: document.getElementById('saveStatus'),
      campaignStarsSummary: document.getElementById('campaignStarsSummary'),
      campaignMapCanvas: document.getElementById('campaignMapCanvas'),
      campaignStagePins: document.getElementById('campaignStagePins'),
      campaignStagePicker: document.getElementById('campaignStagePicker'),
      campaignPrevStage: document.getElementById('campaignPrevStage'),
      campaignNextStage: document.getElementById('campaignNextStage'),
      campaignDifficultySummary: document.getElementById('campaignDifficultySummary'),
      selectedStageThumb: document.getElementById('selectedStageThumb'),
      briefBiomeLabel: document.getElementById('briefBiomeLabel'),
      briefStageTitle: document.getElementById('briefStageTitle'),
      briefWaveBadge: document.getElementById('briefWaveBadge'),
      briefRouteTag: document.getElementById('briefRouteTag'),
      briefBestWave: document.getElementById('briefBestWave'),
      briefStageDesc: document.getElementById('briefStageDesc'),
      difficultySelector: document.getElementById('difficultySelector'),
      launchMatchBtn: document.getElementById('launchMatchBtn'),

      codexBackBtn: document.getElementById('codexBackBtn'),
      codexTabCats: document.getElementById('codexTabCats'),
      codexTabPests: document.getElementById('codexTabPests'),
      codexGrid: document.getElementById('codexGrid'),
      codexDetailPane: document.getElementById('codexDetailPane'),

      settingsBackBtn: document.getElementById('settingsBackBtn'),
      setVolumeSlider: document.getElementById('setVolumeSlider'),
      setVolumeLabel: document.getElementById('setVolumeLabel'),
      setMuteToggle: document.getElementById('setMuteToggle'),
      setTestSoundBtn: document.getElementById('setTestSoundBtn'),
      setMusicSlider: document.getElementById('setMusicSlider'),
      setMusicVolLabel: document.getElementById('setMusicVolLabel'),
      setMusicToggle: document.getElementById('setMusicToggle'),
      setShakeToggle: document.getElementById('setShakeToggle'),
      setNumbersToggle: document.getElementById('setNumbersToggle'),
      setAutoWaveToggle: document.getElementById('setAutoWaveToggle'),
      resetSaveBtn: document.getElementById('resetSaveBtn'),
    };
  }

  renderTitleIllustration() {
    setupHiDPICanvas(this.dom.titleGardenCanvas, 1440, 960, ctx => {
      ctx.scale(1.5, 1.5);
      drawTitleGarden(ctx);
    });
  }

  renderMenuIcons() {
    setupHiDPICanvas(this.dom.menuHeroCrest, 92, 92, (ctx) => {
      ctx.lineJoin = 'round';
      shape(ctx, '#c38238', 'M13 22 Q45 19 46 7 Q63 20 79 20 L77 57 Q69 74 46 86 Q18 72 13 57Z', '#412c23', 4);
      shape(ctx, '#eeb659', 'M19 26 Q39 24 46 15 Q58 25 73 25 L70 55 Q63 67 46 77 Q25 67 20 54Z', '#e4a858', 1.8);
      oval(ctx, 46, 43, 24, 22, '#654328');
      drawPawShape(ctx, 46, 43, 1.58, '#fff7e5');
    });

    setupHiDPICanvas(this.dom.iconPlankPlay, 28, 28, (ctx) => {
      ctx.fillStyle = '#fff9ec';
      ctx.strokeStyle = '#5c2b04';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6, 4);
      ctx.lineTo(24, 14);
      ctx.lineTo(6, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    setupHiDPICanvas(this.dom.iconPlankResume, 26, 26, (ctx) => {
      drawPawShape(ctx, 13, 13.5, 0.95, '#f6fff4');
    });

    setupHiDPICanvas(this.dom.iconPlankCodex, 26, 26, (ctx) => {
      ctx.fillStyle = '#f5dfb2';
      ctx.strokeStyle = '#241205';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(4, 3, 18, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b8432e';
      ctx.fillRect(7, 3, 3.5, 20);
    });

    setupHiDPICanvas(this.dom.iconPlankSettings, 26, 26, (ctx) => {
      ctx.strokeStyle = '#f5dfb2';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(13, 13, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(13 + Math.cos(a) * 7.2, 13 + Math.sin(a) * 7.2);
        ctx.lineTo(13 + Math.cos(a) * 10.4, 13 + Math.sin(a) * 10.4);
        ctx.stroke();
      }
    });

    this.syncMenuMutePill();
  }

  syncMenuMutePill() {
    renderAudioIcon(this.dom.iconMenuAudio, this.sound.muted);
    this.dom.menuQuickMuteLabel.textContent = this.sound.muted ? 'Sessiz' : 'Ses Açık';

    const musicOn = this.sound.music.enabled && !this.sound.muted;
    renderMusicIcon(this.dom.iconMenuMusic, musicOn);
    this.dom.menuMusicBtn.setAttribute('aria-pressed', String(musicOn));
    this.dom.menuMusicLabel.textContent = musicOn ? '8-Bit Müzik' : 'Müzik Kapalı';
  }

  /**
   * Ekran değişimini anında uygular ve üstüne illüstratif kapak/yaprak sahne geçişini oynatır.
   * Kapanma aşamasında eski sahnenin yerine yeni ekran mühür arkasından açılır.
   */
  navigateTo(screenName, options = {}) {
    if (this.transition.active) return;
    const {
      title = '',
      subtitle = '',
      biome = MAPS[this.selectedMapId]?.biome || 'garden',
      isMajor = false,
      beforeShow = null,
    } = options;

    this.transition.play({
      title,
      subtitle,
      biome,
      isMajor,
      onMidpoint: () => {
        if (typeof beforeShow === 'function') beforeShow();
        this.showScreen(screenName);
      },
    });
    if (this.transition.active) {
      for (const screen of Object.values(this.dom.screens)) screen.inert = true;
    }
    this.game.syncBattleDialogs();
  }

  transitionToMatch(mapId, difficultyId) {
    const cfg = MAPS[mapId] || MAPS.stage1;
    const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
    this.selectedMapId = cfg.id;
    this.selectedDifficultyId = diff.id;

    this.navigateTo('game', {
      title: `Bölüm ${cfg.stageNumber}: ${cfg.name}`,
      subtitle: `${cfg.biomeLabel} · ${diff.label} Zorluk · ${cfg.waveCount} Dalga`,
      biome: cfg.biome,
      isMajor: true,
      beforeShow: () => {
        this.game.startNewMatch(cfg.id, diff.id);
      },
    });
  }

  flushTransition() {
    if (this.transition && this.transition.active) {
      if (!this.transition.midpointFired && typeof this.transition.onMidpoint === 'function') {
        this.transition.midpointFired = true;
        this.transition.onMidpoint();
      }
      this.transition.active = false;
      this.transition.phase = 'idle';
      if (this.transition.canvas) this.transition.canvas.hidden = true;
      this.finishScreenTransition();
    }
  }

  finishScreenTransition() {
    for (const screen of Object.values(this.dom.screens)) screen.inert = false;
    this.game.syncBattleDialogs();

    if (!document.querySelector('dialog[open]')) {
      const heading = this.dom.screens[this.currentScreen].querySelector('h1, h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  updateTransition(dt) {
    if (this.transition) {
      const wasActive = this.transition.active;
      this.transition.updateAndRender(dt);
      if (wasActive && !this.transition.active) this.finishScreenTransition();
    }
  }

  bindMenuEvents() {
    this.dom.menuMusicBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      const next = !this.sound.music.enabled;
      this.game.applyMusicSettings({ enabled: next });
      if (next && !this.sound.muted) this.sound.playUiClick();
    });

    this.dom.menuQuickMuteBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.game.applyAudioSettings({ volume: this.sound.volume, muted: !this.sound.muted });
      this.syncMenuMutePill();
      if (!this.sound.muted) this.sound.playUiClick();
    });

    this.dom.menuResumeBtn.addEventListener('click', () => this.resumeMatch());
    this.dom.stageResumeBtn.addEventListener('click', () => this.resumeMatch());
    this.dom.actionConfirm.addEventListener('close', () => {
      const action = this.pendingConfirmation;
      this.pendingConfirmation = null;
      if (this.dom.actionConfirm.returnValue === 'accept') action?.();
    });

    this.dom.menuPlayBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.navigateTo('stageSelect', {
        title: 'Bahçe Seferi Haritası',
        biome: MAPS[this.selectedMapId]?.biome || 'garden',
      });
    });

    this.dom.menuCodexBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.openCodex('mainMenu');
    });

    this.dom.menuSettingsBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.openSettings('mainMenu');
    });

    this.dom.stageBackBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.navigateTo('mainMenu', { biome: 'garden' });
    });

    this.dom.launchMatchBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      const { selectedMapId, selectedDifficultyId } = this;
      const launch = () => {
        this.sound.playWaveStart(false);
        this.transitionToMatch(selectedMapId, selectedDifficultyId);
      };
      if (this.game.hasUnfinishedProgress) {
        this.confirmAction('Yeni bir nöbet başlasın mı?', 'Açık olan nöbet sona erecek.', 'Yeni Nöbet Başlat', launch);
      } else {
        launch();
      }
    });

    this.dom.settingsPages.addEventListener('click', (event) => {
      const button = event.target.closest('[data-settings-page]');
      if (!button) return;
      this.dom.settingsPages.nextElementSibling.querySelector('.settings-grid').dataset.page = button.dataset.settingsPage;
      for (const tab of this.dom.settingsPages.children) tab.setAttribute('aria-pressed', String(tab === button));
      this.sound.playUiClick();
    });

    this.dom.stageInfoBtn.addEventListener('click', () => {
      const stage = MAPS[this.selectedMapId];
      this.dom.stageInfoTitle.textContent = stage.name;
      this.dom.stageInfoCopy.textContent = stage.description;
      this.dom.stageInfoDialog.showModal();
    });

    this.dom.codexItemPicker.addEventListener('change', () => {
      this.sound.playUiClick();
      this.codexSelectedId = this.dom.codexItemPicker.value;
      this.codexPreviewVariant = '1';
      this.buildCodexGrid();
    });
    this.dom.codexSectionPicker.addEventListener('change', () => {
      const section = this.dom.codexSectionPicker.value;
      this.dom.codexDetailPane.dataset.section = section;
      if (this.codexCategory === 'cats') {
        this.codexPreviewVariant = section === 'overview' ? '1' : section;
        this.renderActiveCodexShowcase();
      }
      this.sound.playUiClick();
    });

    this.dom.codexBackBtn.addEventListener('click', () => this.goBack());

    this.dom.codexTabCats.addEventListener('click', () => {
      this.sound.playUiClick();
      this.dom.codexSectionPicker.replaceChildren();
      this.codexCategory = 'cats';
      this.codexSelectedId = CAT_ORDER[0];
      this.codexPreviewVariant = '1';
      this.syncCodexTabs();
      this.buildCodexGrid();
    });

    this.dom.codexTabPests.addEventListener('click', () => {
      this.sound.playUiClick();
      this.dom.codexSectionPicker.replaceChildren();
      this.codexCategory = 'pests';
      this.codexSelectedId = PEST_GUIDE_ORDER[0];
      this.syncCodexTabs();
      this.buildCodexGrid();
    });

    this.dom.settingsBackBtn.addEventListener('click', () => this.goBack());

    this.dom.setVolumeSlider.addEventListener('input', (e) => {
      this.sound.ensureContext();
      const pct = Number(e.target.value);
      this.game.applyAudioSettings({ volume: pct / 100, muted: pct === 0 ? this.sound.muted : false });
      this.syncSettingsControls();
      this.syncMenuMutePill();
    });

    this.dom.setMuteToggle.addEventListener('click', () => {
      this.sound.ensureContext();
      const nextMuted = !this.sound.muted;
      this.game.applyAudioSettings({ volume: this.sound.volume, muted: nextMuted });
      if (!nextMuted) this.sound.playUiClick();
      this.syncSettingsControls();
      this.syncMenuMutePill();
    });

    this.dom.setTestSoundBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUpgrade(false);
    });

    this.dom.setMusicSlider.addEventListener('input', (e) => {
      this.sound.ensureContext();
      const pct = Number(e.target.value);
      this.game.applyMusicSettings({
        musicVolume: pct / 100,
        enabled: pct > 0 ? true : this.sound.music.enabled,
      });
    });

    this.dom.setMusicToggle.addEventListener('click', () => {
      this.sound.ensureContext();
      const next = !this.sound.music.enabled;
      this.game.applyMusicSettings({ enabled: next });
      if (next && !this.sound.muted) this.sound.playUiClick();
    });

    this.dom.setShakeToggle.addEventListener('click', () => {
      this.sound.playUiClick();
      const next = !this.storage.settings.screenShake;
      this.storage.updateSetting('screenShake', next);
      this.game.effects.enableShake = next;
      this.syncSettingsControls();
    });

    this.dom.setNumbersToggle.addEventListener('click', () => {
      this.sound.playUiClick();
      const next = !this.storage.settings.floatingNumbers;
      this.storage.updateSetting('floatingNumbers', next);
      this.game.effects.enableFloatingNumbers = next;
      this.syncSettingsControls();
    });

    this.dom.setAutoWaveToggle.addEventListener('click', () => {
      this.sound.playUiClick();
      const next = !this.storage.settings.autoWave;
      this.storage.updateSetting('autoWave', next);
      this.syncSettingsControls();
    });

    this.dom.resetSaveBtn.addEventListener('click', () => {
      this.confirmAction('Sefer ilerlemesi silinsin mi?',
        'Yıldızlar, zaferler ve bölüm rekorları silinecek. Ayarların saklanacak.', 'İlerlemeyi Sil', () => {
          this.storage.resetProgress();
          this.sound.playSell();
          this.dom.saveStatus.textContent = 'Sefer ilerlemesi sıfırlandı.';
          this.dom.saveStatus.hidden = false;
        });
    });
  }

  get confirmOpen() {
    return this.dom.actionConfirm.open;
  }

  confirmAction(title, body, label, action) {
    const { actionConfirm, confirmTitle, confirmBody, confirmAccept } = this.dom;
    if (actionConfirm.open || this.pendingConfirmation || this.transition.active) return;
    this.pendingConfirmation = action;
    confirmTitle.textContent = title;
    confirmBody.textContent = body;
    confirmAccept.textContent = label;
    actionConfirm.returnValue = 'cancel';
    actionConfirm.showModal();
  }

  closeConfirmation() {
    if (!this.confirmOpen) return false;
    this.dom.actionConfirm.close('cancel');
    return true;
  }

  resumeMatch() {
    if (!this.game.hasActiveMatch) return;
    this.sound.ensureContext();
    this.sound.playUiClick();
    this.navigateTo('game', {
      biome: this.game.grid.biome,
      beforeShow: () => this.game.setPausedState(false),
    });
  }

  goBack() {
    if (this.dom.stageInfoDialog.open) {
      this.dom.stageInfoDialog.close();
      return true;
    }
    if (this.currentScreen === 'mainMenu') return false;
    this.sound.playUiClick();
    const fromDetail = this.currentScreen === 'settings' || this.currentScreen === 'codex';
    this.navigateTo(fromDetail ? this.returnScreen : 'mainMenu', { biome: this.game.grid.biome });
    return true;
  }

  openCodex(fromScreen = 'mainMenu', initialCategory = 'cats', initialId = null) {
    this.returnScreen = fromScreen;
    this.dom.codexSectionPicker.replaceChildren();
    this.codexCategory = initialCategory;
    this.codexSelectedId =
      initialId || (initialCategory === 'cats' ? CAT_ORDER[0] : PEST_GUIDE_ORDER[0]);

    this.navigateTo('codex', {
      biome: this.game.grid.biome,
      beforeShow: () => {
        this.syncCodexTabs();
        this.buildCodexGrid();
      },
    });
  }

  openSettings(fromScreen = 'mainMenu') {
    this.returnScreen = fromScreen;
    this.navigateTo('settings', {
      biome: this.game.grid.biome,
      beforeShow: () => {
        this.syncSettingsControls();
      },
    });
  }

  showScreen(screenName) {
    this.currentScreen = screenName;
    for (const [key, el] of Object.entries(this.dom.screens)) {
      el.hidden = key !== screenName;
    }

    this.game.syncBattleDialogs();
    if (screenName === 'settings') this.dom.saveStatus.hidden = true;
    if (screenName === 'mainMenu') {
      this.syncMenuMutePill();
      this.refreshResumeButton();
    } else if (screenName === 'stageSelect') {
      this.buildStageSelectUI();
    } else if (screenName === 'codex') {
      this.renderActiveCodexShowcase();
    }
  }

  refreshResumeButton() {
    const active = this.game.hasActiveMatch;
    this.dom.menuResumeBtn.hidden = !active;
    if (active) {
      const { stageNumber, mapName } = this.game.grid;
      this.dom.menuResumeBtn.title = `Bölüm ${stageNumber} · ${mapName} · ${this.game.waveManager.currentWaveNumber}. dalga`;
    }
  }

  createCampaignControls() {
    const { campaignStagePins, campaignStagePicker, campaignPrevStage, campaignNextStage, difficultySelector } = this.dom;
    for (const id of MAP_ORDER) {
      const { name, stageNumber, worldPos } = MAPS[id];
      campaignStagePicker.add(new Option(`${stageNumber}. ${name}`, id));
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'campaign-pin';
      pin.dataset.map = id;
      pin.style.left = `${worldPos.x * 100}%`;
      pin.style.top = `${worldPos.y * 100}%`;
      pin.innerHTML = `<span class="campaign-pin-number" aria-hidden="true">${stageNumber}</span>
        <span class="campaign-pin-stars" aria-hidden="true"></span>
        <span class="campaign-pin-name" aria-hidden="true">${name}</span>`;
      pin.addEventListener('click', () => this.selectCampaignStage(id));
      campaignStagePins.appendChild(pin);
    }
    campaignStagePicker.addEventListener('change', () => this.selectCampaignStage(campaignStagePicker.value));
    campaignPrevStage.addEventListener('click', () => this.selectCampaignStage(MAP_ORDER[MAP_ORDER.indexOf(this.selectedMapId) - 1]));
    campaignNextStage.addEventListener('click', () => this.selectCampaignStage(MAP_ORDER[MAP_ORDER.indexOf(this.selectedMapId) + 1]));

    this.dom.campaignDifficultyPicker.addEventListener('change', () => {
      this.selectedDifficultyId = this.dom.campaignDifficultyPicker.value;
      this.updateCampaignDifficulty();
      this.sound.playUiClick();
    });
    for (const id of DIFFICULTY_ORDER) {
      const difficulty = DIFFICULTIES[id];
      this.dom.campaignDifficultyPicker.add(new Option(`${difficulty.label} · ${difficulty.stars} ★`, id));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diff-select-card';
      button.dataset.difficulty = id;
      button.innerHTML = `<strong>${difficulty.label.replace(' (1 Can)', '')}</strong><span>${difficulty.stars} ★</span>`;
      button.setAttribute('aria-label', `${difficulty.label}, ${difficulty.stars} yıldız`);
      button.addEventListener('click', () => {
        this.sound.playUiClick();
        this.selectedDifficultyId = id;
        this.updateCampaignDifficulty();
      });
      difficultySelector.appendChild(button);
    }
  }

  selectCampaignStage(id) {
    if (!MAPS[id] || id === this.selectedMapId) return;
    this.sound.playUiClick();
    this.selectedMapId = id;
    this.buildStageSelectUI();
  }

  buildStageSelectUI() {
    const { starsByMap, bestWaves } = this.storage.stats;
    const totalStars = MAP_ORDER.reduce((sum, id) => sum + (starsByMap[id] || 0), 0);
    this.dom.campaignStarsSummary.textContent = `★ ${totalStars} / ${MAP_ORDER.length * 3} Yıldız`;

    this.renderOverlandCampaignMap();
    for (const pin of this.dom.campaignStagePins.children) {
      const { id, name, stageNumber } = MAPS[pin.dataset.map];
      const earned = starsByMap[id] || 0;
      pin.classList.toggle('is-cleared', earned > 0);
      pin.setAttribute('aria-pressed', String(id === this.selectedMapId));
      pin.setAttribute('aria-label', `Bölüm ${stageNumber}, ${name}${earned ? `, ${earned} yıldız` : ''}`);
      pin.querySelector('.campaign-pin-stars').textContent = '★'.repeat(earned);
    }

    const selectedCfg = MAPS[this.selectedMapId];
    this.dom.campaignStagePicker.value = selectedCfg.id;
    const stageIndex = MAP_ORDER.indexOf(selectedCfg.id);
    this.dom.campaignPrevStage.disabled = stageIndex === 0;
    this.dom.campaignNextStage.disabled = stageIndex === MAP_ORDER.length - 1;

    const canResume = this.game.hasActiveMatch && this.game.grid.mapId === selectedCfg.id;
    this.dom.stageResumeBtn.hidden = !canResume;
    this.dom.stageResumeBtn.textContent = canResume
      ? `Devam Et · ${this.game.waveManager.currentWaveNumber}. dalga`
      : 'Nöbete Devam Et';
    this.dom.launchMatchBtn.querySelector('span').textContent = canResume ? 'Baştan Başla' : 'Nöbete Başla';
    this.renderCachedMapThumbnail(this.dom.selectedStageThumb, selectedCfg, 320, 190);

    this.dom.briefBiomeLabel.textContent = `Bölüm ${selectedCfg.stageNumber} · ${selectedCfg.biomeLabel}`;
    this.dom.briefStageTitle.textContent = selectedCfg.name;
    this.dom.briefWaveBadge.textContent = selectedCfg.waveCount;
    this.dom.briefRouteTag.textContent = selectedCfg.paths.length;
    this.dom.briefRouteTag.title = selectedCfg.difficultyTag;
    const bestWave = bestWaves[selectedCfg.id];
    this.dom.briefBestWave.textContent = bestWave ? `${bestWave} / ${selectedCfg.waveCount}` : '–';
    this.dom.briefBestWave.setAttribute('aria-label', bestWave ? `${bestWave} dalga` : 'Henüz oynanmadı');
    this.dom.briefStageDesc.textContent = selectedCfg.description;
    this.updateCampaignDifficulty();
  }

  updateCampaignDifficulty() {
    const selectedCfg = MAPS[this.selectedMapId];
    const difficulty = DIFFICULTIES[this.selectedDifficultyId];
    this.dom.campaignDifficultyPicker.value = this.selectedDifficultyId;
    const laneStipend = Math.max(0, (selectedCfg.paths.length - 1) * 45) + (selectedCfg.bonusStartFood || 0);
    for (const button of this.dom.difficultySelector.children) {
      button.setAttribute('aria-pressed', String(button.dataset.difficulty === this.selectedDifficultyId));
    }
    this.dom.campaignDifficultySummary.textContent =
      `${difficulty.startFood + laneStipend} Mama · ${difficulty.startLives} Can · ×${difficulty.hpMult.toLocaleString('tr')} Haşere Canı`;
  }

  renderCachedMapThumbnail(canvas, mapConfig, w, h) {
    let bgCanvas = this.mapThumbCache.get(mapConfig.id);
    if (!bgCanvas) {
      const tempGrid = new Grid(12, 8, 80, mapConfig);
      const offscreen = document.createElement('canvas');
      const tempRenderer = new Renderer(offscreen, tempGrid);
      bgCanvas = tempRenderer.bgCanvas;
      this.mapThumbCache.set(mapConfig.id, bgCanvas);
    }
    setupHiDPICanvas(canvas, w, h, (ctx) => {
      ctx.drawImage(bgCanvas, 0, 0, w, h);
    });
  }

  renderOverlandCampaignMap() {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (this.campaignMapDpr === dpr) return;
    this.campaignMapDpr = dpr;
    const points = MAP_ORDER.map((id) => MAPS[id].worldPos);
    setupHiDPICanvas(this.dom.campaignMapCanvas, 760, 480, (ctx) => drawCampaignChart(ctx, points));
  }

  syncCodexTabs() {
    const isCats = this.codexCategory === 'cats';
    this.dom.codexTabCats.classList.toggle('is-active', isCats);
    this.dom.codexTabPests.classList.toggle('is-active', !isCats);
    this.dom.codexTabCats.setAttribute('aria-pressed', String(isCats));
    this.dom.codexTabPests.setAttribute('aria-pressed', String(!isCats));
  }

  buildCodexGrid() {
    const focused = this.dom.codexGrid.contains(document.activeElement);
    this.dom.codexGrid.innerHTML = '';
    const ids = this.codexCategory === 'cats' ? CAT_ORDER : PEST_GUIDE_ORDER;

    const { codexItemPicker, codexSectionPicker, codexDetailPane } = this.dom;
    const isCat = this.codexCategory === 'cats';
    codexItemPicker.replaceChildren(...ids.map((id) => new Option((isCat ? CAT_TYPES : PEST_TYPES)[id].name, id)));
    codexItemPicker.value = this.codexSelectedId;
    if (!codexSectionPicker.length) {
      codexSectionPicker.add(new Option('Genel Bakış', 'overview'));
      for (const value of isCat ? ['1', '2', '3', '4A', '4B'] : ['stats', 'tactics']) {
        codexSectionPicker.add(new Option(isCat ? `Seviye ${value}` : (value === 'stats' ? 'İstatistik' : 'Taktik'), value));
      }
    }
    codexDetailPane.dataset.section = codexSectionPicker.value;
    if (isCat && codexSectionPicker.value !== 'overview') this.codexPreviewVariant = codexSectionPicker.value;

    for (const id of ids) {
      const itemCfg = isCat ? CAT_TYPES[id] : PEST_TYPES[id];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `codex-tile${id === this.codexSelectedId ? ' is-selected' : ''}`;
      btn.setAttribute('aria-pressed', String(id === this.codexSelectedId));

      const cnv = document.createElement('canvas');
      cnv.width = 44;
      cnv.height = 44;
      if (isCat) {
        drawCatPortrait(cnv.getContext('2d'), itemCfg, 2, 44, 44);
      } else {
        drawPestPortrait(cnv.getContext('2d'), itemCfg, 44, 44);
      }

      const label = document.createElement('span');
      label.className = 'codex-tile-name';
      label.textContent = itemCfg.name;

      const sub = document.createElement('small');
      sub.className = 'codex-tile-sub';
      sub.textContent = isCat ? `${itemCfg.cost} Mama` : itemCfg.tag;

      btn.append(cnv, label, sub);
      btn.addEventListener('click', () => {
        this.sound.playUiClick();
        this.codexSelectedId = id;
        this.codexPreviewVariant = '1';
        this.buildCodexGrid();
        if (window.matchMedia('(max-width: 680px)').matches) {
          this.dom.codexDetailPane.scrollIntoView({ block: 'nearest' });
        }
      });

      this.dom.codexGrid.appendChild(btn);
      if (focused && id === this.codexSelectedId) btn.focus({ preventScroll: true });
    }

    this.renderCodexDetail();
  }

  renderCodexDetail() {
    const pane = this.dom.codexDetailPane;
    pane.innerHTML = '';

    if (this.codexCategory === 'cats') {
      const cfg = CAT_TYPES[this.codexSelectedId];
      const airText = cfg.canHitFlying ? 'Kara + Hava Hedefleri' : 'Yalnızca Kara Hedefleri';

      const topHero = document.createElement('div');
      topHero.className = 'codex-hero';

      const showcaseCanvas = document.createElement('canvas');
      showcaseCanvas.className = 'codex-showcase-canvas';
      this.activeShowcaseCanvas = showcaseCanvas;
      renderCatVariantShowcase(showcaseCanvas, cfg, this.codexPreviewVariant, this.menuTime);

      const heroCopy = document.createElement('div');
      heroCopy.className = 'codex-hero-copy';
      heroCopy.innerHTML = `
        <div class="codex-badges-row">
          <span class="codex-tag codex-tag--amber">${cfg.cost} Mama</span>
          <span class="codex-tag ${cfg.canHitFlying ? 'codex-tag--sky' : 'codex-tag--earth'}">${airText}</span>
          <span class="codex-tag">Kısayol [${cfg.key}]</span>
        </div>
        <h3>${cfg.name}</h3>
        <p class="codex-role-line">${cfg.role}</p>
        <p class="codex-desc">${cfg.description}</p>
      `;

      const variantSwitch = document.createElement('div');
      variantSwitch.className = 'variant-switcher';
      for (const v of ['1', '2', '3', '4A', '4B']) {
        const vb = document.createElement('button');
        vb.type = 'button';
        vb.className = `variant-pill${this.codexPreviewVariant === v ? ' is-active' : ''}`;
        vb.setAttribute('aria-pressed', String(this.codexPreviewVariant === v));
        vb.textContent = v.startsWith('4') ? `Sv.${v} Uzman` : `Sv.${v}`;
        vb.addEventListener('click', () => {
          this.sound.playUiClick();
          this.codexPreviewVariant = v;
          renderCatVariantShowcase(showcaseCanvas, cfg, v, this.menuTime);
          variantSwitch.querySelectorAll('.variant-pill').forEach((el) => {
            el.classList.toggle('is-active', el === vb);
            el.setAttribute('aria-pressed', String(el === vb));
          });
        });
        variantSwitch.appendChild(vb);
      }
      heroCopy.appendChild(variantSwitch);
      topHero.append(showcaseCanvas, heroCopy);

      const treeBox = document.createElement('div');
      treeBox.className = 'codex-tree';
      treeBox.innerHTML = `<h4 class="codex-section-heading">Yükseltme Basamakları ve Sv.4 Uzmanlık Dalları</h4>`;

      const linearList = document.createElement('div');
      linearList.className = 'codex-tier-list';
      for (const lv of cfg.levels) {
        const costTxt = lv.level === 1 ? `Kurulum: ${cfg.cost} Mama` : `+${lv.upgradeCost} Mama`;
        const row = document.createElement('div');
        row.className = 'codex-tier-row';
        row.dataset.level = lv.level;
        row.innerHTML = `
          <div class="codex-tier-head">
            <strong>Sv. ${lv.level} · ${lv.title}</strong>
            <span class="codex-tier-cost">${costTxt}</span>
          </div>
          <p>${lv.upgradeSummary}</p>
          <span class="codex-tier-stats">Hasar: ${lv.damage} · Hız: ${lv.fireRate}/sn · Menzil: ${lv.range} kr · ${lv.specialLabel}</span>
        `;
        linearList.appendChild(row);
      }

      const specSplit = document.createElement('div');
      specSplit.className = 'codex-spec-split';
      for (const sp of cfg.specializations) {
        const spCard = document.createElement('div');
        spCard.className = `codex-spec-card codex-spec-card--${sp.branch}`;
        spCard.dataset.level = `4${sp.branch}`;
        spCard.innerHTML = `
          <div class="codex-tier-head">
            <strong>Sv. 4${sp.branch} · ${sp.title}</strong>
            <span class="codex-tier-cost">+${sp.upgradeCost} Mama</span>
          </div>
          <p>${sp.upgradeSummary}</p>
          <span class="codex-tier-stats">Hasar: ${sp.damage} · Hız: ${sp.fireRate}/sn · Menzil: ${sp.range} kr</span>
        `;
        specSplit.appendChild(spCard);
      }

      treeBox.append(linearList, specSplit);
      pane.append(topHero, treeBox);
      return;
    }

    const pCfg = PEST_TYPES[this.codexSelectedId];
    const topHero = document.createElement('div');
    topHero.className = 'codex-hero';

    const showcaseCanvas = document.createElement('canvas');
    showcaseCanvas.className = 'codex-showcase-canvas';
    this.activeShowcaseCanvas = showcaseCanvas;
    renderPestShowcase(showcaseCanvas, pCfg, this.menuTime);

    const heroCopy = document.createElement('div');
    heroCopy.className = 'codex-hero-copy';
    heroCopy.innerHTML = `
      <div class="codex-badges-row">
        <span class="codex-tag codex-tag--amber">${pCfg.tag}</span>
        <span class="codex-tag ${pCfg.flying ? 'codex-tag--sky' : 'codex-tag--earth'}">${pCfg.flying ? 'Uçan Haşere' : 'Kara Haşeresi'}</span>
        <span class="codex-tag">+${pCfg.reward} Mama Ödülü</span>
      </div>
      <h3>${pCfg.name}</h3>
      <p class="codex-desc">${pCfg.trait}</p>
    `;
    topHero.append(showcaseCanvas, heroCopy);

    const statsBar = document.createElement('dl');
    statsBar.className = 'codex-pest-stats';
    statsBar.innerHTML = `
      <div><dt>Temel Can</dt><dd>${pCfg.maxHp}</dd></div>
      <div><dt>Hareket Hızı</dt><dd>${pCfg.speed} px/sn</dd></div>
      <div><dt>Kabuk Zırhı</dt><dd>${pCfg.armor}</dd></div>
      <div><dt>Kiler Hasarı</dt><dd>-${pCfg.lifeDamage} Can</dd></div>
    `;

    const counterBox = document.createElement('div');
    counterBox.className = 'codex-counter-box';
    counterBox.innerHTML = `
      <h4>Nasıl Durdurulur? (Taktik Önerisi)</h4>
      <p>${PEST_COUNTER_TIPS[pCfg.id] || 'Viraj köşelerinde yavaşlatıcı ve yüksek hasarlı kedileri birlikte kullan.'}</p>
    `;

    pane.append(topHero, statsBar, counterBox);
  }

  renderActiveCodexShowcase() {
    if (!this.activeShowcaseCanvas) return;
    if (this.codexCategory === 'cats') {
      const cfg = CAT_TYPES[this.codexSelectedId];
      if (cfg) renderCatVariantShowcase(this.activeShowcaseCanvas, cfg, this.codexPreviewVariant, this.menuTime);
    } else {
      const pCfg = PEST_TYPES[this.codexSelectedId];
      if (pCfg) renderPestShowcase(this.activeShowcaseCanvas, pCfg, this.menuTime);
    }
  }

  syncSettingsControls() {
    const s = this.storage.settings;
    const pct = Math.round(this.sound.volume * 100);
    this.dom.setVolumeSlider.value = String(pct);
    this.dom.setVolumeSlider.style.setProperty('--vol-pct', `${this.sound.muted ? 0 : pct}%`);
    this.dom.setVolumeLabel.textContent = this.sound.muted ? 'Sessiz' : `%${pct}`;

    this.dom.setMuteToggle.textContent = this.sound.muted ? 'Sesi Aç' : 'Sessize Al';
    this.dom.setMuteToggle.setAttribute('aria-pressed', String(this.sound.muted));

    const mPct = Math.round(this.sound.music.musicVolume * 100);
    this.dom.setMusicSlider.value = String(mPct);
    this.dom.setMusicSlider.style.setProperty('--vol-pct', `${this.sound.music.enabled ? mPct : 0}%`);
    this.dom.setMusicVolLabel.textContent = this.sound.music.enabled ? `%${mPct}` : 'Kapalı';
    setToggleBtn(this.dom.setMusicToggle, this.sound.music.enabled);

    setToggleBtn(this.dom.setShakeToggle, s.screenShake);
    setToggleBtn(this.dom.setNumbersToggle, s.floatingNumbers);
    setToggleBtn(this.dom.setAutoWaveToggle, s.autoWave);
  }

  tickMenu(dt) {
    if (this.currentScreen === 'game') return;
    this.menuTime += dt;

    if (this.currentScreen === 'codex') {
      this.renderActiveCodexShowcase();
    }
  }
}

function setToggleBtn(btn, enabled) {
  btn.textContent = enabled ? 'Açık' : 'Kapalı';
  btn.setAttribute('aria-pressed', String(enabled));
}

function renderCatVariantShowcase(canvas, cfg, variant, time = 1.2) {
  setupHiDPICanvas(canvas, 108, 108, (ctx) => {
    const bg = ctx.createRadialGradient(54, 54, 10, 54, 54, 56);
    bg.addColorStop(0, '#85ba48');
    bg.addColorStop(1, '#558227');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 108, 108);

    // İnce çim dokusu
    ctx.strokeStyle = 'rgba(54, 88, 22, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(18, 86);
    ctx.lineTo(15, 79);
    ctx.moveTo(88, 26);
    ctx.lineTo(91, 19);
    ctx.stroke();

    const level = variant.startsWith('4') ? 4 : Number(variant);
    const specBranch = variant === '4B' ? 'B' : variant === '4A' ? 'A' : null;

    // Her 2.2 saniyede bir canlı imza saldırı animasyonu gösterimi
    const cycle = time % 2.2;
    const attackDuration = 0.32;
    const attackTimer = cycle < attackDuration ? attackDuration - cycle : 0;
    const blinkCycle = time % 3.6;
    const blinkTimer = blinkCycle < 0.12 ? 0.12 - blinkCycle : 0;
    const twitchCycle = time % 2.9;
    const earTwitchProgress = twitchCycle < 0.2 ? 1 - twitchCycle / 0.2 : 0;

    ctx.save();
    ctx.translate(54, 50);
    ctx.scale(1.22, 1.22);

    // Saldırı esnasında pençe veya aura önizleme halkası
    if (attackTimer > 0) {
      const swingT = 1 - attackTimer / attackDuration;
      ctx.save();
      ctx.globalAlpha = (1 - swingT) * 0.75;
      ctx.strokeStyle = specBranch === 'B' ? '#7ce8ff' : '#ffe27a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (cfg.id === 'tekir' && variant === '4A') {
        ctx.arc(0, 0, 26 + swingT * 10, 0, Math.PI * 1.85);
      } else {
        ctx.arc(4, 0, 22 + swingT * 8, -0.8, 0.35);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawCatOnField(ctx, {
      typeId: cfg.id,
      config: cfg,
      level,
      specBranch,
      isBuffed: false,
      isWebbed: false,
      x: 0,
      y: 0,
      angle: -Math.PI / 6 + Math.sin(time * 1.2) * 0.08,
      animTime: time,
      placeTimer: 1,
      placeDuration: 1,
      attackTimer,
      attackDuration,
      earTwitchProgress,
      earTwitchSide: 1,
      blinkTimer,
      swipeSide: Math.floor(time / 2.2) % 2 === 0 ? 1 : -1,
    });
    ctx.restore();
  });
}

function renderPestShowcase(canvas, pCfg, time = 1.1) {
  setupHiDPICanvas(canvas, 108, 108, (ctx) => {
    const bg = ctx.createRadialGradient(54, 54, 8, 54, 54, 56);
    bg.addColorStop(0, '#ebe0c7');
    bg.addColorStop(1, '#c9b28d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 108, 108);

    // Taş patika çerçeve çizgileri
    ctx.strokeStyle = 'rgba(138, 110, 74, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(10, 10, 88, 88, 12);
    ctx.stroke();

    ctx.save();
    ctx.translate(54, 56);
    const sc = pCfg.isBoss ? 1.03 : pCfg.radius >= 18 ? 1.27 : 1.49;
    ctx.scale(sc, sc);
    drawPest(ctx, {
      typeId: pCfg.id,
      isBoss: false,
      flying: pCfg.flying,
      isStealthed: pCfg.id === 'spider' && Math.sin(time * 1.8) > 0.55,
      isCurled: pCfg.id === 'pillbug' && time % 4.2 > 3.2,
      isBleeding: false,
      exposeTimer: 0,
      catnipTimer: 0,
      rallyBoostTimer: pCfg.id === 'stagBoss' && time % 3 < 0.9 ? 1 : 0,
      palette: pCfg.palette,
      radius: pCfg.radius,
      armor: pCfg.armor,
      baseArmor: pCfg.armor,
      effectiveArmor: pCfg.armor,
      hp: pCfg.maxHp,
      maxHp: pCfg.maxHp,
      x: 0,
      y: 0,
      angle: -Math.PI / 6 + Math.sin(time * 1.3) * 0.1,
      walkCycle: time * 7.5,
      wingPhase: time * 26,
      wobbleSeed: 0,
      hitFlash: 0,
      hitJolt: 0,
      isSlowed: false,
    });
    ctx.restore();
  });
}
