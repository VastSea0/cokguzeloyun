const antBody = new Path2D('M-8 -5 Q-19 -10 -21 -2 Q-24 6 -13 8 Q-9 8 -6 4 Q-2 8 3 4 Q11 9 17 2 Q21 -3 16 -7 Q10 -10 3 -5 Q-2 -8 -8 -5Z');
const antFace = new Path2D('M9 -6 Q15 -7 16 -3 Q15 0 11 -1Z');
const roachBody = new Path2D('M-20 0 Q-20 -12 -3 -14 Q5 -16 11 -9 Q19 -10 22 -2 Q24 6 15 8 Q8 14 -4 13 Q-20 12 -20 0Z');
const roachShell = new Path2D('M-18 -2 Q-12 -14 1 -12 Q10 -11 12 -5 Q4 10 -11 9 Q-17 5 -18 -2Z');

export function drawGardenPest(ctx, pest) {
  if (pest.typeId === 'ant' || pest.typeId === 'roach') {
    drawSmallWalker(ctx, pest);
    return;
  }

  const { typeId, palette } = pest;
  const art = PEST_ART[typeId];
  const hit = pest.hitFlash > 0.055;
  const colors = { body: hit ? '#ecc385' : palette.body, light: hit ? '#ffe6b7' : palette.highlight,
    dark: palette.bodyDark, trim: palette.trim || '#f2d28e' };
  const stride = pest.stunTimer > 0 ? 0 : Math.floor(pest.walkCycle * 1.25) % 2 ? -1 : 1;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (pest.isCurled) {
    drawRolledShell(ctx, pest, colors);
  } else if (typeId === 'larva') {
    const squish = stride > 0 ? 1.12 : 0.94;
    ctx.scale(squish, 2 - squish);
    ink(ctx, art.body, colors.body);
    ink(ctx, art.patch, colors.light, null);
    ink(ctx, art.details, null, colors.dark, 1.4);
    eye(ctx, 9, -2, 1.9);
  } else {
    if (art.wings) drawWings(ctx, pest, art.wings);
    else drawLimbs(ctx, art, stride, pest.leapTimer > 0);

    ink(ctx, art.body, colors.body, '#43312a', art.heavy ? 3.1 : 2.5);
    if (art.shadow) ink(ctx, art.shadow, colors.dark, null);
    if (art.patch) ink(ctx, art.patch, colors.light, null);
    if (art.details) ink(ctx, art.details, null, colors.dark, 1.8);

    if (typeId === 'healer') ink(ctx, 'M-11 -5 H-6 V-9 H-2 V-5 H2 V-1 H-2 V3 H-6 V-1 H-11Z', colors.trim, '#305844', 1.2);
    if (typeId === 'spider') ink(ctx, 'M-17 -7 L-10 -4 L-12 1 L-7 5 L-17 6 L-14 1Z', '#a0596b', null);
    if (typeId === 'spitter') ink(ctx, 'M18 1 Q22 -4 25 1 Q31 9 25 13 Q21 16 18 10Z', '#7cbcac', '#456456', 1.7);
    if (typeId === 'broodmother') {
      for (const [x, y] of [[-19, -3], [-13, 3], [-6, -3]]) {
        ink(ctx, `M${x - 2.8} ${y + 1} q-1 -4 2 -5 q5 -2 5 2 q0 5 -4 6Z`, '#dce6ab', colors.dark, 1.3);
      }
    }
    if (art.crown) ink(ctx, art.crown, colors.trim, '#62432e', 1.9);
    eye(ctx, ...art.eye);
  }
  ctx.restore();
}

function drawSmallWalker(ctx, pest) {
  const ant = pest.typeId === 'ant';
  const hit = pest.hitFlash > 0;
  const walking = Math.floor(pest.walkCycle * 1.25) % 2 === 0 ? 1 : -1;
  ctx.save();
  ctx.lineWidth = ant ? 2.5 : 2.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4b3328';

  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (const leg of [-1, 0, 1]) {
      const x = leg * 7;
      const stride = walking * side * (leg === 0 ? -5 : 5);
      ctx.moveTo(x, side * 3);
      ctx.lineTo(x + stride * 0.45, side * (ant ? 9 : 12));
      ctx.lineTo(x + stride, side * (ant ? 13 : 16));
    }
    ctx.moveTo(11, side * 3);
    ctx.quadraticCurveTo(19, side * 12, 24 + side * walking * 2, side * 10);
  }
  ctx.stroke();

  const shell = ant ? antBody : roachBody;
  ctx.fillStyle = hit ? '#f0c388' : ant ? '#ae593f' : '#7c583f';
  ctx.fill(shell);
  ctx.stroke(shell);
  ctx.fillStyle = hit ? '#ffe0b1' : ant ? '#e28d63' : '#a5794c';
  ctx.fill(ant ? antFace : roachShell);

  if (!ant) {
    ctx.beginPath();
    ctx.moveTo(10, -5);
    ctx.quadraticCurveTo(-1, 3, -18, 1);
    ctx.lineWidth = 1.75;
    ctx.stroke();
  }

  ctx.fillStyle = '#fff0c5';
  ctx.beginPath();
  ctx.ellipse(ant ? 12 : 17, -2, 2.5, 2.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4b3328';
  ctx.fillRect(ant ? 12 : 17, -3, 1.5, 2.6);
  ctx.restore();
}


