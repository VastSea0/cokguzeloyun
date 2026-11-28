const PALETTES = {
  garden: {
    ground: '#78a941', light: '#8cb94d', shade: '#669731', edge: '#5b862d', patches: '#9ac354',
    grass: '#527e32', leaf: '#407447', leafLight: '#5c944c', leafShine: '#82b55a',
    road: ['#5b8136', '#86613b', '#b7874e', '#d8b377'], chips: ['#ac814e', '#edc88a'],
  },
  courtyard: {
    ground: '#50764d', light: '#628657', shade: '#466b48', edge: '#375a44', patches: '#76955c',
    grass: '#375b3e', leaf: '#315946', leafLight: '#4a7952', leafShine: '#759b61',
    road: ['#385a42', '#514f47', '#84816d', '#a7a58f'], chips: ['#77786a', '#c5c5a9'],
  },
  autumn: {
    ground: '#a69441', light: '#bba14d', shade: '#947437', edge: '#815733', patches: '#c9a44e',
    grass: '#817132', leaf: '#a4512d', leafLight: '#c37732', leafShine: '#dfa345',
    road: ['#7e6732', '#8c552c', '#bf8550', '#dbad73'], chips: ['#ad7545', '#edc18a'],
  },
};

const TERRAIN_BANDS = {
  garden: [
    'M0 72 Q114 9 235 59 T486 70 Q618 23 790 77 T960 27 L960 384 Q810 349 664 391 T347 362 Q138 309 0 386Z',
    'M0 538 Q128 473 250 524 T456 561 Q578 578 685 540 T960 570 V640 H0Z',
    'M0 599 Q179 546 316 608 T595 610 Q766 567 960 613 V640 H0Z',
  ],
  courtyard: [
    'M960 110 Q812 156 725 137 Q588 101 444 166 T122 198 Q56 209 0 253 V430 Q124 434 224 365 T530 288 Q738 307 960 228Z',
    'M0 410 Q129 466 244 434 Q352 414 456 468 T698 553 Q815 572 960 513 V640 H0Z',
    'M0 532 Q116 548 223 523 Q354 498 493 549 Q719 641 960 590 V640 H0Z',
  ],
  autumn: [
    'M0 0 H960 V254 Q822 196 760 233 Q610 320 479 249 Q300 156 267 179 Q98 259 0 213Z',
    'M0 417 Q159 363 270 425 Q377 484 523 479 Q740 430 960 540 V640 H0Z',
    'M0 562 Q109 490 290 554 Q483 610 600 567 T960 586 V640 H0Z',
  ],
};

