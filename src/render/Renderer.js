import { TILE_TYPES } from '../core/Grid.js';
import { drawCatOnField } from './CatSprites.js';
import { drawGardenProp, drawGardenScene } from './GardenScene.js';
import { drawPest } from './PestSprites.js';
import { setupHiDPICanvas } from './UIIcons.js';

/**
 * Bahçe savaş alanı Canvas 2D çizicisi:
 * Statik bahçe zeminini offscreen önbellekte tutar; canlı biyom atmosferini (uçuşan polenler,
 * ateşböcekleri, dökülen sonbahar yaprakları, rüzgarda sallanan köşe yaprakları), dalga öncesi
 * çoklu patika akış rehberlerini, illüstratif mermileri, kedileri ve haşereleri çizer.
 */
export class Renderer {
  constructor(canvas, grid) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.grid = grid;

    this.logicalWidth = grid.width;
    this.logicalHeight = grid.height;
    this.dpr = 1;

    this.bgCanvas = document.createElement('canvas');
    this.time = 0;

    this.syncResolution();
    this.bakeStaticGarden();
  }

  syncResolution() {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (
      this.dpr !== dpr ||
      this.canvas.width !== Math.round(this.logicalWidth * dpr) ||
      this.canvas.height !== Math.round(this.logicalHeight * dpr)
    ) {
      this.dpr = dpr;
      this.canvas.width = Math.round(this.logicalWidth * dpr);
      this.canvas.height = Math.round(this.logicalHeight * dpr);
      this.bakeStaticGarden();
    }
  }

  bakeStaticGarden() {
    const dpr = this.dpr;
    this.bgCanvas.width = Math.round(this.logicalWidth * dpr);
    this.bgCanvas.height = Math.round(this.logicalHeight * dpr);

    const ctx = this.bgCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawGardenScene(ctx, this.grid);
  }

  render(state, dt) {
    this.time += dt;
    this.syncResolution();

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (state.effects.shakeX !== 0 || state.effects.shakeY !== 0) {
      ctx.translate(state.effects.shakeX, state.effects.shakeY);
    }

    ctx.drawImage(this.bgCanvas, 0, 0, this.logicalWidth, this.logicalHeight);

    // Zemin üstü krater/iniş izleri (birimlerin altında)
    if (typeof state.effects.renderGroundDecals === 'function') {
      state.effects.renderGroundDecals(ctx);
    }

    this.renderAmbientDetails(ctx, state);

    // Dalga başlamadan önce aktif giriş kollarını gösteren akıcı patika kılavuzu
    if (!state.waveActive && this.grid.routes.length > 1) {
      this.renderRouteFlowIndicators(ctx);
    }

    if (state.hazards) {
      for (const hz of state.hazards) {
        drawCatnipZone(ctx, hz, this.time);
      }
    }

    if (state.placingCatConfig) {
      this.renderBuildableGridGuide(ctx, state);
    }

    if (state.selectedCat) {
      drawRangeCircle(
        ctx,
        state.selectedCat.x,
        state.selectedCat.y,
        state.selectedCat.getRangePx(this.grid.tileSize),
        true,
        this.time,
        state.selectedCat.typeId === 'ankara'
      );
    }

    if (state.hoveredCell) {
      this.renderHoverPreview(ctx, state);
    }

    // Havadaki kozalak/kese mermilerinin iniş nişangahlarını zemine çiz
    for (const proj of state.projectiles) {
      if (proj.kind === 'mortar' && !proj.isClusterChild) {
        drawMortarLandingReticle(ctx, proj);
      }
    }

    for (const cat of state.cats) {
      drawCatOnField(ctx, cat, state.selectedCat && state.selectedCat.id === cat.id);
    }

    const sortedPests = [...state.pests].sort((a, b) => {
      if (a.flying !== b.flying) return a.flying ? 1 : -1;
      return a.y - b.y;
    });
    for (const pest of sortedPests) {
      drawPest(ctx, pest);
    }

    for (const proj of state.projectiles) {
      drawProjectile(ctx, proj, this.time);
    }

    state.effects.render(ctx, this.logicalWidth, this.logicalHeight);

    // Biyoma özel atmosfer hareketleri
    this.renderBiomeAtmosphere(ctx);


    ctx.restore();
  }

  renderAmbientDetails(ctx, state) {
    const ts = this.grid.tileSize;
    for (const decor of this.grid.decorCells) {
      if (decor.decorKind === 'pond') {
        const cx = decor.col * ts + ts * 0.5;
        const cy = decor.row * ts + ts * 0.5;

        for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
          const phase = (this.time * 0.55 + ringIdx * 0.5) % 1;
          const r = 8 + phase * 17;
          const alpha = (1 - phase) * 0.36;
          ctx.save();
          ctx.strokeStyle = `rgba(235, 250, 255, ${alpha})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(cx - 2, cy + 1, r, r * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Su parıltısı
        const glint = 0.35 + Math.sin(this.time * 3.4 + decor.col) * 0.25;
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 245, ${glint})`;
        ctx.beginPath();
        ctx.ellipse(cx - 10, cy - 6, 4.2, 1.8, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Veranda süt kasesi parıltısı ve yakın tehdit uyarısı
    const lastLane = this.grid.pathsCells && this.grid.pathsCells[0];
    const homeCell = lastLane && lastLane[lastLane.length - 1];
    if (homeCell) {
      const hx = homeCell.col * ts + 40;
      const hy = homeCell.row * ts + 40;
      let dangerNear = false;
      for (const p of state.pests) {
        if (!p.dead && Math.hypot(p.x - hx, p.y - hy) < 175) {
          dangerNear = true;
          break;
        }
      }

      if (dangerNear) {
        const pulse = 13 + Math.sin(this.time * 9) * 4;
        ctx.save();
        ctx.strokeStyle = 'rgba(228, 68, 48, 0.78)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(hx, hy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  renderRouteFlowIndicators(ctx) {
    const pulse = 2 * Math.sin(this.time * 4);
    for (const [outside, entry] of this.grid.routes) {
      const angle = Math.atan2(entry.y - outside.y, entry.x - outside.x);
      ctx.save();
      ctx.translate(entry.x, entry.y);
      ctx.rotate(angle);
      ctx.translate(10 + pulse, 0);
      ctx.beginPath();
      ctx.moveTo(-10, -7);
      ctx.lineTo(-2, -7);
      ctx.lineTo(-2, -12);
      ctx.lineTo(12, 0);
      ctx.lineTo(-2, 12);
      ctx.lineTo(-2, 7);
      ctx.lineTo(-10, 7);
      ctx.closePath();
      ctx.fillStyle = '#f1c879';
      ctx.strokeStyle = '#6d5138';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderBiomeAtmosphere(ctx) {
    const biome = this.grid.biome || 'garden';
    const w = this.logicalWidth;
    const h = this.logicalHeight;

    ctx.save();
    if (biome === 'autumn') {
      // Süzülen sonbahar akçaağaç yaprakları
      for (let i = 0; i < 9; i++) {
        const speed = 22 + (i % 4) * 7;
        const lx = ((i * 137 + this.time * speed) % (w + 60)) - 30;
        const ly = ((i * 89 + this.time * (14 + (i % 3) * 5) + Math.sin(this.time * 1.8 + i) * 18) % (h + 40)) - 20;
        const rot = this.time * (1.2 + (i % 3) * 0.4) + i;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = i % 2 === 0 ? '#df6824' : '#eba828';
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.quadraticCurveTo(0, -3.6, 5, 0);
        ctx.quadraticCurveTo(0, 3.6, -5, 0);
        ctx.fill();
        ctx.restore();
      }
    } else if (biome === 'courtyard') {
      // Alacakaranlık ateşböcekleri
      for (let i = 0; i < 10; i++) {
        const fx = ((i * 113 + Math.sin(this.time * 0.65 + i * 1.7) * 42) % w + w) % w;
        const fy = ((i * 79 + Math.cos(this.time * 0.55 + i * 2.1) * 34) % h + h) % h;
        const glow = 0.35 + Math.sin(this.time * 3.2 + i * 1.9) * 0.35;
        if (glow > 0.1) {
          ctx.fillStyle = `rgba(206, 252, 142, ${glow})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.4 + glow * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Güneşli bahçe polen ve karahindiba tohumları
      for (let i = 0; i < 8; i++) {
        const px = ((i * 149 + this.time * (12 + (i % 3) * 4)) % (w + 40)) - 20;
        const py = ((i * 97 + Math.sin(this.time * 1.3 + i * 1.4) * 22) % h + h) % h;
        ctx.fillStyle = 'rgba(255, 250, 224, 0.52)';
        ctx.beginPath();
        ctx.arc(px, py, 1.9 + (i % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  renderBuildableGridGuide(ctx, state) {
    const ts = this.grid.tileSize;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 248, 195, 0.56)';

    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        if (this.grid.canPlaceAt(c, r)) {
          ctx.beginPath();
          ctx.arc((c + 0.5) * ts, (r + 0.5) * ts, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (state.gardenIntro && !state.waveActive) {
      const wave = state.waveManager.currentWaveNumber;
      const type = state.placingCatConfig.id;
      const col = wave === 1 && type === 'tekir' ? 2 : wave === 2 && type === 'siyam' ? 4 : null;
      if (col !== null && !state.cats.some((cat) => cat.typeId === type) && this.grid.canPlaceAt(col, 3)) {
        const { x, y } = this.grid.getCellCenter(col, 3);
        ctx.beginPath();
        ctx.ellipse(x, y, 25, 22, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(248, 216, 128, 0.38)';
        ctx.fill();
        ctx.strokeStyle = '#f4dea0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderHoverPreview(ctx, state) {
    const { col, row } = state.hoveredCell;
    const tile = this.grid.getTile(col, row);
    if (!tile) return;

    const ts = this.grid.tileSize;
    const x = col * ts;
    const y = row * ts;
    const cx = x + ts / 2;
    const cy = y + ts / 2;

    if (!state.placingCatConfig) {
      if (tile.cat) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 248, 222, 0.78)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, ts - 8, ts - 8, 10);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    const canPlace = this.grid.canPlaceAt(col, row);
    const canAfford = state.economy.canAfford(state.placingCatConfig.cost);
    const valid = canPlace && canAfford;
    const rangePx = state.placingCatConfig.levels[0].range * ts;

    drawRangeCircle(
      ctx,
      cx,
      cy,
      rangePx,
      valid,
      this.time,
      state.placingCatConfig.id === 'ankara'
    );

    ctx.save();
    ctx.fillStyle = valid ? 'rgba(225, 248, 198, 0.36)' : 'rgba(198, 66, 50, 0.38)';
    ctx.strokeStyle = valid ? '#f7fce9' : '#ffd4cd';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, ts - 6, ts - 6, 9);
    ctx.fill();
    ctx.stroke();

    if (!valid) {
      ctx.strokeStyle = 'rgba(255, 232, 226, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 24, y + 24);
      ctx.lineTo(x + ts - 24, y + ts - 24);
      ctx.moveTo(x + ts - 24, y + 24);
      ctx.lineTo(x + 24, y + ts - 24);
      ctx.stroke();
    } else {
      ctx.globalAlpha = 0.8;
      drawCatOnField(ctx, {
        isGhost: true,
        typeId: state.placingCatConfig.id,
        config: state.placingCatConfig,
        level: 1,
        x: cx,
        y: cy,
        angle: 0,
        animTime: this.time,
        placeTimer: 1,
        placeDuration: 1,
        attackTimer: 0,
        attackDuration: 0.2,
        earTwitchProgress: 0,
        earTwitchSide: 1,
        blinkTimer: 0,
        swipeSide: 1,
      }, false);
    }
    ctx.restore();
  }
}

export function drawEnvPreviewTile(canvas, kind) {
  setupHiDPICanvas(canvas, 40, 40, (ctx) => {
    ctx.fillStyle = '#73a73b';
    ctx.fillRect(0, 0, 40, 40);

    ctx.save();
    ctx.translate(20, 20);
    ctx.scale(0.47, 0.47);
    ctx.lineJoin = 'round';
    drawGardenProp(ctx, kind);
    ctx.restore();
  });
}

function drawMortarLandingReticle(ctx, proj) {
  const t = Math.min(1, proj.elapsed / Math.max(0.05, proj.flightTime));
  const r = Math.max(8, (proj.splashRadius || 48) * (1.05 - t * 0.22));
  ctx.save();
  ctx.translate(proj.targetX, proj.targetY);
  ctx.globalAlpha = 0.22 + t * 0.35;
  ctx.strokeStyle = '#ffd97d';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCatnipZone(ctx, hz, time) {
  const fade = Math.min(1, hz.life / 0.6);
  ctx.save();
  ctx.globalAlpha = fade * 0.86;

  const grad = ctx.createRadialGradient(hz.x, hz.y, 6, hz.x, hz.y, hz.radius);
  grad.addColorStop(0, hz.armorMelt > 0 ? 'rgba(130, 245, 165, 0.58)' : 'rgba(105, 224, 132, 0.48)');
  grad.addColorStop(0.7, 'rgba(72, 184, 106, 0.28)');
  grad.addColorStop(1, 'rgba(72, 184, 106, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(154, 248, 178, 0.68)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = time * 14;
  ctx.beginPath();
  ctx.arc(hz.x, hz.y, hz.radius * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dönen illüstratif nane yaprakları ve altın polen zerrecikleri
  for (let i = 0; i < 5; i++) {
    const a = time * 1.35 + (i * Math.PI * 2) / 5;
    const lx = hz.x + Math.cos(a) * (hz.radius * 0.46);
    const ly = hz.y + Math.sin(a) * (hz.radius * 0.4);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + Math.PI / 3);
    if (i % 2 === 0) {
      ctx.fillStyle = '#48b862';
      ctx.strokeStyle = '#1f592c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4.5, 0);
      ctx.quadraticCurveTo(0, -3.2, 4.5, 0);
      ctx.quadraticCurveTo(0, 3.2, -4.5, 0);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffe074';
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawRangeCircle(ctx, cx, cy, radius, valid, time, isSupport = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  if (!valid) {
    ctx.fillStyle = 'rgba(198, 66, 50, 0.15)';
  } else if (isSupport) {
    ctx.fillStyle = 'rgba(255, 228, 138, 0.18)';
  } else {
    ctx.fillStyle = 'rgba(238, 250, 222, 0.17)';
  }
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = !valid
    ? 'rgba(250, 178, 168, 0.85)'
    : isSupport
    ? 'rgba(255, 224, 122, 0.92)'
    : 'rgba(255, 250, 232, 0.88)';
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -time * 18;
  ctx.stroke();
  ctx.restore();
}

function drawProjectile(ctx, proj) {
  ctx.save();

  if (proj.kind === 'yarn') {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      for (let i = 1; i < proj.trail.length; i++) {
        ctx.lineTo(proj.trail[i].x, proj.trail[i].y);
      }
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
    }

    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.spinAngle);

    // Sarılı yün yumağı dokusu
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
    ctx.fillStyle = proj.color;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#2d1c12';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-1.5, 0, 5.2, -0.9, 0.9);
    ctx.moveTo(-5, -3);
    ctx.quadraticCurveTo(0, 1, 5, -2);
    ctx.moveTo(-4, 3.5);
    ctx.quadraticCurveTo(1, -1, 5, 3);
    ctx.stroke();
  } else if (proj.kind === 'thorn') {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = 'rgba(72, 178, 92, 0.6)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
    }

    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.angle);

    // Gül dikeni oku + kızıl uç + yan yaprakçık
    ctx.fillStyle = '#388542';
    ctx.strokeStyle = '#183b1c';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(10.5, 0);
    ctx.lineTo(-5.5, -3.6);
    ctx.lineTo(-3.2, 0);
    ctx.lineTo(-5.5, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d94536';
    ctx.beginPath();
    ctx.moveTo(10.5, 0);
    ctx.lineTo(4.2, -1.7);
    ctx.lineTo(4.2, 1.7);
    ctx.closePath();
    ctx.fill();
  } else if (proj.kind === 'mortar') {
    const shadowScale = Math.max(0.45, 1 - proj.arcHeight / 120);
    ctx.fillStyle = 'rgba(34, 22, 11, 0.28)';
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y + 4, 9.5 * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const rScale = (proj.isClusterChild ? 0.68 : 1) * (1 + proj.arcHeight / 170);
    ctx.translate(proj.x, proj.y - proj.arcHeight);
    ctx.scale(rScale, rScale);
    ctx.rotate(proj.spinAngle);

    // Katmanlı çam kozalağı çizimi
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 7.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#854e22';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#381e0a';
    ctx.stroke();

    ctx.strokeStyle = '#cfa06e';
    ctx.lineWidth = 1.1;
    for (const ox of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.arc(ox, 0, 4.2, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (proj.kind === 'trapPouch') {
    ctx.fillStyle = 'rgba(34, 22, 11, 0.22)';
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y + 3, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(proj.x, proj.y - proj.arcHeight);
    ctx.rotate(proj.spinAngle * 0.6);

    // Bağcıklı keten kedi nanesi kesesi
    ctx.fillStyle = '#d9be8c';
    ctx.strokeStyle = '#473016';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 1.5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4cb866';
    ctx.beginPath();
    ctx.moveTo(-3.5, -4);
    ctx.lineTo(0, -8.5);
    ctx.lineTo(3.5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'pierce') {
    if (proj.trail.length > 1) {
      const grad = ctx.createLinearGradient(
        proj.trail[0].x,
        proj.trail[0].y,
        proj.x,
        proj.y
      );
      grad.addColorStop(0, 'rgba(110, 214, 245, 0)');
      grad.addColorStop(1, 'rgba(110, 214, 245, 0.78)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
    }

    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.angle);

    // Van kedisi çift renkli (kehribar & turkuaz) tüy mızrağı
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#264554';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(2, -4.2, -10, -2.2);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-10, 2.2);
    ctx.quadraticCurveTo(2, 4.2, 13, 0);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#f0a630';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
  }

  ctx.restore();
}