const PEST_ART = {
  locust: {
    body: 'M-25 4 Q-28 -2 -15 -7 L-1 -11 Q7 -13 10 -8 Q19 -12 24 -5 Q27 2 21 7 Q14 11 6 7 L-13 9Z',
    patch: 'M-22 3 Q-15 -3 1 -8 Q5 -8 8 -4 L0 2 Q-9 7 -22 3Z',
    details: 'M-12 4 l7 -4 M-4 4 l7 -4',
    eye: [19, -4, 3.1], longLegs: true,
  },
  wasp: {
    body: 'M-28 -1 L-21 -5 Q-10 -14 2 -8 Q5 -8 10 -5 Q16 -11 22 -5 Q27 1 22 7 Q17 12 9 8 Q4 7 1 5 Q-9 12 -21 4Z',
    shadow: 'M-17 -8 L-12 -10 Q-16 -3 -13 7 L-18 6 Q-21 -2 -17 -8Z M-7 -10 L-2 -9 Q-4 -2 -1 7 L-7 9 Q-11 0 -7 -10Z',
    patch: 'M11 -7 Q19 -9 23 -2 Q15 -6 11 -2Z',
    eye: [18, -3, 2.7], wings: 1,
  },
  beetle: {
    body: 'M-25 0 Q-25 -15 -8 -17 Q8 -20 15 -9 L21 -8 Q29 -9 31 -17 Q33 -7 26 0 Q31 9 24 11 L15 10 Q2 20 -15 15 Q-25 11 -25 0Z',
    patch: 'M-23 -2 Q-22 -13 -8 -15 Q4 -17 10 -8 Q8 -2 -1 -1 L-16 4Z',
    details: 'M-24 3 Q-7 2 11 -4 M12 -8 Q8 0 13 9',
    eye: [20, -4, 2.8], heavy: true,
  },
  pillbug: {
    body: 'M-24 5 Q-26 -9 -15 -15 Q-3 -23 11 -14 Q22 -11 23 -1 Q26 7 19 12 Q8 19 -9 15 Q-20 13 -24 5Z',
    patch: 'M-22 0 Q-16 -18 0 -17 Q14 -16 19 -8 Q8 -7 0 -2 Q-8 6 -22 0Z',
    details: 'M-16 -13 Q-11 -1 -16 11 M-8 -17 Q0 -3 -6 14 M3 -17 Q12 -5 5 15 M13 -12 Q20 -3 14 13',
    eye: [19, -3, 2.5],
  },
  healer: {
    body: 'M-23 0 Q-26 -13 -9 -16 Q6 -18 13 -9 Q26 -10 27 -2 Q29 9 18 11 L10 10 Q-4 19 -17 11 Q-24 8 -23 0Z',
    patch: 'M-19 -3 Q-17 -12 -7 -14 Q2 -15 8 -8 Q3 -4 -5 -1 Q-12 3 -19 -3Z',
    details: 'M9 -9 Q5 2 10 10 M-22 3 Q-15 7 -9 7',
    eye: [21, -4, 3.0],
  },
  spitter: {
    body: 'M-25 0 Q-28 -14 -10 -16 Q3 -17 11 -10 Q23 -11 27 -3 Q32 5 24 10 Q14 16 6 10 Q-4 17 -17 11 Q-24 9 -25 0Z',
    patch: 'M-20 -3 Q-14 -13 -6 -12 Q2 -11 5 -5 Q-7 2 -20 -3Z',
    details: 'M8 -11 Q4 -1 8 10 M-20 7 Q-12 10 -8 8',
    eye: [21, -5, 3.4],
  },
  spider: {
    body: 'M-24 4 Q-28 -10 -16 -14 Q-5 -19 4 -9 Q8 -6 10 -5 Q16 -12 23 -6 Q30 -1 25 7 Q21 13 10 8 Q6 6 3 7 Q-8 17 -20 11Z',
    patch: 'M-23 -3 Q-18 -15 -8 -13 Q-3 -12 0 -8 Q-8 -9 -13 -5 Q-17 -3 -23 -3Z',
    details: 'M8 6 Q12 10 14 15 M21 8 L22 13',
    eye: [22, -3, 3.4], spider: true,
  },
  broodmother: {
    body: 'M-31 5 Q-35 -13 -24 -18 Q-12 -25 6 -18 Q15 -14 16 -8 Q31 -11 33 0 Q35 11 23 14 Q14 16 9 11 Q-9 25 -25 17Z',
    patch: 'M-28 -5 Q-24 -18 -10 -19 Q3 -19 10 -9 Q-7 -5 -19 -3Z',
    details: 'M13 -7 Q10 1 13 10 M-25 11 Q-18 16 -11 15',
    eye: [26, -3, 3.3], heavy: true,
  },
  hornetBoss: {
    body: 'M-39 1 L-30 -6 Q-18 -22 2 -15 Q12 -12 15 -7 Q25 -18 36 -11 Q45 -7 43 3 Q41 15 26 16 Q16 16 9 10 Q-10 25 -29 10Z',
    shadow: 'M-26 -13 L-19 -17 Q-22 -5 -12 18 L-22 15 Q-29 4 -26 -13Z M-9 -18 L-1 -16 Q-5 -4 5 13 L-4 17 Q-12 2 -9 -18Z',
    patch: 'M18 -10 Q31 -15 39 -6 Q31 -8 21 0Z',
    crown: 'M22 -10 L16 -20 L24 -17 L27 -26 L33 -19 L40 -22 L38 -10Z',
    eye: [34, -3, 4.0], wings: 1.45, heavy: true,
  },
  stagBoss: {
    body: 'M-33 4 Q-37 -15 -21 -22 Q-4 -30 13 -15 Q18 -12 20 -7 L24 -10 L34 -19 L40 -22 L39 -13 L31 -5 L36 -4 L44 -10 L43 0 L34 6 L40 12 L42 20 L33 17 L24 11 Q17 15 14 10 Q-3 28 -24 19 Q-31 15 -33 4Z',
    patch: 'M-29 -2 Q-28 -18 -13 -21 Q0 -24 11 -13 Q6 -6 -5 -5 Q-16 4 -29 -2Z',
    details: 'M-32 5 Q-15 4 13 -9 M14 -13 Q10 -1 16 9 M25 -10 L25 -3 M29 7 L36 7',
    crown: 'M11 -10 L7 -19 L14 -17 L19 -23 L22 -16 L28 -18 L24 -9Z',
    eye: [23, -4, 3.7], heavy: true,
  },
  larva: {
    body: 'M-13 4 Q-15 -1 -11 -4 Q-8 -8 -5 -5 Q-3 -9 2 -5 Q6 -9 12 -6 Q17 -4 16 1 Q16 7 11 7 Q8 9 4 6 Q0 8 -3 6 Q-8 10 -13 4Z',
    patch: 'M-10 -3 Q-3 -6 2 -4 Q9 -8 13 -4 Q9 0 3 -1 Q-3 2 -10 -3Z',
    details: 'M-6 -4 Q-3 0 -4 5 M2 -4 Q5 0 4 5',
  },
};