export function drawGardenScene(ctx, grid) {
  const palette = PALETTES[grid.biome];
  const { width, height, stageNumber } = grid;
  ctx.save();
  ctx.scale(width / 960, height / 640);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, 0, 960, 640);

  const [light, shade, edge] = TERRAIN_BANDS[grid.biome];
  shape(ctx, palette.light, light);
  shape(ctx, palette.shade, shade);
  shape(ctx, palette.edge, edge);

  for (let i = 0; i < 124; i++) {
    const x = 10 + (i * 181.13 + stageNumber * 59) % 940;
    const y = 34 + (i * 83.67 + stageNumber * 37) % 584;
    const cell = grid.getTile(Math.floor(x / 80), Math.floor(y / 80));
    if (cell.type !== 'grass') continue;
    if (i % 12 === 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i * 0.51);
      shape(ctx, palette.patches, 'M-33 1 Q-24 -16 -4 -14 Q18 -19 31 -3 Q43 11 13 11 Q-13 16 -33 1Z');
      ctx.restore();
    }
    tuft(ctx, x, y, 0.46 + (i % 5) * 0.19, palette.grass);
    if (i % 11 === 0) flower(ctx, x + 5, y - 3, grid.biome === 'autumn' ? '#de9844' : '#f2dda0', 0.63);
  }

  drawBoundary(ctx, grid.biome);
  const hedges = [[13, 25, 1.2], [111, 15, .86], [234, 25, .7], [413, 11, .72],
    [598, 22, .74], [887, 22, 1.06], [951, 49, .85], [19, 591, 1.1], [43, 627, 1],
    [221, 643, .81], [476, 641, .8], [789, 647, 1.02], [945, 628, 1.03]];
  for (const [x, y, size] of hedges) {
    const tx = Math.max(0, Math.min(11, Math.floor(x / 80)));
    const ty = Math.max(0, Math.min(7, Math.floor(y / 80)));
    if (grid.getTile(tx, ty).type === 'grass') shrub(ctx, x, y, size, palette);
  }

  drawRoads(ctx, grid, palette);
  if (stageNumber === 2) drawClovers(ctx);
  if (stageNumber === 3) drawCrossing(ctx);

  for (const { col, row, decorKind } of grid.decorCells) {
    ctx.save();
    ctx.translate(col * 80 + 40, row * 80 + 40);
    if (stageNumber === 6 && col === 4 && row === 4) drawWell(ctx);
    else if (stageNumber === 4 && col === 8 && row === 1) drawGlasshouse(ctx);
    else if (stageNumber === 7 && col === 8 && row === 3) drawArbor(ctx);
    else drawGardenProp(ctx, decorKind, row === 0 ? -0.16 : 0.18, col > 5 ? '#edbc56' : '#e98267');
    ctx.restore();
  }

  for (const route of grid.routes) {
    const [outside, entry] = route;
    ctx.save();
    ctx.translate(outside.x < 0 ? 0 : entry.x, outside.y < 0 ? 0 : outside.y > height ? height : entry.y);
    ctx.rotate(Math.atan2(entry.y - outside.y, entry.x - outside.x));
    drawEntrance(ctx, grid.biome, stageNumber === 9);
    ctx.restore();
  }

  const goals = new Map(grid.pathsCells.map(lane => {
    const cell = lane.at(-1);
    return [cell.row + ':' + cell.col, cell];
  }));
  for (const { col, row } of goals.values()) {
    ctx.save();
    ctx.translate(col * 80 + 80 - 960, row * 80 + 40 - 520);
    drawPantry(ctx, grid.biome, stageNumber === 10);
    ctx.restore();
  }
  ctx.restore();
}

function drawRoads(ctx, grid, palette) {
  const roads = new Path2D();
  for (const route of grid.routes) {
    roads.moveTo(route[0].x, route[0].y);
    for (let i = 1; i < route.length - 1; i++) {
      const { x, y } = route[i];
      const next = route[i + 1];
      roads.quadraticCurveTo(x, y, (x + next.x) / 2, (y + next.y) / 2);
    }
    roads.lineTo(route.at(-1).x, route.at(-1).y);
  }

  [74, 68, 61, 54].forEach((width, index) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = palette.road[index];
    ctx.stroke(roads);
  });

  const seen = new Set();
  for (const route of grid.routes) {
    for (let i = 1; i < route.length - 1; i++) {
      const a = route[i - 1];
      const b = route[i];
      const key = [a.x, a.y, b.x, b.y].join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      for (let j = 0; j < Math.floor(length / 18); j++) {
        const along = (j + 0.4) * 18 / length;
        const spread = ((i + j) % 2 === 0 ? 1 : -1) * (12 + (i * 17 + j * 19) % 13);
        const x = a.x + dx * along - dy / length * spread;
        const y = a.y + dy * along + dx / length * spread;
        oval(ctx, x, y, 2 + j % 3, 1.4, palette.chips[(i + j) % 3 === 0 ? 0 : 1]);
      }
    }
  }
}

