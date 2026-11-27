/**
 * İllüstratif Sahne Geçiş Yöneticisi (Canvas 2D):
 * Ekranlar arası geçişlerde iki yandan kapanıp açılan oymalı ahşap & sarmaşık yaprak perdesi,
 * biyoma özel yaprak motifleri (Güneşli Bahçe, Alacakaranlık Avlu, Sonbahar Kileri) ve
 * bölüm başlangıçlarında ortada beliren altın pati mührü / bölüm parşömeni çizer.
 */

const BIOME_THEMES = {
  garden: {
    shutterTop: '#4c3019',
    shutterBot: '#2f1b0c',
    foliagePrimary: '#5d9932',
    foliageSecondary: '#7cb847',
    foliageDark: '#2e5216',
    accent: '#f6c854',
    blossom: '#fff6e0',
  },
  courtyard: {
    shutterTop: '#3a2b28',
    shutterBot: '#211716',
    foliagePrimary: '#3f6e52',
    foliageSecondary: '#5d9471',
    foliageDark: '#1f3b2b',
    accent: '#7ce0d3',
    blossom: '#d9f7f2',
  },
  autumn: {
    shutterTop: '#593018',
    shutterBot: '#33190a',
    foliagePrimary: '#c95f22',
    foliageSecondary: '#e69b28',
    foliageDark: '#6e2b0e',
    accent: '#ffd15c',
    blossom: '#ffe6b3',
  },
};

export class SceneTransition {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;

    this.active = false;
    this.phase = 'idle'; // 'closing' | 'hold' | 'opening' | 'idle'
    this.timer = 0;
    this.closeDuration = 0.24;
    this.holdDuration = 0.08;
    this.openDuration = 0.3;

