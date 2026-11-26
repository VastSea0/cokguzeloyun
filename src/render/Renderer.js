import { TILE_TYPES } from '../core/Grid.js';
import { drawCatOnField } from './CatSprites.js';
import { drawPest } from './PestSprites.js';
import { setupHiDPICanvas } from './UIIcons.js';

/**
 * Bahçe savaş alanı Canvas 2D çizicisi.
 * Güneş ışığı/ağaç gölgesi katmanlı çim zemini, kabartmalı taş patikayı ve dekoratif engelleri
 * offscreen önbellekte üretir; her karede canlı birimleri ve efektleri işler.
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

    // 1. Canlı bahçe çimi dama dokusu
    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const x = c * ts;
        const y = r * ts;
        const checker = (r + c) % 2 === 0;

        ctx.fillStyle = checker ? '#76aa3e' : '#6b9d35';
        ctx.fillRect(x, y, ts, ts);

        const seed = hash2D(c, r);
        ctx.fillStyle = seed > 0.5 ? 'rgba(156, 198, 92, 0.22)' : 'rgba(66, 102, 30, 0.14)';
        ctx.beginPath();
        ctx.arc(x + 22 + seed * 30, y + 24 + ((seed * 7) % 1) * 28, 17, 0, Math.PI * 2);
        ctx.fill();

        const tile = this.grid.getTile(c, r);
        if (tile && tile.type === TILE_TYPES.GRASS) {
          drawGrassTufts(ctx, x, y, ts, c, r);
        }
      }
    }

    // Orta bahçe sıcak gün ışığı aydınlatması
    const sunGlow = ctx.createRadialGradient(
      this.logicalWidth * 0.48,
      this.logicalHeight * 0.48,
      40,
      this.logicalWidth * 0.48,
      this.logicalHeight * 0.48,
      this.logicalWidth * 0.56
    );
    sunGlow.addColorStop(0, 'rgba(255, 248, 196, 0.16)');
    sunGlow.addColorStop(1, 'rgba(34, 58, 14, 0.12)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    // 2. Taş patika dış toprak oluğu
    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const tile = this.grid.getTile(c, r);
        if (!tile || (tile.type !== TILE_TYPES.PATH && tile.type !== TILE_TYPES.HOME)) continue;
        const x = c * ts;
        const y = r * ts;
        ctx.fillStyle = '#755332';
        ctx.fillRect(x - 4, y - 4, ts + 8, ts + 8);
      }
    }

    // 3. Kaldırım taşları, veranda ve çevre öğeleri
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

    // Sol bahçe çiti giriş noktası
    const entry = this.grid.pathCells[0];
    drawGardenGateEntry(ctx, entry.col * ts, entry.row * ts, ts);

    // 4. Köşelerde yumuşak ağaç dalı gölgeleri ve çerçeve yaprakları (derinlik hissi)
    drawCanopyShadows(ctx, this.logicalWidth, this.logicalHeight);
    drawArenaCornerLeaves(ctx, this.logicalWidth, this.logicalHeight);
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

    this.renderAmbientDetails(ctx);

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
        this.time
      );
    }

    if (state.hoveredCell) {
      this.renderHoverPreview(ctx, state);
    }

    for (const cat of state.cats) {
      drawCatOnField(ctx, cat, state.selectedCat && state.selectedCat.id === cat.id);
    }

    const sortedPests = [...state.pests].sort((a, b) => a.y - b.y);
    for (const pest of sortedPests) {
      drawPest(ctx, pest);
    }

    for (const proj of state.projectiles) {
      drawProjectile(ctx, proj);
    }

    state.effects.render(ctx, this.logicalWidth, this.logicalHeight);

    ctx.restore();
  }

  renderAmbientDetails(ctx) {
    const ts = this.grid.tileSize;
    for (const decor of this.grid.decorCells) {
      if (decor.decorKind === 'pond') {
        const cx = decor.col * ts + ts * 0.5;
        const cy = decor.row * ts + ts * 0.5;
        const r = 10 + ((this.time * 9) % 16);
        const alpha = Math.max(0, 1 - (r - 10) / 16) * 0.36;
        ctx.save();
        ctx.strokeStyle = `rgba(235, 250, 255, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx - 2, cy + 1, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  renderBuildableGridGuide(ctx) {
    const ts = this.grid.tileSize;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 228, 0.22)';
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
        ctx.strokeStyle = 'rgba(255, 248, 222, 0.72)';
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

    drawRangeCircle(ctx, cx, cy, rangePx, valid, this.time);

    ctx.save();
    ctx.fillStyle = valid ? 'rgba(225, 248, 198, 0.35)' : 'rgba(198, 66, 50, 0.38)';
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
      ctx.globalAlpha = 0.78;
      drawCatOnField(ctx, {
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

/**
 * Sağ paneldeki "Çevre Öğeleri" sekmesi için minyatür saha kareleri çizer.
 */
