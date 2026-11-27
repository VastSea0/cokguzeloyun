import { CAT_ORDER, CAT_TYPES } from '../data/cats.js';
import { MAP_ORDER, MAPS } from '../data/maps.js';
import { PEST_GUIDE_ORDER, PEST_TYPES } from '../data/pests.js';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../data/waves.js';
import { Grid } from '../core/Grid.js';
import { drawCatOnField, drawCatPortrait } from '../render/CatSprites.js';
import { drawPest, drawPestPortrait } from '../render/PestSprites.js';
import { Renderer } from '../render/Renderer.js';
import { drawPawShape, setupHiDPICanvas } from '../render/UIIcons.js';

const PEST_COUNTER_TIPS = {
  ant: 'Çevik Tekir, Gürbüz Sarman ve Alacalı Calico kalabalık karınca kollarını saniyeler içinde temizler.',
  roach: 'Usta Siyam ile yavaşlatıp viraj içindeki yüksek hasarlı kedilerle durdur.',
  locust: 'Usta Siyam (%30+ yavaşlatma) çekirgelerin ileri sıçrama yeteneğini tamamen kilitler.',
  wasp: 'Yerdeki tuzaklar ve yakın dövüş işlemez! Siyam, Hırçın Smokin, Asil Van veya Boz Duman kullan.',
  beetle: 'Gürbüz Sarman kabuk zırhını kalıcı olarak kırar; Asil Van Kedisi ise zırhı %100 yok sayar.',
  pillbug: 'Yarı canda açtığı kalkanı aşmak için Smokin kanaması, Van delici oku veya Boz Duman elektriği idealdir.',
  spider: 'Ankara Kedisi aurası ve Alacalı Calico bulutu kamuflajı uzaktan bozar.',
  broodmother: 'Öldüğü noktada çıkan 3 hızlı kurtçuk için Sarman alan hasarı veya Tekir kasırgası hazır tut.',
  hornetBoss: 'Hırçın Smokin zayıflatma izi + Asil Van (Sv.4B Dev Avcısı) ikilisi uçan kraliçeyi hızla eritir.',
  stagBoss: 'Kükreyerek sürüyü hızlandırır; Sarman ile zırhını kırıp Smokin ve Van ile odaklan.',
};

/**
 * Ana Menü, Harita & Zorluk Seçimi, Ansiklopedi (Koleksiyon) ve Ayarlar ekranlarını yönetir.
 */
export class MenuManager {
  constructor(game) {
    this.game = game;
    this.storage = game.storage;
    this.sound = game.sound;

    this.currentScreen = 'mainMenu'; // 'mainMenu' | 'stageSelect' | 'codex' | 'settings' | 'game'
    this.returnScreen = 'mainMenu';

    this.selectedMapId = 'courtyard';
    this.selectedDifficultyId = 'normal';

    this.codexCategory = 'cats'; // 'cats' | 'pests'
    this.codexSelectedId = 'tekir';
    this.codexPreviewVariant = '1'; // '1' | '2' | '3' | '4A' | '4B'
    this.resetConfirmArmed = false;

    this.dioramaTime = 0;
    this.initDiorama();
    this.collectMenuDom();
    this.renderMenuHeroCrest();
    this.bindMenuEvents();
    this.refreshMainMenuStats();
    this.buildStageSelectUI();
    this.buildCodexGrid();
    this.syncSettingsControls();
    this.showScreen('mainMenu');
  }

