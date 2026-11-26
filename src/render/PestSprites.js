/**
 * Prosedürel eklembacaklı haşere çizimleri:
 * Eklemli yürüyüş döngüsü, anten salınımı, zırh plakaları, yün dolanması ve hasar parlaması (hit flash).
 */

export function drawPest(ctx, pest) {
  const pal = pest.palette;
  const flashAlpha = pest.hitFlash > 0 ? Math.min(0.88, (pest.hitFlash / 0.115) * 0.88) : 0;
  const wobble = Math.sin(pest.walkCycle * 0.9 + pest.wobbleSeed) * 0.055;
  const joltOffset = pest.hitJolt > 0 ? -pest.hitJolt * 2.5 : 0;

  ctx.save();
  ctx.translate(pest.x, pest.y);

  // Zemin gölgesi
  ctx.save();
  ctx.fillStyle = 'rgba(30, 20, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 4, pest.radius * 1.05, pest.radius * 0.78, pest.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gövde yönelimi
  ctx.save();
  ctx.rotate(pest.angle + wobble);
  ctx.translate(joltOffset, 0);

  // 1. Eklemli bacaklar (üçlü tripod yürüyüş fazı)
  drawArticulatedLegs(ctx, pest, pal);

  // 2. Antenler ve Kıskaçlar
  drawHeadAppendages(ctx, pest, pal);

  // 3. Türe Özgü Gövde ve Kabuk Katmanları
  switch (pest.typeId) {
    case 'ant':
      drawAntBody(ctx, pal, flashAlpha);
      break;
    case 'roach':
      drawRoachBody(ctx, pal, flashAlpha);
      break;
    case 'locust':
      drawLocustBody(ctx, pal, flashAlpha);
      break;
    case 'beetle':
      drawBeetleBody(ctx, pest, pal, flashAlpha);
      break;
    case 'stagBoss':
      drawStagBossBody(ctx, pest, pal, flashAlpha);
      break;
    default:
      drawAntBody(ctx, pal, flashAlpha);
      break;
  }

  // 4. Siyam kedisinin yavaşlatıcı yün ipi sargısı
  if (pest.isSlowed) {
    drawYarnTangleOverlay(ctx, pest.radius);
  }

  ctx.restore();

  // 5. Can ve Zırh Çubuğu (hasar almış haşereler ve Boss için her zaman)
  if (pest.hp < pest.maxHp || pest.isBoss) {
    drawPestHealthBar(ctx, pest);
  }

  ctx.restore();
}

function drawArticulatedLegs(ctx, pest, pal) {
  const r = pest.radius;
  const walk = pest.walkCycle;
  ctx.strokeStyle = pal.legs;
  ctx.lineWidth = pest.isBoss ? 2.6 : pest.typeId === 'beetle' ? 2.0 : 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const anchors = [-0.36, 0.02, 0.36];
  anchors.forEach((ax, idx) => {
    for (const side of [-1, 1]) {
      const phaseOffset = (idx % 2 === 0 ? 1 : -1) * side;
      const stride = Math.sin(walk + (phaseOffset > 0 ? 0 : Math.PI)) * (r * 0.28);

      const baseX = ax * r;
      const baseY = side * r * 0.42;
      const kneeX = baseX + stride * 0.45 - idx * 1.2;
      const kneeY = side * (r * 0.88);
      const footX = baseX + stride - (idx - 1) * (r * 0.28);
      const footY = side * (r * 1.18);

      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
    }
  });
}

function drawHeadAppendages(ctx, pest, pal) {
  const r = pest.radius;
  const sway = Math.sin(pest.walkCycle * 0.7) * 2.2;

  // Dev geyik böceği kıskaçları
  if (pest.typeId === 'stagBoss') {
    const pinch = Math.abs(Math.sin(pest.walkCycle * 0.45)) * 0.22;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(r * 0.78, side * 5);
      ctx.rotate(side * (0.28 - pinch));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9, side * 5, 16, side * 1.2);
      ctx.quadraticCurveTo(10, -side * 1.5, 5, 0);
      ctx.closePath();
      ctx.fillStyle = pal.trim;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#240b0c';
      ctx.stroke();
      ctx.restore();
    }
  }

  // Antenler
  const antLen = pest.typeId === 'roach' ? r * 1.25 : r * 0.75;
  ctx.strokeStyle = pal.legs;
  ctx.lineWidth = pest.isBoss ? 1.7 : 1.2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(r * 0.75, side * 2.5);
    ctx.quadraticCurveTo(
      r * 0.95 + antLen * 0.45,
      side * (5 + sway * 0.4),
      r * 0.85 + antLen,
      side * (8.5 + sway)
    );
    ctx.stroke();
  }
}

function drawAntBody(ctx, pal, flashAlpha) {
  // Karın (gaster), göğüs ve baş segmentleri
  const segments = [
    { x: -7.5, rx: 6.2, ry: 4.9 },
    { x: 0.5, rx: 3.8, ry: 3.1 },
    { x: 6.8, rx: 3.9, ry: 3.5 },
  ];

  for (const seg of segments) {
    const g = ctx.createRadialGradient(seg.x + 1, -1.2, 0.8, seg.x, 0, seg.rx);
    g.addColorStop(0, pal.highlight);
    g.addColorStop(0.55, pal.body);
    g.addColorStop(1, pal.bodyDark);

    ctx.beginPath();
    ctx.ellipse(seg.x, 0, seg.rx, seg.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = pal.bodyDark;
    ctx.stroke();

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
      ctx.fill();
    }
  }
}

