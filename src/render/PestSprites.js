/**
 * 11 haşere türünün (kara, uçan, sinsi, bölünen, kalkanlı ve 2 Boss)
 * prosedürel Canvas 2D çizimleri ve durum efektleri.
 */

export function drawPest(ctx, pest) {
  const pal = pest.palette;
  const flashAlpha = pest.hitFlash > 0 ? Math.min(0.88, (pest.hitFlash / 0.11) * 0.88) : 0;
  const wobble = Math.sin(pest.walkCycle * 0.9 + pest.wobbleSeed) * 0.055;
  const joltOffset = pest.hitJolt > 0 ? -pest.hitJolt * 2.5 : 0;
  const flyLift = pest.flying ? -11 + Math.sin(pest.wingPhase * 0.35) * 2.2 : 0;

  ctx.save();
  ctx.translate(pest.x, pest.y);

  if (pest.isStealthed) {
    ctx.globalAlpha = 0.36;
  }

  // Zemin gölgesi (uçan arılarda daha aşağıda ve yumuşak)
  ctx.save();
  ctx.fillStyle = pest.flying ? 'rgba(26, 18, 8, 0.18)' : 'rgba(30, 20, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    pest.flying ? 11 : 4,
    pest.radius * (pest.flying ? 0.88 : 1.05),
    pest.radius * (pest.flying ? 0.62 : 0.78),
    pest.angle,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Gövde katmanı
  ctx.save();
  ctx.translate(0, flyLift);
  ctx.rotate(pest.angle + wobble);
  ctx.translate(joltOffset, 0);

  // Kükreme hızlandırması alanlarda turuncu halka
  if (pest.rallyBoostTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 148, 42, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, pest.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Eklemli bacaklar (top olmuş tespih böceğinde ve kurtçukta gizli)
  if (!pest.isCurled && pest.typeId !== 'larva') {
    const legPairs = pest.typeId === 'spider' ? 4 : 3;
    drawArticulatedLegs(ctx, pest, pal, legPairs);
  }

  if (!pest.isCurled && pest.typeId !== 'larva') {
    drawHeadAppendages(ctx, pest, pal);
  }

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
    case 'wasp':
      drawWaspBody(ctx, pest, pal, flashAlpha, 1);
      break;
    case 'beetle':
      drawBeetleBody(ctx, pest, pal, flashAlpha);
      break;
    case 'pillbug':
      drawPillbugBody(ctx, pest, pal, flashAlpha);
      break;
    case 'spider':
      drawSpiderBody(ctx, pal, flashAlpha);
      break;
    case 'broodmother':
      drawBroodmotherBody(ctx, pal, flashAlpha);
      break;
    case 'hornetBoss':
      drawWaspBody(ctx, pest, pal, flashAlpha, 1.55);
      break;
    case 'stagBoss':
      drawStagBossBody(ctx, pest, pal, flashAlpha);
      break;
    case 'larva':
      drawLarvaBody(ctx, pest, pal, flashAlpha);
      break;
    default:
      drawAntBody(ctx, pal, flashAlpha);
      break;
  }

  if (pest.isSlowed) {
    drawYarnTangleOverlay(ctx, pest.radius);
  }

  if (pest.isCurled) {
    ctx.strokeStyle = 'rgba(155, 214, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, pest.radius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Durum simgeleri (kanama, zayıflatma izi, kedi nanesi bereketi)
  drawStatusPips(ctx, pest, flyLift);

  if (!pest.isStealthed && (pest.hp < pest.maxHp || pest.isBoss)) {
    drawPestHealthBar(ctx, pest, flyLift);
  }

  ctx.restore();
}

function drawArticulatedLegs(ctx, pest, pal, pairCount = 3) {
  const r = pest.radius;
  const walk = pest.walkCycle;
  ctx.strokeStyle = pal.legs;
  ctx.lineWidth = pest.isBoss ? 2.5 : pest.typeId === 'beetle' ? 2.0 : 1.45;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const anchors = pairCount === 4 ? [-0.45, -0.15, 0.15, 0.42] : [-0.36, 0.02, 0.36];
  anchors.forEach((ax, idx) => {
    for (const side of [-1, 1]) {
      const phaseOffset = (idx % 2 === 0 ? 1 : -1) * side;
      const stride = Math.sin(walk + (phaseOffset > 0 ? 0 : Math.PI)) * (r * 0.28);
      const reachMult = pairCount === 4 ? 1.32 : 1.16;

      const baseX = ax * r;
      const baseY = side * r * 0.4;
      const kneeX = baseX + stride * 0.45 - idx * 1.1;
      const kneeY = side * (r * 0.88);
      const footX = baseX + stride - (idx - (pairCount - 1) / 2) * (r * 0.26);
      const footY = side * (r * reachMult);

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

  if (pest.typeId === 'spider') return;

  const antLen = pest.typeId === 'roach' ? r * 1.25 : r * 0.72;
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

  ctx.beginPath();
  ctx.ellipse(8.2, 0, 4.8, 5.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.stroke();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 7.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawLocustBody(ctx, pal, flashAlpha) {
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

  ctx.beginPath();
  ctx.ellipse(9.5, 0, 4.4, 4.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.stroke();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawWaspBody(ctx, pest, pal, flashAlpha, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);

  // Çizgili arı karnı + iğnesi
  ctx.fillStyle = '#1f1808';
  ctx.beginPath();
  ctx.moveTo(-14.5, 0);
  ctx.lineTo(-10, -2.2);
  ctx.lineTo(-10, 2.2);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-5.5, 0, 7.8, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = pal.bodyDark;
  for (const sx of [-10.5, -5.5, -0.5]) {
    ctx.fillRect(sx, -6, 2.6, 12);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(-5.5, 0, 7.8, 5.2, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Göğüs ve baş
  ctx.fillStyle = pal.bodyDark;
  ctx.beginPath();
  ctx.ellipse(3.5, 0, 4.2, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.highlight;
  ctx.beginPath();
  ctx.ellipse(8.8, 0, 3.6, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Çırpılan yarı saydam kanatlar
  const flap = Math.sin(pest.wingPhase || 0) * 0.36;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(2.5, side * 2);
    ctx.rotate(side * (-0.75 + flap));
    ctx.fillStyle = 'rgba(232, 248, 255, 0.72)';
    ctx.strokeStyle = 'rgba(70, 95, 115, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-5, side * 5, 8.5, 3.6, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(-1, 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }

  ctx.restore();
}

function drawBeetleBody(ctx, pest, pal, flashAlpha) {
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

  ctx.beginPath();
  ctx.ellipse(8.2, 0, 5.8, 8.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, -2.4);
  ctx.lineTo(18.5, 0);
  ctx.lineTo(12, 2.4);
  ctx.closePath();
  ctx.fillStyle = pal.highlight;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = pest.armor < pest.baseArmor ? '#e08938' : 'rgba(220, 218, 235, 0.35)';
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

function drawPillbugBody(ctx, pest, pal, flashAlpha) {
  if (pest.isCurled) {
    // Top olmuş kalkanlı form
    ctx.save();
    ctx.rotate(pest.walkCycle * 0.5);
    const g = ctx.createRadialGradient(-2, -2, 2, 0, 0, 13);
    g.addColorStop(0, pal.highlight);
    g.addColorStop(0.6, pal.body);
    g.addColorStop(1, pal.bodyDark);

    ctx.beginPath();
    ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.bodyDark;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 238, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(11, 0);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Boğumlu tespih kabuğu
  ctx.beginPath();
  ctx.ellipse(0, 0, 13.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  ctx.strokeStyle = pal.highlight;
  ctx.lineWidth = 1.2;
  for (const sx of [-7, -2.5, 2, 6.5]) {
    ctx.beginPath();
    ctx.moveTo(sx, -8.2);
    ctx.quadraticCurveTo(sx + 1.5, 0, sx, 8.2);
    ctx.stroke();
  }

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawSpiderBody(ctx, pal, flashAlpha) {
  // Arka karın + mor kum saati deseni
  const g = ctx.createRadialGradient(-5, -2, 1.5, -6, 0, 9);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.6, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-6, 0, 8.2, 6.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Kum saati işareti
  ctx.fillStyle = '#e0485a';
  ctx.beginPath();
  ctx.moveTo(-8.5, -2.2);
  ctx.lineTo(-3.5, 2.2);
  ctx.lineTo(-3.5, -2.2);
  ctx.lineTo(-8.5, 2.2);
  ctx.closePath();
  ctx.fill();

  // Ön baş-göğüs ve kırmızı gözler
  ctx.beginPath();
  ctx.ellipse(4.8, 0, 5.2, 4.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.bodyDark;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff5468';
  for (const ey of [-2.4, -0.9, 0.9, 2.4]) {
    ctx.beginPath();
    ctx.arc(8.2, ey, 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(-1, 0, 12, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawBroodmotherBody(ctx, pal, flashAlpha) {
  // Şişkin kuluçka kesesi
  const g = ctx.createRadialGradient(-3, -3, 2, -4, 0, 15);
  g.addColorStop(0, pal.highlight);
  g.addColorStop(0.55, pal.body);
  g.addColorStop(1, pal.bodyDark);

  ctx.beginPath();
  ctx.ellipse(-3.5, 0, 14.5, 11.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = pal.bodyDark;
  ctx.stroke();

  // Sırtındaki parlayan yumurta kesecikleri
  ctx.fillStyle = '#d9fa96';
  for (const [ex, ey] of [
    [-8, -3.5],
    [-7.5, 3.8],
    [-1.5, 0],
  ]) {
    ctx.beginPath();
    ctx.arc(ex, ey, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(9.5, 0, 4.8, 5.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.bodyDark;
  ctx.fill();
  ctx.stroke();

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(-1, 0, 16, 11.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawLarvaBody(ctx, pest, pal, flashAlpha) {
  const wiggle = Math.sin(pest.walkCycle * 1.4) * 1.6;
  const rings = [
    { x: -5.5, y: -wiggle * 0.5, r: 3.4 },
    { x: -1.5, y: wiggle * 0.6, r: 4.1 },
    { x: 3.0, y: -wiggle * 0.4, r: 4.2 },
    { x: 6.8, y: 0, r: 3.3 },
  ];

  for (const seg of rings) {
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, seg.r, 0, Math.PI * 2);
    ctx.fillStyle = seg.x > 5 ? pal.bodyDark : pal.highlight;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = pal.bodyDark;
    ctx.stroke();
  }

  if (flashAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(1, 0, 9, 4.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 238, ${flashAlpha})`;
    ctx.fill();
  }
}

function drawStagBossBody(ctx, pest, pal, flashAlpha) {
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

  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-21, 0);
  ctx.lineTo(7, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-4, 0, 13.5, -Math.PI * 0.68, Math.PI * 0.68);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(10.5, 0, 7.8, 12.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b0708';
  ctx.stroke();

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
  const barW = pest.isBoss ? 54 : 28;
  const barH = pest.isBoss ? 6 : 4.2;
  const x = -barW / 2;
  const y = flyLift - pest.radius - (pest.isBoss ? 14 : 10);
  const ratio = Math.max(0, Math.min(1, pest.hp / pest.maxHp));

  ctx.fillStyle = 'rgba(34, 22, 14, 0.84)';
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
    walkCycle: 0.8,
    wingPhase: 0.6,
    wobbleSeed: 0,
    hitFlash: 0,
    hitJolt: 0,
    isSlowed: false,
  };

  const fitScale = pestConfig.isBoss ? 0.62 : 0.88;
  ctx.translate(cssW / 2, cssH / 2 + 1);
  ctx.scale(fitScale, fitScale);
  drawPest(ctx, mockPest);
  ctx.restore();
}