  initDiorama() {
    this.dioramaGrid = new Grid(12, 8, 80, MAPS.courtyard);
    this.dioramaCanvas = document.getElementById('menuDioramaCanvas');
    this.dioramaRenderer = new Renderer(this.dioramaCanvas, this.dioramaGrid);

    const sampleSpots = [
      ['tekir', 2, 3, 0.3],
      ['siyam', 4, 4, -0.8],
      ['sarman', 5, 3, 2.2],
      ['ankara', 7, 2, 1.4],
      ['van', 8, 4, 0.1],
      ['calico', 10, 5, 2.6],
    ];

    this.dioramaCats = sampleSpots.map(([id, col, row, angle], idx) => {
      const c = this.dioramaGrid.getCellCenter(col, row);
      return {
        id: idx + 1,
        typeId: id,
        config: CAT_TYPES[id],
        level: (idx % 3) + 1,
        specBranch: null,
        isBuffed: idx === 4,
        x: c.x,
        y: c.y,
        angle,
        animTime: idx * 1.7,
        placeTimer: 1,
        placeDuration: 1,
        attackTimer: 0,
        attackDuration: 0.2,
        earTwitchProgress: 0,
        earTwitchSide: 1,
        blinkTimer: 0,
        swipeSide: 1,
      };
    });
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
      menuHeroCrest: document.getElementById('menuHeroCrest'),
      menuStatStars: document.getElementById('menuStatStars'),
      menuStatWins: document.getElementById('menuStatWins'),
      menuStatKills: document.getElementById('menuStatKills'),

      menuResumeBtn: document.getElementById('menuResumeBtn'),
      menuPlayBtn: document.getElementById('menuPlayBtn'),
      menuCodexBtn: document.getElementById('menuCodexBtn'),
      menuSettingsBtn: document.getElementById('menuSettingsBtn'),

      stageBackBtn: document.getElementById('stageBackBtn'),
      mapCardsGrid: document.getElementById('mapCardsGrid'),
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
      setShakeToggle: document.getElementById('setShakeToggle'),
      setNumbersToggle: document.getElementById('setNumbersToggle'),
      setAutoWaveToggle: document.getElementById('setAutoWaveToggle'),
      resetSaveBtn: document.getElementById('resetSaveBtn'),
    };
  }

  renderMenuHeroCrest() {
    setupHiDPICanvas(this.dom.menuHeroCrest, 78, 78, (ctx) => {
      const g = ctx.createRadialGradient(39, 32, 6, 39, 39, 36);
      g.addColorStop(0, '#fae094');
      g.addColorStop(0.65, '#cf7d20');
      g.addColorStop(1, '#7a3f0c');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#2d1606';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(39, 39, 35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 244, 206, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(39, 39, 29, 0, Math.PI * 2);
      ctx.stroke();

      drawPawShape(ctx, 39, 40, 1.85, '#fff9eb');
    });
  }

  bindMenuEvents() {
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
    });

    this.dom.setMuteToggle.addEventListener('click', () => {
      this.sound.ensureContext();
      const nextMuted = !this.sound.muted;
      this.game.applyAudioSettings({ volume: this.sound.volume, muted: nextMuted });
      if (!nextMuted) this.sound.playUiClick();
      this.syncSettingsControls();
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

    const dioramaVisible = screenName !== 'game';
    this.dioramaCanvas.hidden = !dioramaVisible;

    if (screenName === 'mainMenu') {
      this.refreshMainMenuStats();
    }
  }

  refreshMainMenuStats() {
    const { starsByMap, gamesWon, totalKills } = this.storage.stats;
    const totalStars = Object.values(starsByMap).reduce((sum, n) => sum + n, 0);
    this.dom.menuStatStars.textContent = `${totalStars} / ${MAP_ORDER.length * 3}`;
    this.dom.menuStatWins.textContent = String(gamesWon);
    this.dom.menuStatKills.textContent = String(totalKills);

    this.dom.menuResumeBtn.hidden = !this.game.hasActiveMatch;
    if (this.game.hasActiveMatch) {
      this.dom.menuResumeBtn.querySelector('span').textContent = `Nöbete Devam Et (${this.game.grid.mapName} · ${this.game.waveManager.currentWaveNumber}. Dalga)`;
    }
  }

  buildStageSelectUI() {
    this.dom.mapCardsGrid.innerHTML = '';

    for (const mapId of MAP_ORDER) {
      const cfg = MAPS[mapId];
      const stars = this.storage.stats.starsByMap[mapId] || 0;
      const bestWave = this.storage.stats.bestWaves[mapId] || 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `map-select-card${mapId === this.selectedMapId ? ' is-selected' : ''}`;

      const previewCanvas = document.createElement('canvas');
      previewCanvas.className = 'map-preview-canvas';
      renderMapThumbnail(previewCanvas, cfg, 252, 152);

      const headerRow = document.createElement('div');
      headerRow.className = 'map-card-header';
      headerRow.innerHTML = `
        <h3>${cfg.name}</h3>
        <span class="map-route-badge">${cfg.badge}</span>
      `;

      const desc = document.createElement('p');
      desc.className = 'map-card-desc';
      desc.textContent = cfg.description;

      const footer = document.createElement('div');
      footer.className = 'map-card-footer';

      const starsCanvas = document.createElement('canvas');
      renderStarsRow(starsCanvas, stars, 3);

      const bestLabel = document.createElement('span');
      bestLabel.className = 'map-best-wave';
      bestLabel.textContent = bestWave > 0 ? `En İyi: ${bestWave}. Dalga` : 'Henüz oynanmadı';

      footer.append(starsCanvas, bestLabel);
      card.append(previewCanvas, headerRow, desc, footer);

      card.addEventListener('click', () => {
        this.sound.playUiClick();
        this.selectedMapId = mapId;
        this.buildStageSelectUI();
      });

      this.dom.mapCardsGrid.appendChild(card);
    }

    // Zorluk seçici butonlar
    this.dom.difficultySelector.innerHTML = '';
    for (const diffId of DIFFICULTY_ORDER) {
      const d = DIFFICULTIES[diffId];
      const starReward = diffId === 'nightmare' ? '3 Yıldız' : diffId === 'hard' ? '2 Yıldız' : '1 Yıldız';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `diff-select-card${diffId === this.selectedDifficultyId ? ' is-selected' : ''}`;
      btn.innerHTML = `
        <div class="diff-top">
          <strong>${d.label}</strong>
          <span class="diff-star-pill">${starReward}</span>
        </div>
        <span class="diff-meta">${d.startFood} Mama · ${d.startLives} Can · Haşere Gücü ×${d.hpMult.toFixed(2)}</span>
      `;

      btn.addEventListener('click', () => {
        this.sound.playUiClick();
        this.selectedDifficultyId = diffId;
        this.buildStageSelectUI();
      });

      this.dom.difficultySelector.appendChild(btn);
    }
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
      cnv.width = 48;
      cnv.height = 48;
      if (isCat) {
        drawCatPortrait(cnv.getContext('2d'), itemCfg, 2, 48, 48);
      } else {
        drawPestPortrait(cnv.getContext('2d'), itemCfg, 48, 48);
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

      // Seviye görünümü değiştirici düğmeler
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

      // Açık ve net Yükseltme Ağacı listesi
      const treeBox = document.createElement('div');
      treeBox.className = 'codex-tree';
      treeBox.innerHTML = `<h4 class="codex-section-heading">Yükseltme Basamakları ve Uzmanlık Dalları</h4>`;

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

    // Haşere detay görünümü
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

    for (const c of this.dioramaCats) {
      c.animTime += dt;
      c.angle += Math.sin(this.dioramaTime * 0.7 + c.id) * 0.003;
    }

    this.dioramaRenderer.render(
      {
        cats: this.dioramaCats,
        pests: [],
        projectiles: [],
        hazards: [],
        effects: { shakeX: 0, shakeY: 0, render() {} },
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

function renderMapThumbnail(canvas, mapConfig, w, h) {
  const tempGrid = new Grid(12, 8, 80, mapConfig);
  const offscreen = document.createElement('canvas');
  const tempRenderer = new Renderer(offscreen, tempGrid);

  setupHiDPICanvas(canvas, w, h, (ctx) => {
    ctx.drawImage(tempRenderer.bgCanvas, 0, 0, w, h);
  });
}

function renderStarsRow(canvas, earned, total = 3) {
  setupHiDPICanvas(canvas, 62, 20, (ctx) => {
    for (let i = 0; i < total; i++) {
      const cx = 11 + i * 20;
      const cy = 10;
      const lit = i < earned;
      ctx.fillStyle = lit ? '#f7c242' : 'rgba(110, 84, 54, 0.25)';
      ctx.strokeStyle = lit ? '#6e450b' : 'rgba(92, 66, 38, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const r = p % 2 === 0 ? 7.2 : 3.3;
        const a = -Math.PI / 2 + (p * Math.PI) / 5;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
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
    const sc = pCfg.isBoss ? 1.35 : 1.75;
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