function drawRoachBody(ctx, pal, flashAlpha) {
  // Aerodinamik oval kanat kılıfı
  const g = ctx.createRadialGradient(1, -2.5, 2, -1, 0, 14);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-1.5, 0, 12.5, 7.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Ön göğüs kalkanı (pronotum)
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 4.8, 5.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.stroke();

  // Kanat ayrım çizgisi ve parlaklık
  ctx.strokeStyle = 'rgba(255, 230, 198, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(4, 0);
  ctx.stroke();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 7.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawLocustBody(ctx, pal, flashAlpha) {
  // Katlanmış güçlü arka bacak uylukları
  ctx.fillStyle = pal.bodyDark;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-3, side * 6.5, 8.5, 2.4, side * -0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  const g = ctx.createLinearGradient(-13, -5, 11, 5);
  g.addColorStop(0, pal.bodyDark);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.highlight);

  ctx.beginPath();
  ctx.ellipse(-1, 0, 13, 5.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#263610';
  ctx.stroke();

  // Baş ve gözler
  ctx.beginPath();
  ctx.ellipse(9.5, 0, 4.4, 4.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e8c547';
  ctx.beginPath();
  ctx.arc(11.2, -2.6, 1.3, 0, Math.PI * 2);
  ctx.arc(11.2, 2.6, 1.3, 0, Math.PI * 2);
  ctx.fill();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawBeetleBody(ctx, pest, pal, flashAlpha) {
  // Kubbeli ağır zırhlı kabuk
  const g = ctx.createRadialGradient(-2, -4, 2, -2, 0, 17);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.48, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-2.5, 0, 13.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#141318';
  ctx.stroke();

  // Zırh yaka plakası
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 5.8, 8.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.stroke();

  // Ön gergedan boynuzu
  ctx.beginPath();
  ctx.moveTo(12, -2.4);
  ctx.lineTo(18.5, 0);
  ctx.lineTo(12, 2.4);
  ctx.closePath();
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Zırh dikiş çizgisi (zırh kırıldıysa çatlak gösterir)
  ctx.strokeStyle = pest.armor < pest.baseArmor ? '#d98a46' : 'rgba(220, 218, 235, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(3, 0);
  ctx.stroke();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawStagBossBody(ctx, pest, pal, flashAlpha) {
  // Görkemli katmanlı zırhlı gövde
  const g = ctx.createRadialGradient(-2, -5, 3, -3, 0, 23);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.55, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-4, 0, 19, 15.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1b0708';
  ctx.stroke();

  // Altın zırh şeritleri
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-21, 0);
  ctx.lineTo(7, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-4, 0, 13.5, -Math.PI * 0.68, Math.PI * 0.68);
  ctx.stroke();

  // Ağır omuz kalkanı
  ctx.beginPath();
  ctx.ellipse(10.5, 0, 7.8, 12.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b0708';
  ctx.stroke();

  // Parlayan kehribar gözler
  ctx.fillStyle = '#f7b733';
  ctx.beginPath();
  ctx.arc(15, -5.8, 2.1, 0, Math.PI * 2);
  ctx.arc(15, 5.8, 2.1, 0, Math.PI * 2);
  ctx.fill();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawYarnTangleOverlay(ctx, radius) {
  ctx.save();
  ctx.strokeStyle = '#3ca39f';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.55, -radius * 0.55);
  ctx.quadraticCurveTo(2, 0, radius * 0.45, radius * 0.6);
  ctx.moveTo(-radius * 0.45, radius * 0.6);
  ctx.quadraticCurveTo(-1, -1, radius * 0.5, -radius * 0.55);
  ctx.stroke();
  ctx.restore();
}

function drawPestHealthBar(ctx, pest) {
  const barW = pest.isBoss ? 52 : 28;
  const barH = pest.isBoss ? 6 : 4.2;
  const x = -barW / 2;
  const y = -pest.radius - (pest.isBoss ? 14 : 10);
  const ratio = Math.max(0, Math.min(1, pest.hp / pest.maxHp));

  ctx.fillStyle = 'rgba(34, 22, 14, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x - 1, y - 1, barW + 2, barH + 2, 3);
  ctx.fill();

  const fillColor = ratio > 0.55 ? '#5da64e' : ratio > 0.28 ? '#df9a2c' : '#cc4939';
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.roundRect(x, y, barW * ratio, barH, 2);
  ctx.fill();

  // Zırh rozeti
  if (pest.armor > 0) {
    ctx.fillStyle = '#aeb0bd';
    ctx.strokeStyle = '#25242b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x - 4, y + barH / 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * Yan panel dalga önizleme listesi için haşere minyatürü çizer.
 */
export function drawPestPortrait(ctx, pestConfig, cssW = 38, cssH = 38) {
  const dpr = window.devicePixelRatio || 1;
  ctx.canvas.width = Math.round(cssW * dpr);
  ctx.canvas.height = Math.round(cssH * dpr);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  ctx.fillStyle = '#f5ecd9';
  ctx.fillRect(0, 0, cssW, cssH);

  const mockPest = {
    typeId: pestConfig.id,
    isBoss: pestConfig.isBoss,
    palette: pestConfig.palette,
    radius: pestConfig.radius,
    armor: pestConfig.armor,
    baseArmor: pestConfig.armor,
    hp: pestConfig.maxHp,
    maxHp: pestConfig.maxHp,
    x: 0,
    y: 0,
    angle: -Math.PI / 5,
    walkCycle: 0.8,
    wobbleSeed: 0,
    hitFlash: 0,
    hitJolt: 0,
    isSlowed: false,
  };

  const fitScale = pestConfig.isBoss ? 0.62 : 0.92;
  ctx.translate(cssW / 2, cssH / 2 + 1);
  ctx.scale(fitScale, fitScale);

  // Can çubuğu olmadan yalnızca haşereyi çiz
  mockPest.isBoss = false;
  drawPest(ctx, mockPest);
  ctx.restore();
}
