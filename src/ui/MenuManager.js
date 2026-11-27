import { CAT_ORDER, CAT_TYPES } from '../data/cats.js';
import { MAP_ORDER, MAPS } from '../data/maps.js';
import { PEST_GUIDE_ORDER, PEST_TYPES } from '../data/pests.js';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../data/waves.js';
import { Grid } from '../core/Grid.js';
import { Cat } from '../entities/Cat.js';
import { Pest } from '../entities/Pest.js';
import { drawCatOnField, drawCatPortrait } from '../render/CatSprites.js';
import { EffectsManager } from '../render/Effects.js';
import { drawPest, drawPestPortrait } from '../render/PestSprites.js';
import { Renderer } from '../render/Renderer.js';
import { drawPawShape, renderAudioIcon, setupHiDPICanvas } from '../render/UIIcons.js';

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

const SILENT_SOUND = {
  playAttack() {},
  playMortarImpact() {},
  playHit() {},
  playPestDefeat() {},
};

/**
 * Canlı savaş dioramalı Ana Menü, 10 düğümlü Sefer Dünya Haritası, Ansiklopedi ve Ayarları yönetir.
 */
export class MenuManager {
  constructor(game) {
    this.game = game;
    this.storage = game.storage;
    this.sound = game.sound;

    this.currentScreen = 'mainMenu';
    this.returnScreen = 'mainMenu';

    this.selectedMapId = 'stage1';
    this.selectedDifficultyId = 'normal';
    this.hoveredMapId = null;

    this.codexCategory = 'cats';
    this.codexSelectedId = 'tekir';
    this.codexPreviewVariant = '1';
    this.resetConfirmArmed = false;

    this.dioramaTime = 0;
    this.dioramaSpawnTimer = 0.2;

    this.collectMenuDom();
    this.initLiveBattleDiorama();
    this.renderMenuIcons();
    this.bindMenuEvents();
    this.refreshMainMenuStats();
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
      dioramaCanvas: document.getElementById('menuDioramaCanvas'),
      menuHeroCrest: document.getElementById('menuHeroCrest'),
      iconMenuAudio: document.getElementById('iconMenuAudio'),
      menuQuickMuteBtn: document.getElementById('menuQuickMuteBtn'),
      menuQuickMuteLabel: document.getElementById('menuQuickMuteLabel'),

      iconPlankResume: document.getElementById('iconPlankResume'),
      iconPlankPlay: document.getElementById('iconPlankPlay'),
      iconPlankCodex: document.getElementById('iconPlankCodex'),
      iconPlankSettings: document.getElementById('iconPlankSettings'),

      menuStatStars: document.getElementById('menuStatStars'),
      menuStatWins: document.getElementById('menuStatWins'),
      menuStatKills: document.getElementById('menuStatKills'),

      menuResumeBtn: document.getElementById('menuResumeBtn'),
      menuResumeText: document.getElementById('menuResumeText'),
      menuPlayBtn: document.getElementById('menuPlayBtn'),
      menuCodexBtn: document.getElementById('menuCodexBtn'),
      menuSettingsBtn: document.getElementById('menuSettingsBtn'),

      stageBackBtn: document.getElementById('stageBackBtn'),
      campaignStarsSummary: document.getElementById('campaignStarsSummary'),
      campaignMapCanvas: document.getElementById('campaignMapCanvas'),
      stageQuickPills: document.getElementById('stageQuickPills'),
      selectedStageThumb: document.getElementById('selectedStageThumb'),
      briefBiomeLabel: document.getElementById('briefBiomeLabel'),
      briefStageTitle: document.getElementById('briefStageTitle'),
      briefWaveBadge: document.getElementById('briefWaveBadge'),
      briefRouteTag: document.getElementById('briefRouteTag'),
      briefBestWave: document.getElementById('briefBestWave'),
      briefStageDesc: document.getElementById('briefStageDesc'),
      difficultySelector: document.getElementById('difficultySelector'),
      launchMatchBtn: document.getElementById('launchMatchBtn'),
      launchMatchBtnText: document.getElementById('launchMatchBtnText'),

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
      setShakeToggle: document.getElementById('setShakeToggle'),
      setNumbersToggle: document.getElementById('setNumbersToggle'),
      setAutoWaveToggle: document.getElementById('setAutoWaveToggle'),
      resetSaveBtn: document.getElementById('resetSaveBtn'),
    };
  }

  initLiveBattleDiorama() {
    this.dioramaGrid = new Grid(12, 8, 80, MAPS.stage1);
    this.dioramaRenderer = new Renderer(this.dom.dioramaCanvas, this.dioramaGrid);
    this.dioramaEffects = new EffectsManager();
    this.dioramaEffects.enableShake = false;
    this.dioramaEffects.enableFloatingNumbers = false;

    this.dioramaPests = [];
    this.dioramaProjectiles = [];
    this.dioramaCats = [];

    const demoCats = [
      ['siyam', 4, 4, 2],
      ['tekir', 5, 6, 3],
      ['sarman', 7, 3, 3],
      ['ankara', 8, 2, 2],
      ['van', 8, 4, 3],
      ['boz', 10, 5, 3],
    ];

    for (const [id, col, row, lv] of demoCats) {
      const center = this.dioramaGrid.getCellCenter(col, row);
      const cat = new Cat(CAT_TYPES[id], col, row, center.x, center.y);
      while (cat.level < lv) cat.upgradeLinear();
      if (id === 'van' || id === 'boz') cat.applyAuraBuff(0.26, 0.14, 0.08);
      this.dioramaCats.push(cat);
    }
  }

  renderMenuIcons() {
    setupHiDPICanvas(this.dom.menuHeroCrest, 92, 92, (ctx) => {
      const g = ctx.createLinearGradient(0, 6, 0, 86);
      g.addColorStop(0, '#f7c965');
      g.addColorStop(0.55, '#c97418');
      g.addColorStop(1, '#6e3606');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#261104';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(46, 6);
      ctx.lineTo(80, 18);
      ctx.quadraticCurveTo(82, 58, 46, 86);
      ctx.quadraticCurveTo(10, 58, 12, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#47250e';
      ctx.beginPath();
      ctx.arc(46, 42, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fae09e';
      ctx.lineWidth = 2;
      ctx.stroke();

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
  }

  bindMenuEvents() {
    this.dom.menuQuickMuteBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.game.applyAudioSettings({ volume: this.sound.volume, muted: !this.sound.muted });
      this.syncMenuMutePill();
      if (!this.sound.muted) this.sound.playUiClick();
    });

    this.dom.menuResumeBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.showScreen('game');
      if (this.game.paused) this.game.setPausedState(false);
    });

    this.dom.menuPlayBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playUiClick();
      this.buildStageSelectUI();
      this.showScreen('stageSelect');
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
      this.showScreen('mainMenu');
    });

    this.dom.campaignMapCanvas.addEventListener('pointermove', (e) => {
      const hit = this.pickCampaignNode(e);
      if (hit !== this.hoveredMapId) {
        this.hoveredMapId = hit;
        this.renderOverlandCampaignMap();
      }
    });

    this.dom.campaignMapCanvas.addEventListener('pointerleave', () => {
      this.hoveredMapId = null;
      this.renderOverlandCampaignMap();
    });

    this.dom.campaignMapCanvas.addEventListener('pointerdown', (e) => {
      const hit = this.pickCampaignNode(e);
      if (hit) {
        this.sound.ensureContext();
        this.sound.playUiClick();
        this.selectedMapId = hit;
        this.buildStageSelectUI();
      }
    });

    this.dom.launchMatchBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.sound.playWaveStart(false);
      this.game.startNewMatch(this.selectedMapId, this.selectedDifficultyId);
      this.showScreen('game');
    });

    this.dom.codexBackBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.showScreen(this.returnScreen);
    });

    this.dom.codexTabCats.addEventListener('click', () => {
      this.sound.playUiClick();
      this.codexCategory = 'cats';
      this.codexSelectedId = CAT_ORDER[0];
      this.codexPreviewVariant = '1';
      this.syncCodexTabs();
      this.buildCodexGrid();
    });

    this.dom.codexTabPests.addEventListener('click', () => {
      this.sound.playUiClick();
      this.codexCategory = 'pests';
      this.codexSelectedId = PEST_GUIDE_ORDER[0];
      this.syncCodexTabs();
      this.buildCodexGrid();
    });

    this.dom.settingsBackBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.resetConfirmArmed = false;
      this.dom.resetSaveBtn.textContent = 'Kayıtlı İstatistikleri Sıfırla';
      this.showScreen(this.returnScreen);
    });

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
      this.sound.ensureContext();
      if (!this.resetConfirmArmed) {
        this.resetConfirmArmed = true;
        this.sound.playInvalid();
        this.dom.resetSaveBtn.textContent = 'Emin misin? Onaylamak için tekrar tıkla';
        return;
      }
      this.resetConfirmArmed = false;
      this.storage.resetProgress();
      this.sound.playSell();
      this.dom.resetSaveBtn.textContent = 'İstatistikler Sıfırlandı!';
      this.refreshMainMenuStats();
    });
  }

  pickCampaignNode(e) {
    const rect = this.dom.campaignMapCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const mx = ((e.clientX - rect.left) / rect.width) * 760;
    const my = ((e.clientY - rect.top) / rect.height) * 480;

    for (const id of MAP_ORDER) {
      const m = MAPS[id];
      const nx = m.worldPos.x * 760;
      const ny = m.worldPos.y * 480;
      if (Math.hypot(mx - nx, my - ny) <= 27) {
        return id;
      }
    }
    return null;
  }

  openCodex(fromScreen = 'mainMenu', initialCategory = 'cats', initialId = null) {
    this.returnScreen = fromScreen;
    this.codexCategory = initialCategory;
    this.codexSelectedId =
      initialId || (initialCategory === 'cats' ? CAT_ORDER[0] : PEST_GUIDE_ORDER[0]);
    this.syncCodexTabs();
    this.buildCodexGrid();
    this.showScreen('codex');
  }

  openSettings(fromScreen = 'mainMenu') {
    this.returnScreen = fromScreen;
    this.syncSettingsControls();
    this.showScreen('settings');
  }

  showScreen(screenName) {
    this.currentScreen = screenName;
    for (const [key, el] of Object.entries(this.dom.screens)) {
      el.hidden = key !== screenName;
    }

    this.dom.dioramaCanvas.hidden = screenName === 'game';

    if (screenName === 'mainMenu') {
      this.syncMenuMutePill();
      this.refreshMainMenuStats();
    } else if (screenName === 'stageSelect') {
      this.buildStageSelectUI();
    }
  }

  refreshMainMenuStats() {
    const { starsByMap, gamesWon, totalKills } = this.storage.stats;
    const totalStars = MAP_ORDER.reduce((sum, id) => sum + (starsByMap[id] || 0), 0);
    const maxStars = MAP_ORDER.length * 3;
    this.dom.menuStatStars.textContent = `${totalStars} / ${maxStars}`;
    this.dom.menuStatWins.textContent = String(gamesWon);
    this.dom.menuStatKills.textContent = String(totalKills);

    this.dom.menuResumeBtn.hidden = !this.game.hasActiveMatch;
    if (this.game.hasActiveMatch) {
      this.dom.menuResumeText.textContent = `Aktif Nöbete Dön (Bölüm ${this.game.grid.stageNumber} · ${this.game.waveManager.currentWaveNumber}. Dalga)`;
    }
  }

  buildStageSelectUI() {
    const { starsByMap, bestWaves } = this.storage.stats;
    const totalStars = MAP_ORDER.reduce((sum, id) => sum + (starsByMap[id] || 0), 0);
    this.dom.campaignStarsSummary.textContent = `${totalStars} / ${MAP_ORDER.length * 3} Yıldız Toplandı`;

    this.renderOverlandCampaignMap();

    this.dom.stageQuickPills.innerHTML = '';
    for (const id of MAP_ORDER) {
      const m = MAPS[id];
      const cleared = (starsByMap[id] || 0) > 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-num-pill${cleared ? ' is-cleared' : ''}${id === this.selectedMapId ? ' is-selected' : ''}`;
      btn.textContent = `${m.stageNumber}`;
      btn.title = `Bölüm ${m.stageNumber}: ${m.name}`;
      btn.addEventListener('click', () => {
        this.sound.playUiClick();
        this.selectedMapId = id;
        this.buildStageSelectUI();
      });
      this.dom.stageQuickPills.appendChild(btn);
    }

    const selectedCfg = MAPS[this.selectedMapId] || MAPS.stage1;
    renderMapThumbnail(this.dom.selectedStageThumb, selectedCfg, 320, 190);

    this.dom.briefBiomeLabel.textContent = selectedCfg.biomeLabel;
    this.dom.briefStageTitle.textContent = `Bölüm ${selectedCfg.stageNumber}: ${selectedCfg.name}`;
    this.dom.briefWaveBadge.textContent = `${selectedCfg.waveCount} Dalga`;
    this.dom.briefRouteTag.textContent = selectedCfg.difficultyTag;

    const best = bestWaves[selectedCfg.id] || 0;
    this.dom.briefBestWave.textContent =
      best > 0 ? `Rekor: ${best} / ${selectedCfg.waveCount} Dalga` : 'Henüz oynanmadı';
    this.dom.briefStageDesc.textContent = selectedCfg.description;
    this.dom.launchMatchBtnText.textContent = `Bölüm ${selectedCfg.stageNumber} Savunmasını Başlat!`;

    const laneStipend = Math.max(0, (selectedCfg.paths.length - 1) * 45) + (selectedCfg.bonusStartFood || 0);
    this.dom.difficultySelector.innerHTML = '';
    for (const diffId of DIFFICULTY_ORDER) {
      const d = DIFFICULTIES[diffId];
      const effFood = d.startFood + laneStipend;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `diff-select-card${diffId === this.selectedDifficultyId ? ' is-selected' : ''}`;
      btn.innerHTML = `
        <div class="diff-top">
          <strong>${d.label}</strong>
          <span class="diff-star-pill">${d.stars}★</span>
        </div>
        <span class="diff-meta">${effFood} Mama · ${d.startLives} Can · ×${d.hpMult.toFixed(2)} Güç</span>
      `;
      btn.addEventListener('click', () => {
        this.sound.playUiClick();
        this.selectedDifficultyId = diffId;
        this.buildStageSelectUI();
      });
      this.dom.difficultySelector.appendChild(btn);
    }
  }

  renderOverlandCampaignMap() {
    const W = 760;
    const H = 480;
    const starsByMap = this.storage.stats.starsByMap;

    setupHiDPICanvas(this.dom.campaignMapCanvas, W, H, (ctx) => {
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#6ca33b');
      bg.addColorStop(0.42, '#5c8f3c');
      bg.addColorStop(0.55, '#4b7347');
      bg.addColorStop(0.75, '#787e38');
      bg.addColorStop(1, '#9c7834');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const hills = [
        [120, 110, 130, 'rgba(142, 194, 78, 0.25)'],
        [260, 390, 150, 'rgba(72, 118, 36, 0.22)'],
        [450, 130, 140, 'rgba(42, 68, 48, 0.25)'],
        [660, 360, 160, 'rgba(186, 112, 34, 0.24)'],
      ];
      for (const [hx, hy, hr, hc] of hills) {
        ctx.fillStyle = hc;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#4e9ab0';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(335, -10);
      ctx.bezierCurveTo(310, 160, 385, 300, 340, H + 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(210, 245, 255, 0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255, 248, 226, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('I. GÜNEŞLİ BAHÇE', 155, 28);
      ctx.fillText('II. ALACAKARANLIK AVLU', 465, 28);
      ctx.fillText('III. SONBAHAR KİLERİ', 665, 28);

      const trees = [
        [55, 160, '#4f8528'], [195, 85, '#59942e'], [125, 420, '#477823'],
        [415, 310, '#365c37'], [545, 95, '#3b633c'], [520, 415, '#355936'],
        [635, 115, '#c96a24'], [715, 245, '#d98c26'], [610, 425, '#b85221'],
      ];
      for (const [tx, ty, tc] of trees) {
        ctx.fillStyle = 'rgba(20, 28, 10, 0.25)';
        ctx.beginPath();
        ctx.arc(tx + 3, ty + 5, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = tc;
        ctx.strokeStyle = 'rgba(24, 32, 12, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tx, ty, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const pts = MAP_ORDER.map((id) => ({
        id,
        cfg: MAPS[id],
        x: MAPS[id].worldPos.x * W,
        y: MAPS[id].worldPos.y * H,
      }));

      ctx.save();
      ctx.strokeStyle = 'rgba(54, 32, 14, 0.75)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#f5dfb3';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.restore();

      for (const pt of pts) {
        const isSelected = pt.id === this.selectedMapId;
        const isHovered = pt.id === this.hoveredMapId;
        const earnedStars = starsByMap[pt.id] || 0;
        const multiLane = pt.cfg.paths.length > 1;

        ctx.save();
        ctx.translate(pt.x, pt.y);

        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(0, 0, isSelected ? 29 : 26, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? 'rgba(255, 224, 112, 0.38)' : 'rgba(255, 244, 198, 0.25)';
          ctx.fill();
          ctx.strokeStyle = isSelected ? '#ffe066' : '#fff5d6';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(20, 12, 4, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 3.5, 20, 0, Math.PI * 2);
        ctx.fill();

        const nodeGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 20);
        if (isSelected) {
          nodeGrad.addColorStop(0, '#ffb940');
          nodeGrad.addColorStop(1, '#b85b0c');
        } else if (earnedStars > 0) {
          nodeGrad.addColorStop(0, '#74b856');
          nodeGrad.addColorStop(1, '#3c6e29');
        } else {
          nodeGrad.addColorStop(0, '#f5e6c8');
          nodeGrad.addColorStop(1, '#bfa47b');
        }

        ctx.fillStyle = nodeGrad;
        ctx.strokeStyle = '#2b1708';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (multiLane) {
          ctx.fillStyle = '#d93b2b';
          ctx.strokeStyle = '#fff5e6';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(14, -13, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.font = '800 14px "Fraunces", Georgia, serif';
        ctx.fillStyle = isSelected || earnedStars > 0 ? '#fffaf0' : '#2d1a0b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pt.cfg.stageNumber), 0, 0.5);

        for (let s = 0; s < 3; s++) {
          drawTinyMapStar(ctx, (s - 1) * 10.5, 25.5, s < earnedStars);
        }

        ctx.restore();
      }
    });
  }

  syncCodexTabs() {
    const isCats = this.codexCategory === 'cats';
    this.dom.codexTabCats.classList.toggle('is-active', isCats);
    this.dom.codexTabPests.classList.toggle('is-active', !isCats);
  }

  buildCodexGrid() {
    this.dom.codexGrid.innerHTML = '';
    const ids = this.codexCategory === 'cats' ? CAT_ORDER : PEST_GUIDE_ORDER;

    for (const id of ids) {
      const isCat = this.codexCategory === 'cats';
      const itemCfg = isCat ? CAT_TYPES[id] : PEST_TYPES[id];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `codex-tile${id === this.codexSelectedId ? ' is-selected' : ''}`;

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
        this.buildCodexGrid();
      });

      this.dom.codexGrid.appendChild(btn);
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
      renderCatVariantShowcase(showcaseCanvas, cfg, this.codexPreviewVariant);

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
        vb.textContent = v.startsWith('4') ? `Sv.${v} Uzman` : `Sv.${v}`;
        vb.addEventListener('click', () => {
          this.sound.playUiClick();
          this.codexPreviewVariant = v;
          renderCatVariantShowcase(showcaseCanvas, cfg, v);
          variantSwitch.querySelectorAll('.variant-pill').forEach((el) => el.classList.remove('is-active'));
          vb.classList.add('is-active');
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
    renderPestShowcase(showcaseCanvas, pCfg);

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

  syncSettingsControls() {
    const s = this.storage.settings;
    const pct = Math.round(this.sound.volume * 100);
    this.dom.setVolumeSlider.value = String(pct);
    this.dom.setVolumeSlider.style.setProperty('--vol-pct', `${this.sound.muted ? 0 : pct}%`);
    this.dom.setVolumeLabel.textContent = this.sound.muted ? 'Sessiz' : `%${pct}`;

    this.dom.setMuteToggle.textContent = this.sound.muted ? 'Sesi Aç' : 'Sessize Al';
    this.dom.setMuteToggle.setAttribute('aria-pressed', String(this.sound.muted));

    setToggleBtn(this.dom.setShakeToggle, s.screenShake);
    setToggleBtn(this.dom.setNumbersToggle, s.floatingNumbers);
    setToggleBtn(this.dom.setAutoWaveToggle, s.autoWave);
  }

  tickDiorama(dt) {
    if (this.currentScreen === 'game') return;
    this.dioramaTime += dt;

    this.dioramaSpawnTimer -= dt;
    if (this.dioramaSpawnTimer <= 0 && this.dioramaPests.length < 18) {
      const pool = ['ant', 'roach', 'locust', 'wasp', 'beetle', 'healer'];
      const pick = PEST_TYPES[pool[Math.floor(Math.random() * pool.length)]];
      const p = new Pest(pick, this.dioramaGrid.waypoints, 0.9, 1.0);
      if (this.dioramaTime < 0.5) {
        p.waypointIndex = 5;
        p.x = this.dioramaGrid.waypoints[4].x;
        p.y = this.dioramaGrid.waypoints[4].y;
      }
      this.dioramaPests.push(p);
      this.dioramaSpawnTimer = 0.72;
    }

    for (let i = this.dioramaPests.length - 1; i >= 0; i--) {
      const p = this.dioramaPests[i];
      p.update(dt);
      if (p.dead || p.reachedGoal) {
        this.dioramaPests.splice(i, 1);
      }
    }

    const demoCtx = {
      pests: this.dioramaPests,
      waveActive: true,
      pathPoints: [],
      tileSize: this.dioramaGrid.tileSize,
      worldWidth: this.dioramaGrid.width,
      worldHeight: this.dioramaGrid.height,
      sound: SILENT_SOUND,
      spawnProjectile: (pr) => this.dioramaProjectiles.push(pr),
      resolveMeleeSlash: (cat, target, dmg) => {
        this.dioramaEffects.spawnClawSlash(cat.x, cat.y, cat.angle, 45, cat.swipeSide, false, cat.level);
        const r = target.takeDamage(dmg);
        if (r.killed) this.dioramaEffects.spawnPestDefeat(target.x, target.y, target, 0);
      },
      resolveYarnImpact: (pr) => {
        this.dioramaEffects.spawnYarnImpact(pr.x, pr.y, pr.color, pr.splashRadius);
        if (pr.target && !pr.target.dead) {
          pr.target.applySlow(pr.slowFactor, pr.slowDuration);
          const r = pr.target.takeDamage(pr.damage);
          if (r.killed) this.dioramaEffects.spawnPestDefeat(pr.target.x, pr.target.y, pr.target, 0);
        }
      },
      resolveThornImpact() {},
      resolveMortarImpact: (pr) => {
        this.dioramaEffects.spawnMortarExplosion(pr.x, pr.y, pr.splashRadius);
        for (const p of this.dioramaPests) {
          if (!p.dead && !p.flying && Math.hypot(p.x - pr.x, p.y - pr.y) <= pr.splashRadius) {
            const r = p.takeDamage(pr.damage);
            if (r.killed) this.dioramaEffects.spawnPestDefeat(p.x, p.y, p, 0);
          }
        }
      },
      resolveTrapLand() {},
      resolveSupportPulse: (cat, dmg) => {
        this.dioramaEffects.spawnSupportPulse(cat.x, cat.y, 175, false);
        for (const p of this.dioramaPests) {
          if (!p.dead && Math.hypot(p.x - cat.x, p.y - cat.y) <= 175) {
            p.takeDamage(dmg);
          }
        }
      },
      resolvePierceHit: (pr, pest) => {
        this.dioramaEffects.spawnPierceSpark(pest.x, pest.y, pr.angle);
        const r = pest.takeDamage(pr.damage, { ignoreArmor: 1 });
        if (r.killed) this.dioramaEffects.spawnPestDefeat(pest.x, pest.y, pest, 0);
      },
      resolveChainLightning: (cat, primary, dmg) => {
        const pts = [{ x: cat.x, y: cat.y }, { x: primary.x, y: primary.y }];
        const r = primary.takeDamage(dmg, { ignoreArmor: 0.6 });
        if (r.killed) this.dioramaEffects.spawnPestDefeat(primary.x, primary.y, primary, 0);
        this.dioramaEffects.spawnChainLightning(pts, false);
      },
    };

    for (const c of this.dioramaCats) {
      c.update(dt, demoCtx);
    }

    for (let i = this.dioramaProjectiles.length - 1; i >= 0; i--) {
      const pr = this.dioramaProjectiles[i];
      pr.update(dt, demoCtx);
      if (pr.dead) this.dioramaProjectiles.splice(i, 1);
    }

    this.dioramaEffects.update(dt);

    this.dioramaRenderer.render(
      {
        cats: this.dioramaCats,
        pests: this.dioramaPests.filter((p) => !p.dead),
        projectiles: this.dioramaProjectiles,
        hazards: [],
        effects: this.dioramaEffects,
        economy: { canAfford: () => true },
        placingCatConfig: null,
        selectedCat: null,
        hoveredCell: null,
      },
      dt
    );
  }
}

function setToggleBtn(btn, enabled) {
  btn.textContent = enabled ? 'Açık' : 'Kapalı';
  btn.setAttribute('aria-pressed', String(enabled));
}

function drawTinyMapStar(ctx, cx, cy, lit) {
  ctx.fillStyle = lit ? '#ffd447' : 'rgba(42, 26, 12, 0.45)';
  ctx.strokeStyle = '#241306';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 4.4 : 2.0;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function renderMapThumbnail(canvas, mapConfig, w, h) {
  const tempGrid = new Grid(12, 8, 80, mapConfig);
  const offscreen = document.createElement('canvas');
  const tempRenderer = new Renderer(offscreen, tempGrid);

  setupHiDPICanvas(canvas, w, h, (ctx) => {
    ctx.drawImage(tempRenderer.bgCanvas, 0, 0, w, h);
  });
}

function renderCatVariantShowcase(canvas, cfg, variant) {
  setupHiDPICanvas(canvas, 108, 108, (ctx) => {
    const bg = ctx.createRadialGradient(54, 54, 10, 54, 54, 56);
    bg.addColorStop(0, '#85ba48');
    bg.addColorStop(1, '#5b8a2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 108, 108);

    const level = variant.startsWith('4') ? 4 : Number(variant);
    const specBranch = variant === '4B' ? 'B' : variant === '4A' ? 'A' : null;

    ctx.save();
    ctx.translate(54, 50);
    ctx.scale(1.22, 1.22);
    drawCatOnField(ctx, {
      typeId: cfg.id,
      config: cfg,
      level,
      specBranch,
      isBuffed: false,
      isWebbed: false,
      x: 0,
      y: 0,
      angle: -Math.PI / 6,
      animTime: 1.2,
      placeTimer: 1,
      placeDuration: 1,
      attackTimer: 0,
      attackDuration: 0.2,
      earTwitchProgress: 0,
      earTwitchSide: 1,
      blinkTimer: 0,
      swipeSide: 1,
    });
    ctx.restore();
  });
}

function renderPestShowcase(canvas, pCfg) {
  setupHiDPICanvas(canvas, 108, 108, (ctx) => {
    const bg = ctx.createRadialGradient(54, 54, 8, 54, 54, 56);
    bg.addColorStop(0, '#e8dabf');
    bg.addColorStop(1, '#c9b28d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 108, 108);

    ctx.save();
    ctx.translate(54, 56);
    const sc = pCfg.isBoss ? 1.32 : 1.75;
    ctx.scale(sc, sc);
    drawPest(ctx, {
      typeId: pCfg.id,
      isBoss: false,
      flying: pCfg.flying,
      isStealthed: false,
      isCurled: false,
      isBleeding: false,
      exposeTimer: 0,
      catnipTimer: 0,
      rallyBoostTimer: 0,
      palette: pCfg.palette,
      radius: pCfg.radius,
      armor: pCfg.armor,
      baseArmor: pCfg.armor,
      effectiveArmor: pCfg.armor,
      hp: pCfg.maxHp,
      maxHp: pCfg.maxHp,
      x: 0,
      y: 0,
      angle: -Math.PI / 6,
      walkCycle: 1.1,
      wingPhase: 0.8,
      wobbleSeed: 0,
      hitFlash: 0,
      hitJolt: 0,
      isSlowed: false,
    });
    ctx.restore();
  });
}