export function drawGardenProp(ctx, kind, stumpAngle = 0, petals = '#e98267') {
  if (kind === 'pond') drawPond(ctx);
  if (kind === 'stump') drawStump(ctx, stumpAngle);
  if (kind === 'flowerbed') drawPlanter(ctx, petals);
  if (kind === 'path') {
    shape(ctx, '#846140', 'M-40 -24 Q-15 -34 4 -27 T40 -29 L40 27 Q18 26 0 28 T-40 29Z');
    shape(ctx, '#d8b377', 'M-40 -19 Q-15 -29 4 -22 T40 -24 L40 22 Q18 21 0 23 T-40 24Z');
    oval(ctx, -16, 14, 4, 2, '#af8451');
    oval(ctx, 17, -13, 5, 2, '#ecd098');
  }
  if (kind === 'home') {
    ctx.translate(-925, -524);
    drawPantry(ctx, 'garden', false);
  }
}

export function shape(ctx, fill, path, outline, width = 2) {
  const points = new Path2D(path);
  ctx.fillStyle = fill;
  ctx.fill(points);
  if (outline) {
    ctx.lineWidth = width;
    ctx.strokeStyle = outline;
    ctx.stroke(points);
  }
}

export function oval(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function stroke(ctx, color, width, path) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke(new Path2D(path));
}

function tuft(ctx, x, y, scale, color = '#64874e') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  stroke(ctx, color, 1.65, 'M-6 0 Q-7 -4 -11 -6 M0 0 Q0 -9 -4 -13 M3 0 Q7 -7 12 -8');
  ctx.restore();
}

function flower(ctx, x, y, color, size = 1) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    oval(ctx, x + Math.cos(a) * 3.6 * size, y + Math.sin(a) * 3.6 * size, 3 * size, 3 * size, color);
  }
  oval(ctx, x, y, 2.25 * size, 2.25 * size, '#b97d38');
}

export function shrub(ctx, x, y, s, palette = PALETTES.garden) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  shape(ctx, palette.leaf, 'M-39 4 Q-47 -6 -34 -13 Q-38 -27 -22 -29 Q-17 -44 1 -35 Q15 -46 25 -29 Q40 -28 43 -12 Q57 -4 44 7 Q25 19 2 13 Q-19 22 -39 4Z', '#456448', 2.5);
  shape(ctx, palette.leafLight, 'M-35 -8 Q-28 -17 -20 -15 Q-19 -29 -4 -24 Q6 -36 16 -23 Q26 -27 32 -15 Q41 -12 40 -4 Q22 1 2 -3 Q-17 6 -35 -8Z');
  stroke(ctx, palette.leafShine, 2, 'M-23 -10 q5 -7 11 -8 M3 -13 q5 -7 10 -6 M22 -7 q6 -5 10 -3');
  ctx.restore();
}

function drawBoundary(ctx, biome) {
  if (biome === 'courtyard') {
    shape(ctx, '#39493e', 'M0 0 H960 V30 Q752 24 596 34 T191 39 L0 39Z');
    shape(ctx, '#7e8474', 'M0 0 H960 V17 Q752 12 596 22 T191 23 L0 26Z', '#555e4c');
    for (let i = 0; i < 25; i++) {
      const x = (i * 41) % 960;
      const y = 11 + (i * 13) % 9;
      stroke(ctx, '#5b6455', 2, `M${x} ${y} v-9 m0 7 h15`);
    }
    return;
  }
  shape(ctx, '#7a8f53', 'M0 16 Q292 20 467 15 T960 18 L960 42 Q772 24 596 32 T191 37 L0 45Z');
  shape(ctx, biome === 'autumn' ? '#98613e' : '#b98551', 'M0 2 Q332 8 588 3 T960 4 V21 Q740 18 581 23 T0 19Z', '#644a34');
  for (let i = 0; i < 27; i++) {
    const x = 7 + i * 37;
    const y = 8 + ((i * 7) % 9);
    ctx.save();
    ctx.translate(x, y);
    shape(ctx, i % 3 === 0 ? '#dfb481' : '#cda272', 'M-8 15 L-8 -7 L0 -16 L9 -8 L9 13 Q1 18 -8 15Z', '#795337', 1.8);
    stroke(ctx, '#edd0a0', 1.4, 'M-4 10 L-4 -5');
    ctx.restore();
  }
}

