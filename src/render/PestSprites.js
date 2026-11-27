/**
 * Yüksek detaylı prosedürel eklembacaklı çizimleri (12 ana tür + yavru kurtçuk):
 * 3 boğumlu anatomik bacaklar (femur, tibia, tarsus + eklem parlaması), hareketli tırtıklı çeneler,
 * damarlı yarı saydam kanatlar, kitin segment plakaları ve durum göstergeleri içerir.
 */

export function drawPest(ctx, pest) {
  const pal = pest.palette;
  const flashAlpha = pest.hitFlash > 0 ? Math.min(0.88, (pest.hitFlash / 0.11) * 0.88) : 0;
  const wobble = Math.sin(pest.walkCycle * 0.9 + pest.wobbleSeed) * 0.05;
  const joltOffset = pest.hitJolt > 0 ? -pest.hitJolt * 2.6 : 0;
  const flyLift = pest.flying ? -12 + Math.sin(pest.wingPhase * 0.35) * 2.4 : 0;

  ctx.save();
  ctx.translate(pest.x, pest.y);

  if (pest.isStealthed) {
    ctx.globalAlpha = 0.34;
  }

  // Çok katmanlı yumuşak zemin gölgesi
  ctx.save();
  ctx.fillStyle = pest.flying ? 'rgba(22, 15, 6, 0.18)' : 'rgba(24, 16, 7, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    pest.flying ? 12 : 4.5,
    pest.radius * (pest.flying ? 0.86 : 1.08),
    pest.radius * (pest.flying ? 0.6 : 0.8),
    pest.angle,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Yönlendirilmiş anatomik gövde
  ctx.save();
  ctx.translate(0, flyLift);
  ctx.rotate(pest.angle + wobble);
  ctx.translate(joltOffset, 0);

  // Kükreme veya şifa halkası
  if (pest.rallyBoostTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 148, 42, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, pest.radius + 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 1. Üç eklemli (Femur + Tibia + Tarsus) anatomik bacaklar
  if (!pest.isCurled && pest.typeId !== 'larva') {
    const legPairs = pest.typeId === 'spider' ? 4 : 3;
    drawDetailedJointedLegs(ctx, pest, pal, legPairs);
  }

  // 2. Boğumlu antenler ve hareketli kıskaçlar
  if (!pest.isCurled && pest.typeId !== 'larva') {
    drawDetailedAppendages(ctx, pest, pal);
  }

  // 3. Türe özel çok katmanlı kitin gövde çizimi
  switch (pest.typeId) {
    case 'ant':
      drawFireAnt(ctx, pest, pal, flashAlpha);
      break;
    case 'roach':
      drawDetailedRoach(ctx, pest, pal, flashAlpha);
      break;
    case 'locust':
      drawDetailedLocust(ctx, pest, pal, flashAlpha);
      break;
    case 'wasp':
      drawDetailedWasp(ctx, pest, pal, flashAlpha, 1.0, false);
      break;
    case 'beetle':
      drawRhinoBeetle(ctx, pest, pal, flashAlpha);
      break;
    case 'pillbug':
      drawArmoredPillbug(ctx, pest, pal, flashAlpha);
      break;
    case 'healer':
      drawEmeraldHealer(ctx, pest, pal, flashAlpha);
      break;
    case 'spitter':
      drawResinSpitter(ctx, pest, pal, flashAlpha);
      break;
    case 'spider':
      drawBlackWidowSpider(ctx, pest, pal, flashAlpha);
      break;
    case 'broodmother':
      drawQueenBroodmother(ctx, pest, pal, flashAlpha);
      break;
    case 'hornetBoss':
      drawDetailedWasp(ctx, pest, pal, flashAlpha, 1.56, true);
      break;
    case 'stagBoss':
      drawEmperorStagBoss(ctx, pest, pal, flashAlpha);
      break;
    case 'larva':
      drawSegmentedLarva(ctx, pest, pal, flashAlpha);
      break;
    default:
      drawFireAnt(ctx, pest, pal, flashAlpha);
      break;
  }

  if (pest.isSlowed) {
    drawYarnTangleOverlay(ctx, pest.radius);
  }

  if (pest.isCurled) {
    ctx.strokeStyle = 'rgba(140, 224, 255, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, pest.radius * 0.94, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  drawStatusPips(ctx, pest, flyLift);

  if (!pest.isStealthed && (pest.hp < pest.maxHp || pest.isBoss)) {
    drawPestHealthBar(ctx, pest, flyLift);
  }

  ctx.restore();
}

function drawDetailedJointedLegs(ctx, pest, pal, pairCount = 3) {
  const r = pest.radius;
  const walk = pest.walkCycle;
  const isHeavy = pest.isBoss || pest.typeId === 'beetle';
  const isSpider = pest.typeId === 'spider';

  const anchors = pairCount === 4 ? [-0.42, -0.14, 0.14, 0.4] : [-0.36, 0.02, 0.36];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  anchors.forEach((ax, idx) => {
    for (const side of [-1, 1]) {
      const phaseOffset = (idx % 2 === 0 ? 1 : -1) * side;
      const stride = Math.sin(walk + (phaseOffset > 0 ? 0 : Math.PI)) * (r * 0.3);
      const span = isSpider ? 1.44 : 1.22;

      const hipX = ax * r;
      const hipY = side * r * 0.38;

      const kneeX = hipX + stride * 0.48 - (idx - 1) * 1.3;
      const kneeY = side * (r * (isSpider ? 1.02 : 0.86));

      const ankleX = hipX + stride * 0.95 - (idx - (pairCount - 1) / 2) * (r * 0.3);
      const ankleY = side * (r * span);

      const clawX = ankleX - 2.2;
      const clawY = ankleY + side * 2.4;

      // 1. Kalın kaslı Femur (uyluk)
      ctx.strokeStyle = pal.legs;
      ctx.lineWidth = isHeavy ? 3.2 : isSpider ? 2.3 : 2.1;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      // 2. İnce dikensi Tibia (incik)
      ctx.lineWidth = isHeavy ? 2.1 : 1.4;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(ankleX, ankleY);
      ctx.stroke();

      // 3. Tarsus pençe ucu
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(ankleX, ankleY);
      ctx.lineTo(clawX, clawY);
      ctx.stroke();

      // Diz eklemi kitin parlaması
      ctx.fillStyle = pal.highlight;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, isHeavy ? 1.3 : 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawDetailedAppendages(ctx, pest, pal) {
  const r = pest.radius;
  const sway = Math.sin(pest.walkCycle * 0.72) * 2.4;
  const bite = Math.abs(Math.sin(pest.walkCycle * 0.55)) * 0.24;

  // Küçük ve orta türlerde hareketli çene kıskaçları
  if (
    pest.typeId === 'ant' ||
    pest.typeId === 'beetle' ||
    pest.typeId === 'spitter' ||
    pest.typeId === 'hornetBoss'
  ) {
    const jawX = r * 0.82;
    const jawColor = pest.typeId === 'spitter' ? '#52e0c4' : pal.legs;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(jawX, side * 2.4);
      ctx.rotate(side * (0.28 - bite));
      ctx.fillStyle = jawColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3.5, side * 2.2, 6.2, side * 0.3);
      ctx.quadraticCurveTo(3.2, -side * 0.6, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  // Dev İmparator Geyik Böceği tırtıklı boynuz-çeneleri
  if (pest.typeId === 'stagBoss') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(r * 0.76, side * 5.6);
      ctx.rotate(side * (0.3 - bite * 0.9));
      ctx.fillStyle = pal.trim;
      ctx.strokeStyle = '#210809';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9, side * 6.5, 18.5, side * 1.4);
      // İç tırtık dişleri
      ctx.lineTo(14.5, side * 0.1);
      ctx.lineTo(12.5, side * 1.8);
      ctx.lineTo(9.5, side * 0.2);
      ctx.lineTo(7.2, side * 1.7);
      ctx.lineTo(4.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Örümcek zehir dişleri (keliser)
  if (pest.typeId === 'spider') {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.62, side * 2.2);
      ctx.quadraticCurveTo(r * 0.88, side * 3.4, r * 0.82, side * 1.0);
      ctx.stroke();
    }
    return;
  }

  // İki boğumlu (scape + flagellum) dirsekli antenler
  const antLen = pest.typeId === 'roach' ? r * 1.35 : r * 0.78;
  ctx.strokeStyle = pal.legs;
  ctx.lineWidth = pest.isBoss ? 1.7 : 1.25;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const rootX = r * 0.72;
    const rootY = side * 2.6;
    const elbowX = rootX + antLen * 0.36;
    const elbowY = side * (5.2 + sway * 0.35);
    const tipX = rootX + antLen;
    const tipY = side * (8.6 + sway);

    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.lineTo(elbowX, elbowY);
    ctx.quadraticCurveTo(elbowX + antLen * 0.3, tipY, tipX, tipY - side * 1.2);
    ctx.stroke();
  }
}

function drawFireAnt(ctx, pest, pal, flashAlpha) {
  // Arka iğne
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.moveTo(-15.5, 0);
  ctx.lineTo(-12.5, -1.6);
  ctx.lineTo(-12.5, 1.6);
  ctx.closePath();
  ctx.fill();

  // Boğumlu parlak karın (gaster) + koyu kitin halkaları
  ctx.save();
  const gGaster = ctx.createRadialGradient(-7, -2, 1, -8, 0, 7.2);
  gGaster.addColorStop(0, pal.highlight);
  gGaster.addColorStop(0.55, pal.body);
  gGaster.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-8.2, 0, 6.4, 5.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = gGaster;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(42, 8, 4, 0.52)';
  ctx.lineWidth = 1.2;
  for (const gx of [-11, -8.2, -5.4]) {
    ctx.beginPath();
    ctx.arc(gx + 4, 0, 5.2, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();
  }
  // Karın üstü cam parlaklığı
  ctx.fillStyle = 'rgba(255, 224, 206, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-7.5, -2.1, 3.6, 1.1, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-8.2, 0, 6.4, 5.0, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // İnce bel düğümü (petiole) + göğüs (alitrunk)
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.arc(-1.8, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();

  const gThorax = ctx.createRadialGradient(2.2, -1.2, 0.6, 2, 0, 4.4);
  gThorax.addColorStop(0, pal.highlight);
  gThorax.addColorStop(1, pal.bodyDark);
  ctx.beginPath();
  ctx.ellipse(2.2, 0, 4.3, 3.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = gThorax;
  ctx.fill();
  ctx.stroke();

  // Üçgenimsi karınca başı + petek gözler
  ctx.beginPath();
  ctx.ellipse(7.6, 0, 4.0, 3.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1c0603';
  ctx.beginPath();
  ctx.ellipse(8.6, -2.3, 1.3, 0.9, 0.3, 0, Math.PI * 2);
  ctx.ellipse(8.6, 2.3, 1.3, 0.9, -0.3, 0, Math.PI * 2);
  ctx.fill();

  applyHitFlash(ctx, flashAlpha, -1, 0, 13, 5.2);
}

function drawDetailedRoach(ctx, pest, pal, flashAlpha) {
  // Arka duyu uzantıları (cerci)
  ctx.strokeStyle = pal.bodyDark;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-12.5, -2.2);
  ctx.lineTo(-16.5, -4.2);
  ctx.moveTo(-12.5, 2.2);
  ctx.lineTo(-16.5, 4.2);
  ctx.stroke();

  // Alt karın tırtıklı kenar segmentleri
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 13.2, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Üst üste binen damarlı kanat kılıfları (tegmina)
  const gWing = ctx.createRadialGradient(1, -2.5, 2, -2, 0, 14);
  gWing.addColorStop(0, pal.highlight);
  gWing.addColorStop(0.55, pal.body);
  gWing.addColorStop(1, pal.bodyDark);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-2, 0, 12.4, 7.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = gWing;
  ctx.fill();
  ctx.clip();

  // İnce kanat damarları (venation)
  ctx.strokeStyle = 'rgba(255, 224, 186, 0.32)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(6, 0);
  for (const vx of [-8, -4, 0, 3]) {
    ctx.moveTo(vx + 3, 0);
    ctx.quadraticCurveTo(vx, -3.5, vx - 4, -6.5);
    ctx.moveTo(vx + 3, 0);
    ctx.quadraticCurveTo(vx, 3.5, vx - 4, 6.5);
  }
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-2, 0, 12.4, 7.0, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Açık halkalı göğüs kalkanı (pronotum) + ikiz koyu leke
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 5.0, 6.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.ellipse(7.8, -1.7, 2.4, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7.8, 1.7, 2.4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  applyHitFlash(ctx, flashAlpha, -0.5, 0, 14, 7.6);
}

function drawDetailedLocust(ctx, pest, pal, flashAlpha) {
  // Çavuş desenli güçlü sıçrama uylukları (hind femurs)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-2.5, side * 6.8);
    ctx.rotate(side * -0.18);
    ctx.fillStyle = pal.highlight;
    ctx.strokeStyle = pal.bodyDark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.2, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Koyu zikzak kas çizgileri
    ctx.strokeStyle = pal.bodyDark;
    ctx.lineWidth = 1;
    for (const hx of [-5, -2, 1, 4]) {
      ctx.beginPath();
      ctx.moveTo(hx, -1.8);
      ctx.lineTo(hx + 1.5, 0);
      ctx.lineTo(hx, 1.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Boğumlu karın ve benekli ön kanatlar
  const g = ctx.createLinearGradient(-14, -5, 11, 5);
  g.addColorStop(0, pal.bodyDark);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.highlight);

  ctx.beginPath();
  ctx.ellipse(-1.5, 0, 13.4, 5.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Kanat kamuflaj benekleri
  ctx.fillStyle = 'rgba(38, 56, 14, 0.48)';
  for (const [sx, sy] of [[-9, -2], [-5, 1.8], [-1, -2.2], [2, 1.6]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyer biçimli göğüs zırhı + baş
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.roundRect(3.5, -5.2, 6.2, 10.4, 3);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(10.5, 0, 4.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(11.8, -2.5, 1.6, 1.1, 0.2, 0, Math.PI * 2);
  ctx.ellipse(11.8, 2.5, 1.6, 1.1, -0.2, 0, Math.PI * 2);
  ctx.fill();

  applyHitFlash(ctx, flashAlpha, 0, 0, 14.5, 6.8);
}

function drawDetailedWasp(ctx, pest, pal, flashAlpha, scale = 1, isQueen = false) {
  ctx.save();
  ctx.scale(scale, scale);

  // Sivri zehir iğnesi
  ctx.fillStyle = '#1a1105';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-10.5, -2.1);
  ctx.lineTo(-10.5, 2.1);
  ctx.closePath();
  ctx.fill();

  // İnce yaban arısı beli + 5 şeritli uyarı desenli karın
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-6, 0, 8.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = pal.bodyDark;
  for (const sx of [-12, -8, -4, 0]) {
    ctx.beginPath();
    ctx.moveTo(sx, -6);
    ctx.lineTo(sx + 2.4, -6);
    ctx.lineTo(sx + 1.0, 0);
    ctx.lineTo(sx + 2.4, 6);
    ctx.lineTo(sx, 6);
    ctx.lineTo(sx - 1.2, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-6, 0, 8.2, 5.5, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Göğüs + altın scutellum V-plakası
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.ellipse(3.6, 0, 4.6, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isQueen ? pal.trim : pal.highlight;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(3.2, 0, 3.1, -0.9, 0.9);
  ctx.stroke();

  // Böbrek gözlü arı başı
  ctx.fillStyle = pal.highlight;
  ctx.beginPath();
  ctx.ellipse(9.2, 0, 3.8, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  ctx.fillStyle = isQueen ? '#7a1208' : '#1f1606';
  ctx.beginPath();
  ctx.ellipse(9.8, -2.4, 1.8, 1.1, 0.3, 0, Math.PI * 2);
  ctx.ellipse(9.8, 2.4, 1.8, 1.1, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Çift kanat takımı (4 damarlı yarı saydam kanat)
  const flap = Math.sin(pest.wingPhase || 0) * 0.38;
  for (const side of [-1, 1]) {
    // Arka küçük kanat
    ctx.save();
    ctx.translate(1.8, side * 2.2);
    ctx.rotate(side * (-0.98 + flap * 0.85));
    drawVeinedWing(ctx, -4.2, side * 3.8, 6.4, 2.5, side, isQueen);
    ctx.restore();

    // Ön büyük kanat
    ctx.save();
    ctx.translate(3.2, side * 2.2);
    ctx.rotate(side * (-0.65 + flap));
    drawVeinedWing(ctx, -5.5, side * 5.2, 9.4, 3.6, side, isQueen);
    ctx.restore();
  }

  applyHitFlash(ctx, flashAlpha, -1, 0, 13, 6.2);
  ctx.restore();
}

function drawVeinedWing(ctx, cx, cy, rx, ry, side, amberTint = false) {
  ctx.fillStyle = amberTint ? 'rgba(255, 232, 184, 0.68)' : 'rgba(232, 248, 255, 0.74)';
  ctx.strokeStyle = amberTint ? 'rgba(128, 68, 18, 0.72)' : 'rgba(62, 88, 110, 0.68)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, side * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kanat hücre damarları
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(cx + rx * 0.7, cy - side * 1.2);
  ctx.lineTo(cx - rx * 0.65, cy + side * 0.8);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - rx * 0.3, cy + side * ry * 0.7);
  ctx.stroke();
}

function drawRhinoBeetle(ctx, pest, pal, flashAlpha) {
  // Perçinli oluklu ağır elitra zırhı
  const g = ctx.createRadialGradient(-2, -4.5, 2, -2.5, 0, 17.5);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.48, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-3, 0, 13.8, 11.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();

  // Boyuna kitin olukları (striae)
  ctx.strokeStyle = 'rgba(20, 18, 28, 0.55)';
  ctx.lineWidth = 1;
  for (const gy of [-7, -3.5, 3.5, 7]) {
    ctx.beginPath();
    ctx.moveTo(-16, gy * 0.85);
    ctx.quadraticCurveTo(-5, gy, 5, gy * 0.8);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-3, 0, 13.8, 11.8, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#121117';
  ctx.stroke();

  // Orta zırh dikişi (zırh kırıldıysa kor turuncu çatlaklar!)
  const cracked = pest.armor < pest.baseArmor;
  ctx.strokeStyle = cracked ? '#ff9436' : 'rgba(225, 222, 245, 0.42)';
  ctx.lineWidth = cracked ? 1.6 : 1.2;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(4, 0);
  if (cracked) {
    ctx.moveTo(-7, 0);
    ctx.lineTo(-10, -4.5);
    ctx.moveTo(-4, 0);
    ctx.lineTo(-6, 5);
  }
  ctx.stroke();

  // Omuz boynuzlu pronotum kalkanı + orta gergedan boynuzu
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 6.2, 9.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = '#121117';
  ctx.stroke();

  // İkiz yan çıkıntılar + ana kavisli boynuz
  ctx.fillStyle = pal.highlight;
  ctx.beginPath();
  ctx.moveTo(12, -3.0);
  ctx.quadraticCurveTo(16, -1.8, 20.5, 0);
  ctx.quadraticCurveTo(16, 1.8, 12, 3.0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.stroke();

  applyHitFlash(ctx, flashAlpha, -1, 0, 15.5, 12);
}

function drawArmoredPillbug(ctx, pest, pal, flashAlpha) {
  if (pest.isCurled) {
    ctx.save();
    ctx.rotate(pest.walkCycle * 0.55);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.fillStyle = i % 2 === 0 ? pal.body : pal.bodyDark;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 12.6, -0.55, 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = pal.highlight;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 12.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 7 ayrı üst üste binen kavisli zırh plakası (tergites)
  const plates = [-9.5, -6.2, -2.9, 0.4, 3.7, 6.8, 9.6];
  plates.forEach((px, idx) => {
    const halfH = 9.6 - Math.abs(idx - 3) * 0.95;
    ctx.fillStyle = idx % 2 === 0 ? pal.body : pal.bodyDark;
    ctx.strokeStyle = pal.highlight;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(px, 0, 3.4, halfH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  applyHitFlash(ctx, flashAlpha, 0, 0, 13.5, 9.6);
}

function drawEmeraldHealer(ctx, pest, pal, flashAlpha) {
  // Mücevher böceği (Buprestidae) zümrüt-altın kabuğu
  const g = ctx.createRadialGradient(-1, -3, 1.5, -2, 0, 14);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-2, 0, 12.5, 8.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Altın filigran kanat işlemeleri
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(-2, 0, 8.5, -0.8, 0.8);
  ctx.moveTo(-12, 0);
  ctx.lineTo(5, 0);
  ctx.stroke();

  // Sırtındaki parlayan biyolüminesan şifa küresi (+)
  const pulse = 3.6 + Math.sin(pest.wingPhase * 0.2) * 0.7;
  ctx.fillStyle = '#a8ffcf';
  ctx.beginPath();
  ctx.arc(-3.5, 0, pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(8.2, 0, 4.4, 5.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  applyHitFlash(ctx, flashAlpha, -0.5, 0, 13.5, 8.8);
}

function drawResinSpitter(ctx, pest, pal, flashAlpha) {
  // Şişkin turkuaz reçine bezeli karın
  const gSac = ctx.createRadialGradient(-5, -2, 1.5, -5.5, 0, 10.5);
  gSac.addColorStop(0, '#a6fff0');
  gSac.addColorStop(0.45, pal.highlight);
  gSac.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-5, 0, 9.8, 8.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = gSac;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Karın üstü koyu uyarı benekleri
  ctx.fillStyle = pal.bodyDark;
  for (const [bx, by] of [[-8, -3], [-8, 3], [-3.5, -4], [-3.5, 4]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zırhlı ön göğüs ve reçine püskürtme nozulları
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.ellipse(5.5, 0, 5.8, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6cf7df';
  ctx.beginPath();
  ctx.arc(11.2, -2.2, 1.5, 0, Math.PI * 2);
  ctx.arc(11.2, 2.2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  applyHitFlash(ctx, flashAlpha, -1, 0, 13.5, 8.4);
}

function drawBlackWidowSpider(ctx, pest, pal, flashAlpha) {
  // Arka ağ memesi (spinnerets)
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.arc(-14.5, -1.4, 1.3, 0, Math.PI * 2);
  ctx.arc(-14.5, 1.4, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Kadifemsi şişkin opisthosoma + parlak kızıl kum saati
  const g = ctx.createRadialGradient(-5, -2.5, 1.5, -6.5, 0, 9.8);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-6.5, 0, 8.8, 7.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Kızıl Karadul kum saati arması
  ctx.fillStyle = '#ff384c';
  ctx.beginPath();
  ctx.moveTo(-9.5, -2.8);
  ctx.lineTo(-3.5, 2.8);
  ctx.lineTo(-3.5, -2.8);
  ctx.lineTo(-9.5, 2.8);
  ctx.closePath();
  ctx.fill();

  // Ön sefalotoraks + 8 parlayan kırmızı göz dizisi
  ctx.beginPath();
  ctx.ellipse(4.8, 0, 5.4, 4.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.bodyDark;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff5c72';
  for (const ey of [-2.7, -1.0, 1.0, 2.7]) {
    ctx.beginPath();
    ctx.arc(8.4, ey, 0.9, 0, Math.PI * 2);
    ctx.arc(6.8, ey * 0.85, 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  applyHitFlash(ctx, flashAlpha, -1.5, 0, 13, 7.6);
}

function drawQueenBroodmother(ctx, pest, pal, flashAlpha) {
  // Boğumlu yarı saydam dev kuluçka karnı
  const g = ctx.createRadialGradient(-3, -3, 2, -4, 0, 16);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.55, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-4, 0, 15.2, 11.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();

  // İçeride nabız gibi atan 4 parlayan kurtçuk embriyosu
  const pulse = 1 + Math.sin(pest.wingPhase * 0.16) * 0.12;
  ctx.fillStyle = '#e2ff99';
  const pods = [
    [-9.5, -4.2],
    [-9.2, 4.2],
    [-2.5, -4.4],
    [-2.2, 4.4],
  ];
  for (const [px, py] of pods) {
    ctx.beginPath();
    ctx.ellipse(px, py, 3.6 * pulse, 2.3 * pulse, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(26, 48, 18, 0.45)';
  ctx.lineWidth = 1.1;
  for (const rx of [-11, -6, -1, 3]) {
    ctx.beginPath();
    ctx.moveTo(rx, -12);
    ctx.quadraticCurveTo(rx + 1.8, 0, rx, 12);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-4, 0, 15.2, 11.6, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Zırhlı başlık
  ctx.beginPath();
  ctx.ellipse(9.8, 0, 5.0, 6.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.bodyDark;
  ctx.fill();
  ctx.stroke();

  applyHitFlash(ctx, flashAlpha, -1, 0, 16.5, 11.8);
}

function drawEmperorStagBoss(ctx, pest, pal, flashAlpha) {
  // Katmanlı imparatorluk zırhı + altın perçinler
  const g = ctx.createRadialGradient(-2, -5, 3, -3.5, 0, 23.5);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.52, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-4.5, 0, 19.5, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(24, 6, 8, 0.55)';
  ctx.lineWidth = 1.2;
  for (const gy of [-9, -4.5, 4.5, 9]) {
    ctx.beginPath();
    ctx.moveTo(-23, gy * 0.85);
    ctx.quadraticCurveTo(-6, gy, 8, gy * 0.8);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-4.5, 0, 19.5, 16, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = '#1a0607';
  ctx.stroke();

  // Altın orta zırh omurgası ve kemerleri
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-23, 0);
  ctx.lineTo(7, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-4.5, 0, 14, -Math.PI * 0.72, Math.PI * 0.72);
  ctx.stroke();

  // Taçlı göğüs zırhı (pronotum)
  ctx.beginPath();
  ctx.ellipse(10.8, 0, 8.2, 12.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = '#1a0607';
  ctx.stroke();

  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(10.5, 0, 9.5, -1.1, 1.1);
  ctx.stroke();

  // Kor kehribar gözler
  ctx.fillStyle = '#ffc13b';
  ctx.beginPath();
  ctx.arc(15.5, -6.2, 2.3, 0, Math.PI * 2);
  ctx.arc(15.5, 6.2, 2.3, 0, Math.PI * 2);
  ctx.fill();

  applyHitFlash(ctx, flashAlpha, -1, 0, 21.5, 16.2);
}

function drawSegmentedLarva(ctx, pest, pal, flashAlpha) {
  const wiggle = Math.sin(pest.walkCycle * 1.45) * 1.7;
  const rings = [
    { x: -6.2, y: -wiggle * 0.5, r: 3.1 },
    { x: -2.6, y: wiggle * 0.55, r: 3.9 },
    { x: 1.2, y: -wiggle * 0.45, r: 4.3 },
    { x: 4.8, y: wiggle * 0.3, r: 4.0 },
    { x: 7.8, y: 0, r: 3.1 },
  ];

  rings.forEach((seg, idx) => {
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, seg.r, 0, Math.PI * 2);
    ctx.fillStyle = idx === 4 ? pal.bodyDark : pal.highlight;
    ctx.fill();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = pal.bodyDark;
    ctx.stroke();

    // Solunum gözenekleri (spiracles)
    if (idx > 0 && idx < 4) {
      ctx.fillStyle = pal.bodyDark;
      ctx.beginPath();
      ctx.arc(seg.x, seg.y - seg.r * 0.55, 0.65, 0, Math.PI * 2);
      ctx.arc(seg.x, seg.y + seg.r * 0.55, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  applyHitFlash(ctx, flashAlpha, 1, 0, 9.5, 4.8);
}

function applyHitFlash(ctx, alpha, cx, cy, rx, ry) {
  if (alpha <= 0) return;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 250, 238, ${alpha})`;
  ctx.fill();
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

function drawStatusPips(ctx, pest, flyLift) {
  const indicators = [];
  if (pest.isBleeding) indicators.push('#d9383a');
  if (pest.exposeTimer > 0) indicators.push('#f5a623');
  if (pest.catnipTimer > 0) indicators.push('#4cd97b');

  if (indicators.length === 0) return;

  const y = flyLift + pest.radius + 5;
  const spacing = 6.5;
  const startX = -((indicators.length - 1) * spacing) / 2;

  indicators.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1f1209';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(startX + idx * spacing, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function drawPestHealthBar(ctx, pest, flyLift) {
  const barW = pest.isBoss ? 56 : 28;
  const barH = pest.isBoss ? 6 : 4.2;
  const x = -barW / 2;
  const y = flyLift - pest.radius - (pest.isBoss ? 14 : 10);
  const ratio = Math.max(0, Math.min(1, pest.hp / pest.maxHp));

  ctx.fillStyle = 'rgba(34, 22, 14, 0.86)';
  ctx.beginPath();
  ctx.roundRect(x - 1, y - 1, barW + 2, barH + 2, 3);
  ctx.fill();

  const fillColor = ratio > 0.55 ? '#5da64e' : ratio > 0.28 ? '#df9a2c' : '#cc4939';
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.roundRect(x, y, barW * ratio, barH, 2);
  ctx.fill();

  if (pest.effectiveArmor > 0) {
    ctx.fillStyle = pest.isCurled ? '#7fd0ff' : '#aeb0bd';
    ctx.strokeStyle = '#25242b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x - 4, y + barH / 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawPestPortrait(ctx, pestConfig, cssW = 38, cssH = 38) {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  ctx.canvas.width = Math.round(cssW * dpr);
  ctx.canvas.height = Math.round(cssH * dpr);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  ctx.fillStyle = '#f5ecd9';
  ctx.fillRect(0, 0, cssW, cssH);

  const mockPest = {
    typeId: pestConfig.id,
    isBoss: false,
    flying: false,
    isStealthed: false,
    isCurled: false,
    isBleeding: false,
    exposeTimer: 0,
    catnipTimer: 0,
    rallyBoostTimer: 0,
    palette: pestConfig.palette,
    radius: pestConfig.radius,
    armor: pestConfig.armor,
    baseArmor: pestConfig.armor,
    effectiveArmor: pestConfig.armor,
    hp: pestConfig.maxHp,
    maxHp: pestConfig.maxHp,
    x: 0,
    y: 0,
    angle: -Math.PI / 5,
    walkCycle: 0.9,
    wingPhase: 0.7,
    wobbleSeed: 0,
    hitFlash: 0,
    hitJolt: 0,
    isSlowed: false,
  };

  const fitScale = pestConfig.isBoss ? 0.58 : 0.85;
  ctx.translate(cssW / 2, cssH / 2 + 1);
  ctx.scale(fitScale, fitScale);
  drawPest(ctx, mockPest);
  ctx.restore();
}