const paths = new Map();

function ink(ctx, outline, fill, stroke = '#43312a', width = 2.5) {
  let path = paths.get(outline);
  if (!path) {
    path = new Path2D(outline);
    paths.set(outline, path);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke(path);
  }
}

function eye(ctx, x, y, size) {
  ctx.fillStyle = '#fff0cc';
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 1.14, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#43312a';
  ctx.beginPath();
  ctx.arc(x + size * 0.37, y + size * 0.13, size * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLimbs(ctx, art, stride, leaping) {
  ctx.lineWidth = art.heavy ? 3.4 : 2.65;
  ctx.strokeStyle = '#43312a';
  ctx.beginPath();
  const count = art.spider ? 4 : 3;
  const reach = art.spider ? 28 : art.heavy ? 24 : 17;

  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const x = -13 + i * 8;
      const kick = stride * side * (i % 2 === 0 ? 4 : -4);
      ctx.moveTo(x, 4 * side);
      if (art.longLegs && i === 0) {
        ctx.lineTo(x - (leaping ? 13 : 5), side * 16);
        ctx.lineTo(x - (leaping ? 21 : 0) + kick, side * (leaping ? 20 : 23));
      } else {
        ctx.lineTo(x - 2 + kick + (art.spider ? (i - 1) * 5 : 0), side * (reach - 6));
        ctx.lineTo(x + kick + (art.spider ? (i - 1) * 8 : 0), side * reach);
      }
    }
    if (!art.heavy && !art.spider) {
      ctx.moveTo(15, side * 2);
      ctx.quadraticCurveTo(20, side * 10, 26 + stride, side * 11);
    }
  }
  ctx.stroke();
}

function drawWings(ctx, pest, scale) {
  const spread = Math.floor(pest.wingPhase * 1.7) % 2 === 0 ? 0.72 : 1;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(scale, side * scale * spread);
    ink(ctx, 'M5 -3 Q-3 -22 -16 -22 Q-27 -20 -16 -12 Q-12 -6 2 0Z', '#dce7cd', '#655b43', 1.6);
    ink(ctx, 'M-16 -18 Q-8 -17 -1 -6', null, '#9da88d', 1.2);
    ctx.restore();
  }
}

function drawRolledShell(ctx, pest, colors) {
  ctx.rotate(pest.walkCycle * 0.38);
  ink(ctx, 'M-18 0 Q-19 -15 -5 -18 Q9 -22 17 -8 Q23 5 13 15 Q1 24 -12 14 Q-18 9 -18 0Z', colors.body);
  ink(ctx, 'M-15 -3 Q-11 -17 1 -16 Q13 -16 17 -6 Q7 -11 1 -7 Q-3 0 -15 -3Z', colors.light, null);
  ink(ctx, 'M-15 -10 Q-2 -6 -12 13 M-8 -16 Q7 -5 1 18 M3 -18 Q19 -6 12 14', null, colors.dark, 2);
}