function drawEntrance(ctx, biome, hasPennant) {
  ctx.translate(0, -200);
  if (biome === 'courtyard') {
    shape(ctx, '#656b61', 'M-16 144 L22 144 L29 155 L27 172 L-15 175Z M-15 225 L27 228 L30 242 L22 254 L-15 254Z', '#46493f', 3);
    stroke(ctx, '#a6a38b', 2.7, 'M0 151 l17 2 m-15 10 21 1 m-24 69 19 4 m-22 10 h19');
    stroke(ctx, '#766b54', 2.5, 'M6 200 h21 m-7 -6 7 6 -7 6');
    return;
  }
  shape(ctx, '#668956', 'M0 184 Q15 161 59 165 L74 175 L64 192 Q33 187 21 199 L0 205Z');
  for (const y of [167, 239]) {
    ctx.save();
    ctx.translate(18, y);
    oval(ctx, 4, 11, 17, 7, '#6d7745');
    shape(ctx, '#b78658', 'M-11 9 L-11 -14 L-4 -23 L7 -22 L12 -14 L10 9Z', '#503b2d', 3);
    shape(ctx, '#e5b780', 'M-10 -13 L-4 -22 H7 L11 -13 L4 -10 L-6 -10Z');
    stroke(ctx, '#815638', 1.7, 'M-4 -8 v13 M4 -6 v8');
    ctx.restore();
  }
  shape(ctx, hasPennant ? '#a84b32' : '#ad704a', 'M-6 142 L18 138 L50 141 L55 149 L49 157 L-6 155Z', '#55392c', 2.5);
  ctx.fillStyle = '#fff1c8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('ÇİT →', 5, 152);
  stroke(ctx, '#a28354', 2, 'M5 200 h21 m-6 -6 6 6 -6 6');
  if (hasPennant) {
    shape(ctx, '#b95037', 'M13 242 H43 L36 249 L42 256 H20 L18 269 H14Z', '#653d2f', 2);
    stroke(ctx, '#e7b269', 1.8, 'M22 246 h11 m-10 5 h8');
  }
}

function drawPantry(ctx, biome, final) {
  shape(ctx, '#96794d', 'M898 558 Q892 539 910 520 L960 506 V592 Q923 593 898 558Z');
  shape(ctx, '#a66a45', 'M908 554 L908 489 L960 477 V560 Q938 579 908 554Z', '#574132', 3);
  stroke(ctx, '#764d37', 2, 'M910 512 L960 502 M909 529 L960 521 M909 544 L960 539 M936 506 v14 M929 528 v13 M947 542 v14');
  shape(ctx, '#4a3627', 'M905 538 V516 Q904 499 920 497 Q937 498 936 516 V546 Q918 551 905 538Z', '#623f32', 3);
  shape(ctx, biome === 'autumn' ? '#a75633' : biome === 'courtyard' ? '#547575' : '#64834d', 'M891 492 L910 451 L960 452 V494 L912 509Z', '#3d5540', 3.5);
  shape(ctx, biome === 'autumn' ? '#c67840' : biome === 'courtyard' ? '#739091' : '#91a65b', 'M895 488 L913 454 L960 455 V480 L911 498Z');
  stroke(ctx, '#516a43', 2, 'M902 477 L919 481 L960 470 M910 463 L929 468 L960 460 M916 487 L923 475 M938 482 L944 470');
  shape(ctx, '#e3bb7e', 'M919 503 L959 498 L959 516 L920 521Z', '#654833', 2);
  ctx.save();
  ctx.translate(939, 511);
  ctx.rotate(-0.13);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#513527';
  ctx.fillText('KİLER', 0, 3);
  ctx.restore();
  if (final) {
    shape(ctx, '#b44832', 'M928 468 V432 L954 437 L944 445 L953 452 L930 449Z', '#573b2b');
    stroke(ctx, '#ead174', 2, 'M937 440 l7 2 m-6 2 6 2');
  }
  oval(ctx, 940, 567, 16, 6, '#765b3a');
  shape(ctx, '#527f88', 'M925 557 Q940 549 955 557 L951 568 Q940 573 929 568Z', '#354e52', 2);
  oval(ctx, 940, 557, 14, 4, '#9bbcc0');
  oval(ctx, 940, 557, 10, 2.8, '#a5744f');
  tuft(ctx, 892, 558, 1.1);
}

