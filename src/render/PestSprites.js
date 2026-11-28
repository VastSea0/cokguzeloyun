import { drawGardenPest } from './GardenPests.js';

export function drawPest(ctx, pest) {
  const stride = Math.floor(pest.walkCycle * 1.5) / 1.5;
  const wobble = Math.sin(stride * 0.9 + pest.wobbleSeed) * (pest.isBoss ? 0.08 : 0.07);
  const joltOffset = pest.hitJolt > 0 ? -pest.hitJolt * 2.6 : 0;
  const lift = pestDrawLift(pest);

  ctx.save();
  ctx.translate(pest.x, pest.y);

  if (pest.isStealthed) {
    ctx.globalAlpha = 0.34;
  }

  // Zemin gölgesi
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

  // Hareket yönüne bakan gövde
  ctx.save();
  ctx.translate(0, lift);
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

  ctx.save();
  if (pest.hitFlash > 0.065) ctx.scale(0.88, 1.1);
  drawGardenPest(ctx, pest);
  ctx.restore();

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

  drawStatusPips(ctx, pest, lift);

  if (!pest.isStealthed && (pest.hp < pest.maxHp || pest.isBoss)) {
    drawPestHealthBar(ctx, pest, lift);
  }

  ctx.restore();
}

export function pestDrawLift(pest) {
  if (pest.flying) return -12 + Math.sin(pest.wingPhase * 0.35) * 2.4;
  if (pest.leapTimer > 0) return -9 * Math.sin(Math.PI * pest.leapTimer / 0.3);
  return 0;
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

  const fitScale = cssW / (pestConfig.isBoss ? 88 : pestConfig.radius >= 18 ? 70 : 58);
  ctx.translate(cssW / 2, cssH / 2 + 1);
  ctx.scale(fitScale, fitScale);
  drawPest(ctx, mockPest);
  ctx.restore();
}
