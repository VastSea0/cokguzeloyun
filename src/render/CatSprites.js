import { drawGardenCat } from './GardenCats.js';

/**
 * 8 kedi ırkının saha üstü ve portre prosedürel çizimleri:
 * Havadan zıplayarak iniş (hop & squash-stretch), saldırı öncesi gerilme/atılma,
 * ırka özel illüstratif aksesuarlar (papyon, fular, hazır yün yumağı, statik kıvılcım,
 * dönen destek taç yaprakları) ve okunaklı seviye yıldız rozetleri içerir.
 */

export function drawCatOnField(ctx, cat, isSelected = false) {
  const { level, animTime } = cat;

  // Yerleştirme ve seviye atlamada zıplayarak iniş + squash & stretch
  let placeScaleX = 1;
  let placeScaleY = 1;
  let dropOffsetY = 0;
  if (cat.placeTimer < cat.placeDuration && cat.placeDuration > 0) {
    const p = Math.max(0, Math.min(1, cat.placeTimer / cat.placeDuration));
    if (p < 0.42) {
      const airT = p / 0.42;
      dropOffsetY = -18 * (1 - airT * airT);
      placeScaleX = 0.92;
      placeScaleY = 1.1;
    } else if (p < 0.72) {
      const squashT = Math.sin(((p - 0.42) / 0.3) * Math.PI);
      placeScaleX = 1 + squashT * 0.2;
      placeScaleY = 1 - squashT * 0.16;
    } else {
      const settleT = (p - 0.72) / 0.28;
      const bounce = Math.sin(settleT * Math.PI) * 0.06;
      placeScaleX = 1 - bounce;
      placeScaleY = 1 + bounce;
    }
  }

  ctx.save();
  ctx.translate(cat.x, cat.y);

  // Ankara kedisi dönen taç yapraklı destek aurası
  if (cat.typeId === 'ankara' && !cat.isGhost) {
    const pulse = 24.5 + Math.sin(animTime * 3) * 2.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 2, pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 224, 130, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const ra = animTime * 1.1 + (i * Math.PI) / 2;
      ctx.fillStyle = 'rgba(255, 238, 168, 0.85)';
      ctx.beginPath();
      ctx.arc(Math.cos(ra) * pulse, 2 + Math.sin(ra) * pulse, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ankara aurasından güç alan dost kedilerde altın parıltı halkası
  if (cat.isBuffed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 222, 115, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -animTime * 15;
    ctx.beginPath();
    ctx.arc(0, 2, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Seçili kedi taban halkası
  if (isSelected) {
    const selPulse = 31.5 + Math.sin(animTime * 4.5) * 1.2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 2, selPulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff0c2';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2, 29, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 226, 175, 0.24)';
    ctx.fill();
    ctx.restore();
  }

  // Seviye minderi (Sv.2 yeşil, Sv.3 altın, Sv.4 Uzman parlak kehribar/turkuaz)
  if (level >= 2) {
    ctx.save();
    const matRadius = level === 4 ? 28.5 : level === 3 ? 26.5 : 24;
    let fill = 'rgba(92, 138, 88, 0.24)';
    let stroke = 'rgba(72, 120, 73, 0.64)';
    if (level === 3) {
      fill = 'rgba(217, 152, 46, 0.28)';
      stroke = 'rgba(214, 148, 36, 0.82)';
    } else if (level === 4) {
      fill = cat.specBranch === 'B' ? 'rgba(56, 163, 207, 0.32)' : 'rgba(235, 122, 42, 0.34)';
      stroke = cat.specBranch === 'B' ? '#63d2ff' : '#ffcf5c';
    }
    ctx.beginPath();
    ctx.arc(0, 2, matRadius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = level === 4 ? 2.3 : 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Yüksekliğe duyarlı yumuşak zemin gölgesi
  const shadowShrink = Math.max(0.65, 1 + dropOffsetY / 45);
  ctx.save();
  ctx.fillStyle = 'rgba(36, 22, 11, 0.27)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    5,
    21.5 * placeScaleX * shadowShrink,
    17.5 * placeScaleY * shadowShrink,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  drawGardenCat(ctx, cat, dropOffsetY, placeScaleX, placeScaleY);

  // Reçine ağına yakalanmış kedide yapışkan turkuaz ağ çizgileri
  if (cat.isWebbed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 238, 212, 0.85)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(16, 12);
    ctx.moveTo(-16, 12);
    ctx.lineTo(16, -12);
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }

  // Dönmeyen net seviye yıldız rozeti
  if (!cat.isGhost && level >= 2) {
    drawLevelStarsBadge(ctx, level, cat.specBranch);
  }

  ctx.restore();
}

function drawLevelStarsBadge(ctx, level, specBranch) {
  ctx.save();
  ctx.translate(0, 27);

  const badgeW = level === 4 ? 38 : level === 3 ? 32 : 24;
  const badgeH = 11.5;

  ctx.fillStyle = level === 4 ? '#2c190b' : 'rgba(40, 24, 11, 0.88)';
  ctx.strokeStyle =
    level === 4 ? (specBranch === 'B' ? '#63d2ff' : '#ffcf5c') : 'rgba(246, 206, 122, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, 5.5);
  ctx.fill();
  ctx.stroke();

  if (level <= 3) {
    const count = level;
    const spacing = 8.2;
    const startX = -((count - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
      drawMiniStar(ctx, startX + i * spacing, 0, 3.3, '#ffd25a');
    }
  } else {
    drawMiniStar(ctx, -11.5, 0, 3.2, specBranch === 'B' ? '#6be0ff' : '#ffd25a');
    drawMiniStar(ctx, -4.2, 0, 3.2, specBranch === 'B' ? '#6be0ff' : '#ffd25a');
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = specBranch === 'B' ? '#8ce8ff' : '#ffe082';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`4${specBranch || 'A'}`, 8.5, 0.4);
  }

  ctx.restore();
}

function drawMiniStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCatPortrait(ctx, typeConfig, level = 1, cssW = 46, cssH = 46) {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (ctx.canvas.width !== targetW || ctx.canvas.height !== targetH) {
    ctx.canvas.width = targetW;
    ctx.canvas.height = targetH;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.translate(cssW * 0.55, cssH * 0.64);
  const scale = Math.min(cssW / 100, cssH / 88);
  ctx.scale(scale, scale);
  drawGardenCat(ctx, { typeId: typeConfig.id, config: typeConfig, level, angle: 0 });
  ctx.restore();
}