function drawPond(ctx) {
  shape(ctx, '#688952', 'M-39 8 Q-43 -18 -16 -26 Q9 -35 30 -18 Q50 0 31 20 Q10 35 -16 26 Q-37 24 -39 8Z');
  shape(ctx, '#63969a', 'M-33 7 Q-39 -17 -15 -22 Q10 -30 27 -15 Q41 0 27 15 Q8 28 -14 23 Q-31 21 -33 7Z', '#4a6d66', 2.5);
  shape(ctx, '#8bb9b2', 'M-30 0 Q-29 -17 -10 -20 Q9 -23 25 -13 Q3 -16 -6 -5 Q-21 6 -30 0Z');
  stroke(ctx, '#b6d1b3', 1.6, 'M-19 -8 q7 -5 17 -6 M-13 14 q13 4 25 0 M18 8 l7 -3');
  shape(ctx, '#648c50', 'M9 -5 Q25 -13 30 -2 Q34 7 23 11 Q10 15 10 5 L18 1Z', '#526f40', 1.8);
  flower(ctx, 23, 0, '#f5c7b3', 0.8);
  tuft(ctx, -32, 13, 1);
  for (const [x, y] of [[-25, 18], [-11, 24], [32, 14], [37, 5]]) {
    oval(ctx, x, y, 6.6, 4, '#a89d77');
    oval(ctx, x - 0.7, y - 1.2, 4.5, 1.5, '#c7b994');
  }
}

function drawStump(ctx, angle) {
  ctx.rotate(angle);
  oval(ctx, 1, 13, 29, 11, '#718955');
  shape(ctx, '#865b3d', 'M-26 -10 Q-5 -27 23 -12 L24 8 L31 15 L15 17 L8 23 L-4 18 L-22 19 L-19 12 Q-27 9 -26 -10Z', '#5c4732', 2.5);
  shape(ctx, '#d1a36e', 'M-26 -10 Q-13 -24 9 -23 Q27 -20 24 -11 Q18 1 -3 1 Q-20 0 -26 -10Z', '#694f36', 2);
  stroke(ctx, '#a87a53', 1.5, 'M-18 -10 Q-11 -19 9 -18 Q20 -17 16 -11 Q8 -4 -9 -5 Q-18 -6 -18 -10 M-9 -11 Q-2 -15 7 -14 Q10 -12 3 -10');
  stroke(ctx, '#b98654', 2, 'M-12 4 l1 11 M1 5 l2 11 M15 2 l3 10');
  flower(ctx, -19, 16, '#f1d18d', 0.68);
}

function drawPlanter(ctx, petals) {
  oval(ctx, 0, 13, 34, 14, '#718b55');
  shape(ctx, '#a36d46', 'M-27 -9 L27 -9 L23 18 Q0 23 -24 16Z', '#634631', 2.5);
  shape(ctx, '#74593c', 'M-30 -7 L-24 -18 L24 -17 L31 -8 L25 0 L-25 0Z', '#634631', 2);
  stroke(ctx, '#d19860', 2, 'M-24 6 L23 7 M-19 11 L18 13');
  for (const [x, y, s] of [[-20, -13, 0.9], [-8, -23, 0.85], [7, -16, 1.2], [20, -21, 0.83]]) {
    stroke(ctx, '#537144', 2.5, `M${x - 4} -3 Q${x - 7} ${y + 8} ${x} ${y}`);
    oval(ctx, x - 7, y + 9, 4, 2, '#759758');
    flower(ctx, x, y, petals, s);
  }
}


