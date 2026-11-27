import { TILE_TYPES } from '../core/Grid.js';
import { drawCatOnField } from './CatSprites.js';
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

    const ts = this.grid.tileSize;
    const biome = this.grid.biome || 'garden';
    const grassA = biome === 'autumn' ? '#8c913b' : biome === 'courtyard' ? '#517a48' : '#76aa3e';
    const grassB = biome === 'autumn' ? '#7f8432' : biome === 'courtyard' ? '#476e3f' : '#6b9d35';

    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const x = c * ts;
        const y = r * ts;
        const checker = (r + c) % 2 === 0;

        ctx.fillStyle = checker ? grassA : grassB;
        ctx.fillRect(x, y, ts, ts);

        const seed = hash2D(c, r);
        ctx.fillStyle = seed > 0.5 ? 'rgba(186, 212, 102, 0.16)' : 'rgba(38, 62, 18, 0.14)';
        ctx.beginPath();
        ctx.arc(x + 22 + seed * 30, y + 24 + ((seed * 7) % 1) * 28, 17, 0, Math.PI * 2);
        ctx.fill();

        const tile = this.grid.getTile(c, r);
        if (tile && tile.type === TILE_TYPES.GRASS) {
          drawGrassTufts(ctx, x, y, ts, c, r, biome);
        }
      }
    }

    const sunGlow = ctx.createRadialGradient(
      this.logicalWidth * 0.48,
      this.logicalHeight * 0.48,
      40,
      this.logicalWidth * 0.48,
      this.logicalHeight * 0.48,
      this.logicalWidth * 0.56
    );
    sunGlow.addColorStop(
      0,
      biome === 'courtyard' ? 'rgba(190, 232, 245, 0.13)' : 'rgba(255, 248, 196, 0.17)'
    );
    sunGlow.addColorStop(1, 'rgba(30, 52, 14, 0.14)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const tile = this.grid.getTile(c, r);
        if (!tile || (tile.type !== TILE_TYPES.PATH && tile.type !== TILE_TYPES.HOME)) continue;
        ctx.fillStyle = '#755332';
        ctx.fillRect(c * ts - 4, r * ts - 4, ts + 8, ts + 8);
      }
    }

    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const tile = this.grid.getTile(c, r);
        if (!tile) continue;
        const x = c * ts;
        const y = r * ts;

        if (tile.type === TILE_TYPES.PATH) {
          drawStonePathTile(ctx, x, y, ts, c, r);
        } else if (tile.type === TILE_TYPES.HOME) {
          drawStonePathTile(ctx, x, y, ts, c, r);
          drawHomeVerandaTile(ctx, x, y, ts);
        } else if (tile.type === TILE_TYPES.DECOR) {
          drawDecorObstacle(ctx, x, y, ts, tile.decorKind);
        }
      }
    }

    const entries = this.grid.entryCells || [this.grid.pathCells[0]];
    for (const entry of entries) {
      if (entry) {
        drawGardenGateEntry(ctx, entry.col * ts, entry.row * ts, ts, this.grid.rows);
      }
    }

    drawCanopyShadows(ctx, this.logicalWidth, this.logicalHeight);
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
    if (state.waveActive === false) {
      this.renderRouteFlowIndicators(ctx);
    }

    if (state.hazards) {
      for (const hz of state.hazards) {
        drawCatnipZone(ctx, hz, this.time);
      }
    }

    if (state.placingCatConfig) {
      this.renderBuildableGridGuide(ctx);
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

    // Biyoma özel uçuşan atmosfer parçacıkları ve rüzgarda sallanan köşe yaprakları
    this.renderBiomeAtmosphere(ctx);
    drawAnimatedCornerLeaves(ctx, this.logicalWidth, this.logicalHeight, this.time, this.grid.biome);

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
      const hx = homeCell.col * ts + 65;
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
    const routes = this.grid.routes || [this.grid.waypoints];
    ctx.save();

    for (let rIdx = 0; rIdx < routes.length; rIdx++) {
      const pts = routes[rIdx];
      if (!pts || pts.length < 2) continue;

      // Her rota boyunca hareket eden yumuşak kehribar yön okları
      ctx.strokeStyle = 'rgba(255, 238, 184, 0.42)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 18]);
      ctx.lineDashOffset = -this.time * 42;

      ctx.beginPath();
      ctx.moveTo(pts[1].x, pts[1].y);
      for (let i = 2; i < pts.length - 1; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }

    ctx.setLineDash([]);
    // Giriş kapılarında nefes alan uyarı halkası
    const ts = this.grid.tileSize;
    const pulse = 0.55 + Math.sin(this.time * 4.2) * 0.28;
    for (const entry of this.grid.entryCells || []) {
      if (!entry) continue;
      const ex = entry.col * ts + ts * 0.5;
      const ey = entry.row * ts + ts * 0.5;
      ctx.strokeStyle = `rgba(246, 178, 75, ${pulse * 0.65})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, 14 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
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

  renderBuildableGridGuide(ctx) {
    const ts = this.grid.tileSize;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 228, 0.24)';
    ctx.lineWidth = 1;

    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        if (this.grid.canPlaceAt(c, r)) {
          ctx.strokeRect(c * ts + 2, r * ts + 2, ts - 4, ts - 4);
        }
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
      });
    }
    ctx.restore();
  }
}

export function drawEnvPreviewTile(canvas, kind) {
  setupHiDPICanvas(canvas, 40, 40, (ctx) => {
    ctx.fillStyle = '#73a73b';
    ctx.fillRect(0, 0, 40, 40);

    ctx.save();
    ctx.scale(40 / 80, 40 / 80);
    if (kind === 'path') {
      drawStonePathTile(ctx, 0, 0, 80, 1, 2);
    } else if (kind === 'home') {
      drawStonePathTile(ctx, 0, 0, 80, 11, 6);
      drawHomeVerandaTile(ctx, 0, 0, 80);
    } else {
      drawDecorObstacle(ctx, 0, 0, 80, kind);
    }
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

function drawGrassTufts(ctx, x, y, ts, col, row, biome = 'garden') {
  const s1 = hash2D(col * 3 + 1, row * 7 + 2);
  const s2 = hash2D(col * 5 + 4, row * 3 + 9);

  if (s1 > 0.34) {
    const tx = x + 16 + s1 * (ts - 32);
    const ty = y + 18 + s2 * (ts - 34);
    ctx.strokeStyle = biome === 'autumn' ? '#636120' : biome === 'courtyard' ? '#33522c' : '#4c7624';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - 3, ty - 6, tx - 5, ty - 9);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 1, ty - 7, tx + 2, ty - 10);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 4, ty - 5, tx + 6, ty - 8);
    ctx.stroke();
  }

  if (biome === 'autumn' && s2 > 0.62) {
    const lx = x + 16 + ((s1 * 49) % (ts - 32));
    const ly = y + 16 + ((s2 * 43) % (ts - 32));
    ctx.fillStyle = s1 > 0.5 ? '#d96926' : '#e8a829';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.2, 2.4, s1 * 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (s2 > 0.8) {
    const fx = x + 18 + ((s1 * 53) % (ts - 36));
    const fy = y + 18 + ((s2 * 47) % (ts - 36));
    ctx.fillStyle = s1 > 0.56 ? '#fbf7eb' : '#f5c648';
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 3.1, fy + Math.sin(a) * 3.1, 1.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d9811e';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.75, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStonePathTile(ctx, x, y, ts, col, row) {
  ctx.fillStyle = '#bca17c';
  ctx.fillRect(x, y, ts, ts);

  const stones = [
    { ox: 4, oy: 4, w: 34, h: 34, r: 6, shade: '#e5d6b8' },
    { ox: 42, oy: 4, w: 34, h: 34, r: 6, shade: '#dfd0b0' },
    { ox: 4, oy: 42, w: 34, h: 34, r: 6, shade: '#dfd0b2' },
    { ox: 42, oy: 42, w: 34, h: 34, r: 6, shade: '#e8dac0' },
  ];

  const jitter = (hash2D(col, row) - 0.5) * 1.6;
  for (const st of stones) {
    ctx.fillStyle = st.shade;
    ctx.strokeStyle = '#9e825d';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(x + st.ox + jitter * 0.3, y + st.oy, st.w, st.h, st.r);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 242, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + st.ox + 5, y + st.oy + 2);
    ctx.lineTo(x + st.ox + st.w - 5, y + st.oy + 2);
    ctx.stroke();
  }
}

function drawGardenGateEntry(ctx, x, y, ts, totalRows = 8) {
  ctx.save();
  const row = Math.round(y / ts);
  const col = Math.round(x / ts);

  if (col === 0) {
    for (const py of [y + 3, y + ts - 15]) {
      ctx.fillStyle = '#6b4428';
      ctx.strokeStyle = '#38200f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x + 2, py, 13, 12, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(188, 66, 42, 0.76)';
    ctx.beginPath();
    ctx.moveTo(x + 28, y + ts * 0.5);
    ctx.lineTo(x + 16, y + ts * 0.5 - 7);
    ctx.lineTo(x + 16, y + ts * 0.5 + 7);
    ctx.closePath();
    ctx.fill();
  } else if (row === 0 || row === totalRows - 1) {
    const isTop = row === 0;
    for (const px of [x + 3, x + ts - 15]) {
      ctx.fillStyle = '#6b4428';
      ctx.strokeStyle = '#38200f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(px, isTop ? y + 2 : y + ts - 14, 12, 12, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(188, 66, 42, 0.76)';
    ctx.beginPath();
    if (isTop) {
      ctx.moveTo(x + ts * 0.5, y + 28);
      ctx.lineTo(x + ts * 0.5 - 7, y + 16);
      ctx.lineTo(x + ts * 0.5 + 7, y + 16);
    } else {
      ctx.moveTo(x + ts * 0.5, y + ts - 28);
      ctx.lineTo(x + ts * 0.5 - 7, y + ts - 16);
      ctx.lineTo(x + ts * 0.5 + 7, y + ts - 16);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHomeVerandaTile(ctx, x, y, ts) {
  ctx.save();
  ctx.fillStyle = '#8b5a36';
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x + 28, y - 6, ts - 26, ts + 12, 6);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#5c381f';
  ctx.lineWidth = 1.3;
  for (let py = y + 6; py < y + ts + 6; py += 14) {
    ctx.beginPath();
    ctx.moveTo(x + 29, py);
    ctx.lineTo(x + ts, py);
    ctx.stroke();
  }

  ctx.fillStyle = '#cf5a3c';
  ctx.strokeStyle = '#5c2113';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x + 32, y + 19, 26, 42, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3f8094';
  ctx.strokeStyle = '#1e424d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 65, y + 40, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff9ec';
  ctx.beginPath();
  ctx.arc(x + 65, y + 40, 6.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDecorObstacle(ctx, x, y, ts, kind) {
  const cx = x + ts / 2;
  const cy = y + ts / 2;
  ctx.save();

  if (kind === 'pond') {
    ctx.fillStyle = 'rgba(28, 44, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 4, 33, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8c887e';
    ctx.strokeStyle = '#4e4b44';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 32, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const waterGrad = ctx.createRadialGradient(cx - 5, cy - 4, 3, cx, cy, 26);
    waterGrad.addColorStop(0, '#78c6d9');
    waterGrad.addColorStop(1, '#367c91');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26.5, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#539442';
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 1, 8.5, 0.3, Math.PI * 1.9);
    ctx.lineTo(cx + 6, cy - 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbf0d9';
    ctx.beginPath();
    ctx.arc(cx + 7, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'flowerbed') {
    ctx.fillStyle = 'rgba(28, 44, 14, 0.26)';
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 17, ts - 20, ts - 28, 10);
    ctx.fill();

    ctx.fillStyle = '#8f5630';
    ctx.strokeStyle = '#472611';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 14, ts - 20, ts - 28, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#523721';
    ctx.beginPath();
    ctx.roundRect(x + 15, y + 19, ts - 30, ts - 38, 6);
    ctx.fill();

    const bushes = [
      { bx: cx - 13, by: cy - 3, c: '#558c38', fc: '#f0a22e' },
      { bx: cx + 12, by: cy + 2, c: '#4b7e31', fc: '#df5548' },
      { bx: cx, by: cy - 1, c: '#639c42', fc: '#f8da5b' },
    ];
    for (const b of bushes) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(b.bx, b.by, 11.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.fc;
      ctx.beginPath();
      ctx.arc(b.bx - 2.5, b.by - 2, 3.1, 0, Math.PI * 2);
      ctx.arc(b.bx + 4, b.by + 2.2, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(28, 44, 14, 0.26)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 7, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6e482b';
    ctx.strokeStyle = '#3b2413';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, 21.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d8b489';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 18.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#9e7449';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 11.5, 7.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCanopyShadows(ctx, w, h) {
  ctx.save();
  const blobs = [
    [35, 25, 115],
    [130, 12, 85],
    [w - 40, 22, 110],
    [w - 140, 10, 80],
    [30, h - 25, 95],
    [w - 45, h - 20, 90],
  ];
  for (const [bx, by, br] of blobs) {
    const g = ctx.createRadialGradient(bx, by, br * 0.15, bx, by, br);
    g.addColorStop(0, 'rgba(28, 54, 12, 0.34)');
    g.addColorStop(1, 'rgba(28, 54, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAnimatedCornerLeaves(ctx, w, h, time, biome = 'garden') {
  const corners = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];

  const c1 = biome === 'autumn' ? '#c96224' : biome === 'courtyard' ? '#3f7354' : '#5c9431';
  const c2 = biome === 'autumn' ? '#e39629' : biome === 'courtyard' ? '#528c69' : '#6ba63b';
  const c3 = biome === 'autumn' ? '#9c4318' : biome === 'courtyard' ? '#2d573e' : '#4b7e24';

  for (let idx = 0; idx < corners.length; idx++) {
    const [cx, cy, sx, sy] = corners[idx];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    const sway = Math.sin(time * 1.6 + idx * 1.2) * 0.055;
    const leaves = [
      { x: 4, y: 24, r: 0.35 + sway, len: 35, wid: 13, c: c1 },
      { x: 24, y: 4, r: 1.18 - sway * 0.8, len: 33, wid: 12, c: c2 },
      { x: 8, y: 8, r: 0.78 + sway * 0.6, len: 39, wid: 14, c: c3 },
    ];

    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.r);
      ctx.fillStyle = lf.c;
      ctx.strokeStyle = 'rgba(22, 38, 10, 0.68)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(lf.len * 0.45, -lf.wid, lf.len, 0);
      ctx.quadraticCurveTo(lf.len * 0.45, lf.wid, -6, 0);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 214, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(lf.len * 0.76, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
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

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