    this.title = '';
    this.subtitle = '';
    this.biome = 'garden';
    this.isMajor = false;
    this.onMidpoint = null;
    this.midpointFired = false;

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.reducedMotion = false;

    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = Boolean(mq && mq.matches);
    }

    this.syncSize();
  }

  syncSize() {
    if (!this.canvas || typeof window === 'undefined') return;
    const w = Math.max(320, window.innerWidth || 1280);
    const h = Math.max(240, window.innerHeight || 720);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (
      this.width !== w ||
      this.height !== h ||
      this.dpr !== dpr ||
      this.canvas.width !== Math.round(w * dpr)
    ) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
  }

  /**
   * Sahne geçişini başlatır; ekran değişimi tam kapanma anında (onMidpoint) gerçekleşir.
   */
  play({
    onMidpoint,
    title = '',
    subtitle = '',
    biome = 'garden',
    isMajor = false,
  } = {}) {
    if (!this.canvas || !this.ctx) {
      if (typeof onMidpoint === 'function') onMidpoint();
      return;
    }

    // Önceki geçiş henüz kapanma aşamasındaysa bekleyen callback'i kaçırmamak için tamamla
    if (this.active && !this.midpointFired && typeof this.onMidpoint === 'function') {
      this.onMidpoint();
    }

    this.syncSize();
    this.onMidpoint = onMidpoint;
    this.midpointFired = false;
    this.title = title;
    this.subtitle = subtitle;
    this.biome = BIOME_THEMES[biome] ? biome : 'garden';
    this.isMajor = Boolean(isMajor);

    if (this.reducedMotion) {
      this.closeDuration = 0.1;
      this.holdDuration = 0.04;
      this.openDuration = 0.12;
    } else if (this.isMajor) {
      this.closeDuration = 0.28;
      this.holdDuration = 0.18;
      this.openDuration = 0.36;
    } else {
      this.closeDuration = 0.18;
      this.holdDuration = 0.04;
      this.openDuration = 0.22;
    }

    this.phase = 'closing';
    this.timer = 0;
    this.active = true;
    this.canvas.hidden = false;
  }

  updateAndRender(dt) {
    if (!this.active || !this.ctx) return;

    this.syncSize();
    this.timer += dt;

    let progress = 0; // 0 = açık, 1 = tamamen kapalı

    if (this.phase === 'closing') {
      const raw = Math.min(1, this.timer / this.closeDuration);
      progress = easeOutCubic(raw);
      if (raw >= 1) {
        if (!this.midpointFired) {
          this.midpointFired = true;
          if (typeof this.onMidpoint === 'function') {
            this.onMidpoint();
          }
        }
        this.phase = 'hold';
        this.timer = 0;
        progress = 1;
      }
    } else if (this.phase === 'hold') {
      progress = 1;
      if (this.timer >= this.holdDuration) {
        this.phase = 'opening';
        this.timer = 0;
      }
    } else if (this.phase === 'opening') {
      const raw = Math.min(1, this.timer / this.openDuration);
      progress = 1 - easeInOutCubic(raw);
      if (raw >= 1) {
        this.active = false;
        this.phase = 'idle';
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.canvas.hidden = true;
        return;
      }
    }

    this.renderCurtain(progress);
  }

  renderCurtain(progress) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const theme = BIOME_THEMES[this.biome] || BIOME_THEMES.garden;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (this.reducedMotion) {
      ctx.fillStyle = `rgba(34, 21, 10, ${progress * 0.92})`;
      ctx.fillRect(0, 0, w, h);
      if (this.title && progress > 0.45) {
        this.drawCenterMedallion(ctx, w / 2, h / 2, (progress - 0.45) / 0.55, theme);
      }
      ctx.restore();
      return;
    }

    // Arka plan yumuşak karartma vinyeti
    ctx.fillStyle = `rgba(22, 13, 6, ${progress * 0.55})`;
    ctx.fillRect(0, 0, w, h);

    const halfW = w * 0.54;
    const leftX = -halfW + halfW * progress;
    const rightX = w + halfW - halfW * progress;

    // Sol ve sağ oymalı ahşap + sarmaşık kapaklar
    this.drawWingPanel(ctx, leftX, 0, halfW, h, 1, theme, progress);
    this.drawWingPanel(ctx, rightX - halfW, 0, halfW, h, -1, theme, progress);

    // Ortada birleşen altın pati mührü ve bölüm başlık parşömeni
    if (progress > 0.42) {
      const sealT = Math.min(1, (progress - 0.42) / 0.52);
      this.drawCenterMedallion(ctx, w / 2, h / 2, sealT, theme);
    }

    ctx.restore();
  }

  drawWingPanel(ctx, x, y, panelW, panelH, dir, theme, progress) {
    ctx.save();
    ctx.translate(x, y);

    // Ahşap kapak gövdesi
    const woodGrad = ctx.createLinearGradient(0, 0, 0, panelH);
    woodGrad.addColorStop(0, theme.shutterTop);
    woodGrad.addColorStop(1, theme.shutterBot);
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 0, panelW, panelH);

    // Dikey ahşap tahta derz çizgileri
    ctx.strokeStyle = 'rgba(18, 9, 3, 0.42)';
    ctx.lineWidth = 2;
    const plankStep = Math.max(48, panelW / 6);
    for (let px = plankStep; px < panelW; px += plankStep) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, panelH);
      ctx.stroke();
    }

    // İç kenar pirinç/kehribar şerit ve gölge
    const edgeX = dir > 0 ? panelW : 0;
    ctx.fillStyle = '#241206';
    ctx.fillRect(dir > 0 ? panelW - 10 : 0, 0, 10, panelH);

    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(dir > 0 ? panelW - 11 : 11, 0);
    ctx.lineTo(dir > 0 ? panelW - 11 : 11, panelH);
    ctx.stroke();

    // İç kenar boyunca dizilmiş illüstratif sarmaşık yaprakları
    const leafCount = 9;
    for (let i = 0; i < leafCount; i++) {
      const ly = (panelH * (i + 0.5)) / leafCount;
      const flutter = Math.sin(progress * Math.PI + i * 1.1) * 0.16;
      const len = (i % 2 === 0 ? 48 : 38) * (0.75 + progress * 0.25);
      const wid = i % 2 === 0 ? 18 : 14;

      ctx.save();
      ctx.translate(edgeX - dir * 8, ly);
      ctx.scale(dir, 1);
      ctx.rotate((i % 2 === 0 ? -0.22 : 0.24) + flutter);

      ctx.fillStyle = i % 3 === 0 ? theme.foliageSecondary : theme.foliagePrimary;
      ctx.strokeStyle = theme.foliageDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.45, wid, -6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Yaprak orta damarı
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.78, 0);
      ctx.stroke();

      // Küçük çiçek/tomurcuk vurgusu
      if (i % 3 === 1) {
        ctx.fillStyle = theme.blossom;
        ctx.beginPath();
        ctx.arc(len * 0.25, -wid * 0.55, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(len * 0.25, -wid * 0.55, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  drawCenterMedallion(ctx, cx, cy, sealT, theme) {
    const scale = 0.82 + easeOutBack(sealT) * 0.18;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.min(1, sealT * 1.15);
    ctx.scale(scale, scale);

    // Gölge
    ctx.fillStyle = 'rgba(12, 6, 2, 0.5)';
    ctx.beginPath();
    ctx.arc(0, 6, 48, 0, Math.PI * 2);
    ctx.fill();

    // Altın-kehribar mühür halkası
    const ringGrad = ctx.createRadialGradient(-10, -14, 6, 0, 0, 48);
    ringGrad.addColorStop(0, '#ffe89e');
    ringGrad.addColorStop(0.6, '#d48222');
    ringGrad.addColorStop(1, '#783c08');
    ctx.fillStyle = ringGrad;
    ctx.strokeStyle = '#261205';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // İç kadife/ahşap göbek
    ctx.fillStyle = '#3f220e';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pati kabartması
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath();
    ctx.ellipse(0, 5, 10.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [
      [-12, -5.5, -0.32],
      [-4.4, -11.2, -0.1],
      [4.4, -11.2, 0.1],
      [12, -5.5, 0.32],
    ];
    for (const [tx, ty, rot] of toes) {
      ctx.beginPath();
      ctx.ellipse(tx, ty, 3.9, 5.4, rot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Başlık parşömen şeridi (yalnızca bölüm/ekran adı verildiğinde)
    if (this.title) {
      const boxW = Math.max(250, Math.min(440, this.title.length * 11 + 80));
      const boxH = this.subtitle ? 54 : 38;
      const by = 60;

      ctx.fillStyle = '#fbf3e0';
      ctx.strokeStyle = '#2d180a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, by, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 17px "Fraunces", Georgia, serif';
      ctx.fillStyle = '#2a180b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.title, 0, by + (this.subtitle ? 19 : boxH / 2));

      if (this.subtitle) {
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#6b4d32';
        ctx.fillText(this.subtitle, 0, by + 39);
      }
    }

    ctx.restore();
  }
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