function drawWell(ctx) {
  oval(ctx, 0, 15, 35, 16, '#3b5c47');
  shape(ctx, '#8b9180', 'M-30 1 Q0 -20 29 1 L27 18 Q0 41 -27 18Z', '#495449', 3);
  oval(ctx, 0, 0, 30, 16, '#b1ae8f');
  oval(ctx, 0, 0, 22, 10, '#39696f');
  stroke(ctx, '#d6c096', 2, 'M-29 7 Q-2 25 28 7 M-7 24 v7 M15 20 v7');
  stroke(ctx, '#534535', 5, 'M-24 1 V-30 Q0 -39 24 -30 V1 M0 -31 V-7');
  shape(ctx, '#997151', 'M-8 -11 H8 L6 0 Q0 4 -6 0Z', '#51483a');
}

function drawGlasshouse(ctx) {
  oval(ctx, 2, 19, 38, 12, '#578043');
  shape(ctx, '#94bab0', 'M-32 15 V-7 L-20 -27 L16 -29 L33 -9 V15 Q0 28 -32 15Z', '#466749', 3);
  shape(ctx, '#cadab3', 'M-32 -7 L-20 -27 L16 -29 L11 -11Z', '#65956a');
  stroke(ctx, '#5e8c5f', 2.5, 'M-31 3 L33 3 M-19 -25 V17 M11 -11 V21 M22 -21 V18 M-10 -26 L-2 -10');
  flower(ctx, -16, 11, '#ee8b65', 0.88);
  flower(ctx, 21, 12, '#e9bf69', 0.72);
}

function drawArbor(ctx) {
  oval(ctx, 0, 21, 37, 11, '#3d6348');
  stroke(ctx, '#634634', 7, 'M-27 22 V-11 Q0 -50 27 -11 V22 M-15 -22 V-34 M12 -23 V-34');
  stroke(ctx, '#a6754b', 3.6, 'M-27 20 V-11 Q0 -48 27 -11 V20');
  shrub(ctx, -13, -25, 0.48, PALETTES.courtyard);
  shrub(ctx, 15, -24, 0.45, PALETTES.courtyard);
  for (const [x, y] of [[-21, -17], [-10, -20], [18, -11], [13, -19]]) oval(ctx, x, y, 4, 3, '#ac7194');
}


function drawClovers(ctx) {
  for (const [x, y, angle] of [[132, 359, -0.4], [159, 382, 0.35], [132, 389, 0.1], [554, 350, -0.16],
    [587, 373, 0.44], [568, 393, 0.05], [824, 294, -0.3], [847, 307, 0.23], [823, 320, 0.5]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    stroke(ctx, '#487a37', 2, 'M-1 3 Q-2 10 -6 15');
    oval(ctx, -5, 0, 6, 4, '#78a84b');
    oval(ctx, 0, -5, 4, 6, '#9fbe56');
    oval(ctx, 5, 1, 6, 4, '#86ad46');
    ctx.restore();
  }
}

function drawCrossing(ctx) {
  ctx.save();
  ctx.translate(401, 520);
  shape(ctx, '#756c51', 'M-68 -22 Q-29 -26 9 -24 L69 -23 L74 21 L35 26 L-67 22Z', '#907550');
  for (const [x, y, w, h, fill] of [[-66, -21, 39, 18, '#c3b597'], [-24, -24, 49, 21, '#b0aa8c'],
    [29, -23, 40, 19, '#c9bb99'], [-66, 0, 30, 20, '#b2aa8e'], [-32, 1, 43, 19, '#c6b692'],
    [14, 0, 55, 22, '#bab698']]) {
    shape(ctx, fill, `M${x} ${y + 4} l5 -4 ${w - 8} 1 3 ${h - 5} -5 3 ${-w + 7} -1Z`);
  }
  ctx.restore();
}