export function drawEnvPreviewTile(canvas, kind) {
  setupHiDPICanvas(canvas, 42, 42, (ctx) => {
    ctx.fillStyle = '#73a73b';
    ctx.fillRect(0, 0, 42, 42);

    ctx.save();
    ctx.scale(42 / 80, 42 / 80);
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

function drawRangeCircle(ctx, cx, cy, radius, valid, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = valid ? 'rgba(238, 250, 222, 0.17)' : 'rgba(198, 66, 50, 0.15)';
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = valid ? 'rgba(255, 250, 232, 0.85)' : 'rgba(250, 178, 168, 0.85)';
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -time * 18;
  ctx.stroke();
  ctx.restore();
}

function drawGrassTufts(ctx, x, y, ts, col, row) {
  const s1 = hash2D(col * 3 + 1, row * 7 + 2);
  const s2 = hash2D(col * 5 + 4, row * 3 + 9);

  if (s1 > 0.34) {
    const tx = x + 16 + s1 * (ts - 32);
    const ty = y + 18 + s2 * (ts - 34);
    ctx.strokeStyle = '#4c7624';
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

  // Seyrek papatya ve sarı kır çiçekleri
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
  // Derz dolgusu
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

    // Üst kenar gün ışığı parlaması
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + st.ox + 5, y + st.oy + 2);
    ctx.lineTo(x + st.ox + st.w - 5, y + st.oy + 2);
    ctx.stroke();
  }
}

function drawGardenGateEntry(ctx, x, y, ts) {
  ctx.save();
  for (const py of [y + 3, y + ts - 15]) {
    ctx.fillStyle = '#6b4428';
    ctx.strokeStyle = '#38200f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x + 2, py, 13, 12, 3);
    ctx.fill();
    ctx.stroke();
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

  // Kırmızı veranda paspası
  ctx.fillStyle = '#cf5a3c';
  ctx.strokeStyle = '#5c2113';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x + 32, y + 19, 26, 42, 5);
  ctx.fill();
  ctx.stroke();

  // Süt kasesi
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

function drawArenaCornerLeaves(ctx, w, h) {
  const corners = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];

  for (const [cx, cy, sx, sy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    const leaves = [
      { x: 4, y: 24, r: 0.35, len: 34, wid: 13, c: '#5c9431' },
      { x: 24, y: 4, r: 1.18, len: 32, wid: 12, c: '#6ba63b' },
      { x: 8, y: 8, r: 0.78, len: 38, wid: 14, c: '#4b7e24' },
    ];

    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.r);
      ctx.fillStyle = lf.c;
      ctx.strokeStyle = 'rgba(25, 46, 11, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(lf.len * 0.45, -lf.wid, lf.len, 0);
      ctx.quadraticCurveTo(lf.len * 0.45, lf.wid, -6, 0);
      ctx.fill();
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
      ctx.lineWidth = 2.6;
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
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fillStyle = proj.color;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#2d1c12';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 250, 242, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-1, 0, 4.8, -1.1, 1.1);
    ctx.moveTo(-4.5, -2.5);
    ctx.quadraticCurveTo(0, 1, 4.5, -2);
    ctx.stroke();
  } else if (proj.kind === 'mortar') {
    const shadowScale = Math.max(0.45, 1 - proj.arcHeight / 120);
    ctx.fillStyle = 'rgba(34, 22, 11, 0.28)';
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y + 4, 10 * shadowScale, 6.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const scaleBoost = 1 + proj.arcHeight / 175;
    ctx.translate(proj.x, proj.y - proj.arcHeight);
    ctx.scale(scaleBoost, scaleBoost);
    ctx.rotate(proj.spinAngle);

    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 7.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7c481f';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#381e0a';
    ctx.stroke();

    ctx.strokeStyle = '#b97b45';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(4, 4);
    ctx.moveTo(-4, 4);
    ctx.lineTo(5, -4);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
  } else if (proj.kind === 'pierce') {
    if (proj.trail.length > 1) {
      ctx.strokeStyle = 'rgba(130, 214, 240, 0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.trail[0].x, proj.trail[0].y);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
    }

    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.angle);

    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-4, -4.2);
    ctx.lineTo(-10, -2.2);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-10, 2.2);
    ctx.lineTo(-4, 4.2);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-10, 0, 12, 0);
    grad.addColorStop(0, '#d99326');
    grad.addColorStop(0.5, '#fffdf7');
    grad.addColorStop(1, '#38a3cf');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#2b2118';
    ctx.stroke();
  }

  ctx.restore();
}

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
