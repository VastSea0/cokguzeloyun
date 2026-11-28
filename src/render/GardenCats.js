import { CAT_ATTACK_RELEASE } from '../data/cats.js';

const outlines = new Map();

export function drawGardenCat(ctx, cat, dropOffset = 0, squashX = 1, squashY = 1) {
  const tekir = cat.typeId === 'tekir';
  const phase = cat.attackTimer > 0 ? 1 - cat.attackTimer / cat.attackDuration : 1;
  const release = CAT_ATTACK_RELEASE[cat.typeId];
  const preparing = phase < release;
  const struck = phase >= release && phase < release + 0.23;
  const followThrough = phase >= release + 0.23 && phase < 1;
  const facing = Math.cos(cat.angle) < 0 ? -1 : 1;
  const thrust = tekir && struck ? 9 : tekir && followThrough ? 4 : preparing ? -3 : 0;

  ctx.save();
  ctx.translate(Math.cos(cat.angle) * thrust, dropOffset + Math.sin(cat.angle) * thrust);
  ctx.scale(facing * squashX, squashY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (tekir) drawTekir(ctx, cat, preparing, struck, followThrough);
  else if (cat.typeId === 'siyam') drawSiyam(ctx, cat, preparing, struck);
  else drawSpecialist(ctx, cat, preparing, struck);
  ctx.restore();
}

function ink(ctx, path, fill, outline = '#43312a', width = 2.65) {
  let art = outlines.get(path);
  if (!art) {
    art = new Path2D(path);
    outlines.set(path, art);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(art);
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke(art);
  }
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawEye(ctx, x, y, size, closed, iris) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  if (closed) {
    ink(ctx, 'M-2.7 0 Q0 -2 2.7 0', null, '#49352e', 1.35);
  } else {
    ink(ctx, 'M-2.9 0 Q-2.3 -3 0 -3 Q2.3 -3 2.9 -0.5 Q2.3 2.6 0.2 2.7 Q-2 2.7 -2.9 0Z',
      iris || '#49352e', null);
    if (iris) dot(ctx, 0.38, 0.06, 1.45, '#392b26');
  }
  ctx.restore();
}

function drawSmile(ctx, x, y, noseColor) {
  ctx.save();
  ctx.translate(x, y);
  ink(ctx, 'M-2.6 -1 Q0 -1.7 2.6 -1 Q2 0.7 0 1.6 Q-2 0.7 -2.6 -1Z', noseColor, null);
  ink(ctx, 'M0 1.1 v1.5 m0 0 q-2 2.7 -4.4 1.1 M0 2.6 q1.6 2.4 4.4 0.6', null, '#5b3e35', 0.9);
  ctx.restore();
}

function drawTekir(ctx, cat, winding, striking, recovering) {
  ctx.save();
  ctx.rotate(winding ? -0.12 : striking ? 0.1 : 0);
  ink(ctx, 'M-17 4 Q-26 -3 -30 -7 Q-42 -13 -38 -24 Q-37 -28 -32 -26 Q-26 -23 -30 -19 Q-32 -15 -22 -13 L-12 -7Z', '#bc713d');
  ink(ctx, 'M-33 -20 l5 -3 M-34 -14 l4 -2 M-29 -7 l4 -4', null, '#80472e', 2.6);
  ink(ctx, 'M-25 1 Q-28 -14 -15 -19 Q2 -22 15 -11 L20 11 Q15 19 7 17 L2 14 Q-6 23 -21 17 Q-26 14 -25 1Z', '#d89051');
  ink(ctx, 'M-24 6 Q-16 0 -8 4 Q-6 12 -11 17 Q-22 20 -24 13Z', '#ad6137', null);
  ink(ctx, 'M-20 -14 Q-18 -6 -14 -4 M-12 -17 Q-10 -9 -5 -8', null, '#8c4b32', 3);
  ink(ctx, 'M0 5 Q5 13 19 10 L18 17 Q7 24 0 17 L-5 22 L-13 19Z', '#b64d44');
  if (cat.level >= 2) dot(ctx, 12, 16, 2.5, '#f7d88f');

  ctx.save();
  ctx.translate(winding ? -3 : striking ? 3 : 0, winding ? 2 : 0);
  ink(ctx, 'M-3 -13 Q-10 -20 -8 -33 Q-7 -37 -2 -32 L6 -24 Q13 -27 17 -25 L24 -34 Q27 -36 29 -32 L28 -18 Q35 -11 34 -5 Q36 5 24 10 Q8 13 -1 3 Q-5 -4 -3 -13Z', '#e8a361');
  ink(ctx, 'M-5 -29 Q-5 -23 -1 -20 L3 -23Z M25 -29 L21 -23 L26 -20Z', '#d58272', null);
  ink(ctx, 'M9 -24 L13 -18 L15 -25 M19 -25 L21 -20 L23 -24', '#a55d38', null);
  ink(ctx, 'M10 -3 Q17 -9 23 -5 Q28 -8 33 -5 Q33 6 22 7 Q12 8 10 -3Z', '#ffdfaa', null);
  const eyesClosed = winding || cat.blinkTimer > 0;
  dot(ctx, 9, -2, 2.5, '#e99a82');
  drawEye(ctx, 14, -9.4, 0.98, eyesClosed);
  drawEye(ctx, 27, -10.2, 0.79, eyesClosed);
  drawSmile(ctx, 23, -3, '#b76765');
  ctx.restore();

  const paw = striking ? 'M10 6 Q22 -2 33 -7 Q40 -8 42 -3 Q46 5 35 10 L17 16 Q9 15 10 6Z'
    : winding ? 'M4 9 Q1 0 8 -4 Q14 -7 17 -1 L21 7 Q20 14 13 15Z'
    : recovering ? 'M9 6 Q20 7 29 12 Q34 17 27 21 L13 18 Q8 15 9 6Z'
    : 'M8 8 Q13 5 20 8 L23 16 Q23 22 16 22 L8 20Z';
  ink(ctx, paw, '#edb072');
  if (striking) ink(ctx, 'M33 -5 l3 4 M38 -4 l3 4', null, '#985f39', 1.45);
  ctx.restore();
}

function drawSiyam(ctx, cat, winding, released) {
  const lean = winding ? -3 : released ? 4 : 0;
  ink(ctx, 'M-13 16 Q-28 22 -35 12 Q-43 2 -34 -5 Q-29 -7 -26 -3 Q-24 1 -28 5 Q-27 11 -17 7Z', '#68524b');
  ink(ctx, 'M-23 13 Q-21 0 -11 -8 Q-16 -24 -7 -33 Q-1 -40 6 -36 Q16 -31 17 -14 Q26 -5 23 10 Q25 21 13 23 L-10 23 Q-24 23 -23 13Z', '#e4cda9');
  ink(ctx, 'M-10 1 Q-6 -10 1 -16 Q3 -24 1 -29 Q9 -26 11 -18 Q11 -11 17 -3 Q21 10 16 17 Q5 22 -5 15Z', '#f1e0bc', null);
  ink(ctx, 'M-18 16 Q-4 22 6 17 L7 22 L-15 23Z M12 15 Q20 10 23 16 Q26 23 18 24 L8 22Z', '#66504a');
  if (cat.level >= 2) ink(ctx, 'M-7 -14 Q5 -12 15 -16 L19 -9 Q6 -4 -6 -7Z', '#47948b', '#385754', 1.75);

  ctx.save();
  ctx.translate(lean, winding ? -3 : released ? 2 : 0);
  ink(ctx, 'M-6 -21 Q-13 -27 -18 -42 Q-20 -50 -14 -48 Q-7 -45 -2 -35 Q4 -39 11 -37 L22 -49 Q27 -52 27 -47 L24 -30 Q31 -25 30 -18 Q26 -7 15 -5 Q2 -6 -6 -21Z', '#f0dbb4');
  ink(ctx, 'M-14 -45 Q-7 -40 -3 -33 L-7 -30 Q-12 -36 -14 -45Z M23 -45 L18 -33 L22 -31Z', '#816058');
  ink(ctx, 'M6 -27 Q20 -32 27 -24 Q35 -15 24 -8 Q13 -3 7 -12 Q2 -19 6 -27Z', '#705753', null);
  drawEye(ctx, 12, -21.3, 0.97, cat.blinkTimer > 0, '#91bdba');
  drawEye(ctx, 24.2, -22.5, 0.79, cat.blinkTimer > 0, '#91bdba');
  drawSmile(ctx, 20.2, -14.4, '#c38581');
  ctx.restore();

  const paw = winding ? 'M2 5 Q0 -6 -10 -9 Q-16 -8 -15 -2 Q-11 5 4 11Z'
    : released ? 'M10 3 Q22 -6 36 -6 Q42 -4 39 2 Q35 8 15 12Z'
    : 'M7 7 Q17 2 23 5 Q27 10 21 14 L12 16Z';
  ink(ctx, paw, '#6f5550');
  if (!released) {
    const x = winding ? -12 : 21;
    const y = winding ? -12 : 10;
    ctx.save();
    ctx.translate(x, y);
    ink(ctx, 'M-7 0 Q-9 -6 -2 -8 Q5 -9 8 -3 Q9 5 3 7 Q-4 10 -7 3Z', '#55a49c', '#39564e', 1.7);
    ink(ctx, 'M-4 -5 Q-6 0 -1 5 M1 -7 Q6 -1 4 4 M5 6 Q12 8 13 4', null, '#397870', 1.5);
    ctx.restore();
  }
}

const SPECIALISTS = {
  smokin: {
    body: 'M-22 11 Q-26 -9 -13 -19 Q7 -28 17 -12 L23 12 Q19 22 8 19 Q6 15 -1 18 Q-19 23 -22 11Z',
    tail: 'M-13 2 Q-30 10 -37 2 Q-44 -8 -35 -13 Q-28 -15 -28 -9 Q-33 -4 -25 -6 L-13 -12Z',
    head: 'M-4 -14 Q-10 -25 -15 -38 Q-14 -43 -7 -39 L5 -27 L15 -28 L23 -40 Q29 -44 29 -37 L27 -25 Q37 -18 35 -9 Q30 1 15 1 Q4 1 -4 -14Z',
    marking: 'M-6 -5 Q7 0 14 -3 L18 13 Q7 19 2 15 Q-2 10 -6 -5Z',
    pose: [-0.22, 0.11],
  },
  sarman: {
    body: 'M-35 8 Q-37 -15 -16 -21 Q11 -31 28 -13 Q39 2 26 19 Q19 24 9 21 Q2 17 -8 21 Q-29 28 -35 8Z',
    tail: 'M-27 13 Q-45 17 -46 4 Q-46 -2 -40 -3 Q-33 -2 -34 6 L-26 3Z',
    head: 'M-12 -11 Q-16 -23 -15 -33 Q-14 -39 -8 -34 L0 -28 Q12 -31 21 -27 L29 -36 Q35 -38 33 -30 L31 -21 Q39 -13 35 -5 Q32 3 13 4 Q-6 6 -12 -11Z',
    marking: 'M-15 -10 Q-7 -13 1 -9 L-3 -2Z M-24 -4 Q-14 -4 -12 0 L-21 6Z',
    pose: [-0.27, -0.15],
  },
  ankara: {
    body: 'M-28 1 L-19 -7 L-18 -19 L-9 -17 L-5 -31 Q5 -41 14 -32 L21 -22 L18 -14 L28 -11 L23 4 L30 11 L21 14 L21 22 L8 18 Q0 25 -11 20 L-23 22 L-20 13 L-29 10Z',
    tail: 'M-13 10 Q-36 20 -39 4 Q-50 -6 -42 -19 Q-36 -21 -31 -12 Q-28 -5 -29 0 L-15 -1Z',
    head: 'M-9 -22 L-13 -43 Q-13 -48 -7 -46 L2 -37 L15 -39 L21 -49 Q25 -53 28 -48 L28 -32 L35 -24 L31 -21 L36 -17 L29 -15 Q28 -8 18 -7 Q9 -8 -1 -12 L-6 -12Z',
    marking: 'M0 -13 L6 -14 L5 -7 L12 -9 Q12 -3 20 -4 L14 3 L7 1 L2 6Z',
    pose: [0.02, -0.1],
  },
  van: {
    body: 'M-26 10 Q-31 -7 -20 -20 Q-12 -27 3 -19 Q19 -14 23 6 Q25 17 16 21 L8 17 Q0 23 -10 19 L-19 20Z',
    tail: 'M-20 14 Q-38 15 -47 0 Q-53 -13 -43 -18 Q-37 -18 -36 -12 Q-37 3 -16 3Z',
    head: 'M-4 -15 L-15 -34 Q-16 -40 -10 -39 L5 -28 L16 -29 L29 -43 Q35 -45 33 -38 L29 -22 Q37 -16 34 -8 Q30 0 20 0 Q6 2 -4 -15Z',
    marking: 'M-10 -31 L-8 -36 L5 -28 L16 -29 L29 -41 L30 -37 L24 -26 L19 -22 L16 -26 L10 -25 L7 -18Z',
    pose: [-0.09, 0.2],
  },
  calico: {
    body: 'M-25 12 Q-23 -6 -12 -11 Q-13 -25 -1 -27 Q14 -29 20 -12 Q22 3 22 15 Q21 23 11 21 L3 17 Q-7 23 -19 22Z',
    tail: 'M-16 13 Q-32 23 -40 11 Q-49 -1 -40 -11 Q-35 -14 -32 -9 Q-35 -5 -33 3 Q-30 11 -15 6Z',
    head: 'M-7 -16 Q-14 -25 -13 -38 Q-13 -43 -7 -41 L2 -33 L16 -35 L25 -44 Q30 -45 31 -41 L30 -26 Q37 -19 34 -11 Q29 -1 14 -5 Q2 -6 -7 -16Z',
    marking: 'M-23 6 Q-15 -5 -5 1 Q3 9 -3 18 Q-15 24 -21 17Z M20 -33 L27 -41 L29 -39 L26 -28 Q22 -26 18 -29Z',
    pose: [-0.13, 0.15],
  },
  boz: {
    body: 'M-35 11 L-28 4 L-29 -10 L-19 -9 L-19 -23 L-9 -20 L4 -26 L14 -16 L25 -17 L24 -9 L32 -3 L27 4 L34 13 L25 17 L24 23 L12 20 Q2 26 -8 20 L-22 24 L-24 18Z',
    tail: 'M-22 9 L-35 15 L-33 8 L-44 9 L-40 1 L-48 -2 L-41 -7 L-28 -4 L-20 -8Z',
    head: 'M-9 -15 L-16 -34 L-15 -44 L-3 -36 L5 -31 L12 -35 L17 -31 L29 -44 L32 -41 L28 -24 L38 -17 L32 -15 L36 -9 L29 -8 Q26 2 14 -1 L6 1 L2 -5 L-5 -7Z',
    marking: 'M-18 -6 L-13 -12 L-8 -5 L-2 -9 L-2 0 L5 0 L2 7 L-11 5 L-12 1Z',
    pose: [-0.2, 0.06],
  },
};

function drawSpecialist(ctx, cat, winding, striking) {
  const { typeId } = cat;
  const { body, tail, head, marking, pose } = SPECIALISTS[typeId];
  const { palette } = cat.config;
  ctx.rotate(winding ? pose[0] : striking ? pose[1] : 0);
  ink(ctx, tail, typeId === 'van' ? palette.accentSpot : palette.coatDark);
  ink(ctx, body, palette.coat);
  if (typeId !== 'van') ink(ctx, marking, palette.patchOrange || palette.bib || palette.coatLight, null);
  if (cat.level >= 2) {
    ink(ctx, 'M-7 -6 Q3 1 16 -3 L15 5 Q4 10 -7 2Z', palette.collar, '#43312a', 1.6);
    if (cat.level >= 3) dot(ctx, 11, 4, 2.8, '#f1c667');
    if (cat.specBranch) dot(ctx, 11, 4, 2, cat.specBranch === 'A' ? '#ffdf81' : '#99ebe7');
  }

  ctx.save();
  if (winding) ctx.translate(-3, typeId === 'ankara' ? 1 : 4);
  if (striking) ctx.translate(typeId === 'sarman' ? 1 : 4, typeId === 'ankara' ? -5 : -1);
  ink(ctx, head, palette.coat);
  if (typeId === 'van') ink(ctx, marking, palette.accentSpot, null);
  if (typeId === 'calico') ink(ctx, 'M-10 -37 Q-7 -36 0 -32 Q10 -31 9 -21 Q3 -13 -4 -17 Q-10 -29 -10 -37Z', palette.patchDark, null);
  ink(ctx, 'M10 -5 Q6 -11 15 -13 Q20 -16 25 -12 Q30 -15 34 -10 Q33 -4 25 -4 Q19 0 10 -5Z', palette.bib || palette.coatLight, null);
  const eyesClosed = winding || cat.blinkTimer > 0;
  const iris = typeId === 'smokin' ? '#a7af76' : typeId === 'boz' ? '#c59b64' : null;
  drawEye(ctx, 13.7, -17.4, 0.95, eyesClosed, typeId === 'van' ? '#7eaeb9' : iris);
  drawEye(ctx, 25.6, -18.4, 0.77, eyesClosed, typeId === 'van' ? '#c59862' : iris);
  drawSmile(ctx, 23, -12.2, palette.nose);
  if (striking && (typeId === 'ankara' || typeId === 'sarman')) dot(ctx, 24, -6, 2.25, '#574039');
  ctx.restore();

  const paw = striking ? 'M5 8 Q16 2 30 0 Q39 5 29 13 L14 18 Q6 18 5 8Z'
    : winding ? 'M4 9 Q0 3 5 -1 Q16 -6 18 6 L14 14Z'
    : 'M7 10 Q11 5 17 9 Q24 10 22 17 Q20 22 12 22 L7 20Z';
  ink(ctx, paw, palette.coatLight);

  ctx.save();
  ctx.translate(winding ? 5 : 24, winding ? 4 : 9);
  ctx.rotate(winding ? -0.44 : 0);
  if (typeId === 'smokin') {
    ink(ctx, 'M-7 7 L8 -8 L12 -9 L9 -4 L13 -3 L6 0 L7 4 L2 3Z', '#69a452', '#3d5732', 1.6);
  } else if (typeId === 'sarman' && !striking) {
    ink(ctx, 'M-10 6 Q-11 -3 -1 -8 Q6 -12 10 -7 Q15 -1 8 7 Q2 14 -10 6Z', '#a77848', '#633d2a', 2);
    ink(ctx, 'M-7 1 l10 4 M-4 -4 l10 4 M2 -7 l7 3', null, '#714829', 1.7);
  } else if (typeId === 'van' && !striking) {
    ink(ctx, 'M-8 6 Q-2 -8 13 -9 Q10 -1 4 3 L-3 3 L-7 10Z', '#eadffc', '#6f5595', 1.7);
  } else if (typeId === 'calico' && !striking) {
    ink(ctx, 'M-9 8 Q-12 3 -3 -5 L-7 -10 L5 -9 L3 -4 Q14 2 8 8 Q0 13 -9 8Z', '#ad9972', '#654d35', 1.8);
    ink(ctx, 'M-3 -3 l8 1 M-2 5 l5 -4', null, '#648651', 1.6);
  } else if (typeId === 'boz' && (winding || striking)) {
    ink(ctx, 'M0 -16 l-7 10 7 -1 -5 10 15 -13 -8 1 5 -7Z', '#f8d574', '#906336', 1.7);
  }
  ctx.restore();
}
