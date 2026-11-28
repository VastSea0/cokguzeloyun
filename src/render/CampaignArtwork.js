import { CAT_TYPES } from '../data/cats.js';
import { drawGardenCat } from './GardenCats.js';
import { oval, shape, shrub, stroke } from './GardenScene.js';

const AUTUMN_HEDGE = { leaf: '#b95629', leafLight: '#e88630', leafShine: '#ffbd50' };
const COURTYARD_HEDGE = { leaf: '#285e42', leafLight: '#408e55', leafShine: '#89c764' };

export function drawTitleGarden(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#edc88a';
  ctx.fillRect(0, 0, 960, 640);

  oval(ctx, 797, 137, 68, 68, '#f8df9a');
  shape(ctx, '#edd6a3', 'M0 86 Q43 57 91 74 Q113 47 170 56 Q240 55 266 81 Q256 94 216 95 L0 103Z');
  shape(ctx, '#f5dda6', 'M376 128 Q406 103 448 115 Q473 85 518 105 Q538 104 568 126 Q541 144 488 138Z');
  shape(ctx, '#87a553', 'M0 226 Q150 121 310 201 T590 200 Q783 118 960 239 V640 H0Z');
  shape(ctx, '#9ab75a', 'M0 307 Q114 258 255 270 Q419 301 496 233 Q646 148 779 258 Q856 291 960 255 V640 H0Z');
  shape(ctx, '#6ca148', 'M0 365 Q176 292 396 345 Q578 372 722 321 Q885 285 960 335 V640 H0Z');
  shape(ctx, '#618d3d', 'M0 480 Q195 403 377 456 Q574 526 717 465 T960 457 V640 H0Z');

  shrub(ctx, 508, 302, 0.9);
  shrub(ctx, 579, 293, 1.04);
  shrub(ctx, 630, 281, 0.84);
  shrub(ctx, 937, 328, 1.65);
  shape(ctx, '#94724a', 'M442 640 Q520 499 649 467 Q765 429 821 386 L867 388 Q829 448 759 495 Q692 538 687 640Z');
  shape(ctx, '#cfaa72', 'M461 640 Q524 510 655 479 Q772 442 826 390 L849 391 Q815 441 747 487 Q672 545 668 640Z');
  stroke(ctx, '#e4bc81', 4, 'M477 612 Q550 523 595 514 M708 501 Q726 487 751 473');

  drawShed(ctx, 809, 312, 1.68);
  drawTitleTree(ctx);
  oval(ctx, 632, 506, 105, 23, '#4e7335');
  oval(ctx, 788, 466, 71, 17, '#5f773a');
  drawTitleCat(ctx, 'tekir', 634, 466, 2.6, 0);
  drawTitleCat(ctx, 'siyam', 779, 436, 1.9, Math.PI);

  shrub(ctx, 89, 608, 2.5);
  shrub(ctx, 889, 649, 2.45);
  shrub(ctx, 958, 599, 1.78);
  for (const [x, y, s] of [[427, 550, 0.9], [732, 551, 0.82], [757, 530, 0.58], [885, 521, 1.25],
    [474, 457, 0.75], [555, 399, 0.55], [493, 582, 0.7], [863, 451, 0.75], [909, 430, 0.5]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    stroke(ctx, '#3e723c', 3.5, 'M-11 5 Q-12 -5 -20 -8 M-2 6 Q-3 -13 -10 -14 M5 7 Q10 -9 16 -10 M9 9 Q20 2 24 3');
    ctx.restore();
  }
  for (const [x, y] of [[400, 530], [421, 530], [734, 549], [816, 533], [869, 520], [876, 539], [914, 438]]) {
    oval(ctx, x, y, 3.1, 2.5, '#f5d783');
    oval(ctx, x + 2, y + 3, 2.7, 2.1, '#fff1bf');
  }
}

function drawTitleTree(ctx) {
  shape(ctx, '#486d3d', 'M860 282 Q883 260 953 269 L960 369 Q941 396 855 367Z');
  shape(ctx, '#8c5837', 'M894 366 Q916 318 903 240 L877 194 L894 175 L930 221 Q941 178 954 171 L960 190 V361 Q944 372 925 382 L915 373Z', '#62412e', 4);
  stroke(ctx, '#b07b49', 4, 'M926 350 Q935 269 930 246 M910 248 Q903 222 887 197');
  shrub(ctx, 868, 183, 1.55);
  shrub(ctx, 942, 174, 1.72);
  shrub(ctx, 939, 107, 1.58);
  for (const [x, y] of [[851, 157], [901, 166], [946, 128], [930, 187], [889, 192]]) oval(ctx, x, y, 5, 5.5, '#c67748');
}

function drawTitleCat(ctx, id, x, y, scale, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawGardenCat(ctx, { typeId: id, config: CAT_TYPES[id], angle, level: 1 });
  ctx.restore();
}

export function drawCampaignChart(ctx, points) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#649839';
  ctx.fillRect(0, 0, 760, 480);
  shape(ctx, '#80b83e', 'M0 95 Q70 54 149 70 Q238 41 333 65 Q368 83 373 137 Q392 200 355 242 Q331 290 346 381 Q356 430 317 480 H0Z');
  shape(ctx, '#9acd51', 'M0 182 Q63 126 133 141 Q224 102 301 134 Q339 159 325 203 Q295 247 325 315 Q326 357 280 375 Q212 392 161 413 Q62 455 0 424Z');
  shape(ctx, '#60a258', 'M331 72 Q392 35 476 61 Q541 78 584 136 Q598 165 567 219 Q539 273 571 317 Q592 379 567 480 H308 Q337 431 329 386 Q308 319 337 263 Q360 208 332 155Q312 109 331 72Z');
  shape(ctx, '#81b963', 'M358 137 Q419 100 477 133 T550 213 Q530 277 551 317 Q557 375 506 397 Q438 422 371 381 Q344 359 362 294 Q392 225 358 137Z');
  shape(ctx, '#dc9438', 'M516 0 H760 V480 H545 Q557 421 550 372 Q542 311 564 280 Q591 224 556 180 Q514 121 530 79Z');
  shape(ctx, '#efb84e', 'M561 81 Q611 51 682 64 Q744 50 760 84 V347 Q717 390 673 368 Q615 407 581 375 Q558 347 588 303 Q609 248 575 198 Q549 161 561 81Z');

  const brook = new Path2D('M334 -12 C298 71 347 121 365 156 S349 224 330 263 S352 334 328 388 S293 455 321 492');
  for (const [color, width] of [['#63904c', 35], ['#3b7276', 27], ['#56b4cd', 22]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(brook);
  }
  stroke(ctx, '#b4eced', 2, 'M331 49 q-3 15 2 22 M349 124 l7 13 M363 187 q-2 11 -10 24 M330 272 q-2 12 2 20 M336 341 l-2 15 M319 398 l-8 14 M306 453 l1 12');

  const lawnTufts = ['#578d34', '#70a534', '#4d8b49', '#c78e36'];
  for (let i = 0; i < 86; i++) {
    const x = (i * 137 + 19) % 740 + 10;
    const y = (i * 73 + 27) % 388 + 57;
    if (Math.abs(x - 337) < 25) continue;
    const color = lawnTufts[x < 330 ? i % 2 : x < 560 ? 2 : 3];
    stroke(ctx, color, 1.2, `M${x} ${y} q-2 -5 -5 -6 m5 6 q0 -7 4 -9 m-2 9 q3 -4 6 -4`);
    if (i % 4 === 0) oval(ctx, x + 8, y - 3, 2, 2, x > 570 ? '#ffe38b' : '#f7edb0');
  }

  const trail = new Path2D();
  points.forEach(({ x, y }, i) => {
    const px = x * 760;
    const py = y * 480;
    if (!i) {
      trail.moveTo(px, py);
      return;
    }
    const previous = points[i - 1];
    const dx = (x - previous.x) * 760 * .64;
    trail.bezierCurveTo(previous.x * 760 + dx, previous.y * 480, px - dx, py, px, py);
  });
  for (const [color, width] of [['#84613c', 15], ['#c69250', 12], ['#ffe3a3', 8]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(trail);
  }
  ctx.setLineDash([2, 14]);
  ctx.strokeStyle = '#c89557';
  ctx.lineWidth = 1.6;
  ctx.stroke(trail);
  ctx.setLineDash([]);

  drawChartPond(ctx, 67, 143);
  ctx.save();
  ctx.translate(225, 258);
  ctx.scale(1.38, 1.18);
  drawChartPond(ctx, 0, 0);
  ctx.restore();
  drawShed(ctx, 52, 296, .76);
  drawChartBeds(ctx, 110, 389);
  drawChartGreenhouse(ctx, 190, 83);
  drawChartBridge(ctx, 346, 242, .49);
  drawChartBridge(ctx, 329, 58, -.2);
  drawChartWell(ctx, 462, 277);
  drawChartStoneWall(ctx, 398, 111);
  drawChartStoneWall(ctx, 394, 398);
  drawShed(ctx, 693, 93, 1.15, true);
  drawChartBeds(ctx, 666, 406, true);

  for (const [x, y, size] of [[7, 87, 1.2],[42, 83, .82],[82, 83, .64],[11, 213, .68],[38, 203, .74],
    [92, 195, .43],[124, 145, .56],[278, 84, .69],[302, 95, .54],[269, 221, .62],
    [6, 427, 1.08],[48, 453, 1.42],[89, 461, 1.1],[148, 452, .77],[184, 463, 1.02],[224, 455, .88],
    [258, 433, .92],[282, 446, .76],[257, 335, .55],[187, 347, .48]]) shrub(ctx, x, y, size);
  for (const [x, y, size] of [[359, 87,.66],[452, 76,.76],[487, 85,.72],[520, 76,1],[411, 187,.57],
    [464, 181,.68],[490, 167,.68],[362, 307,.49],[438, 350,.66],[468, 361,.63],
    [497, 416,.89],[533, 421,1.1],[467, 451,1.27],[405, 465,.95],[364, 446,.72],[539, 330,.55]]) {
    shrub(ctx, x, y, size, COURTYARD_HEDGE);
  }
  for (const [x, y, size] of [[554, 81,.81],[582, 86,.85],[617, 75,.56],[747, 78,1.05],[740, 213,.93],
    [730, 248,.67],[687, 272,.58],[704, 288,.52],[573, 375,.87],[610, 388,.73],[620, 335,.5],
    [591, 458,1.25],[627, 467,.82],[707, 449,.9],[735, 429,1.17],[750, 386,.81]]) {
    shrub(ctx, x, y, size, AUTUMN_HEDGE);
  }

  drawChartSign(ctx, 139, 'Ön Bahçe');
  drawChartSign(ctx, 410, 'Alacakaranlık Avlu');
  drawChartSign(ctx, 642, 'Sonbahar Bağı');
}

function drawChartSign(ctx, x, label) {
  ctx.save();
  ctx.translate(x, 31);
  ctx.font = 'bold 18px Georgia, serif';
  const w = ctx.measureText(label).width / 2 + 14;
  shape(ctx, '#80633b', `M${-w} -7 H${w} l5 21 H${-w - 4}Z`);
  shape(ctx, '#ffe4a2', `M${-w} -12 H${w} l4 22 H${-w - 4}Z`, '#775234', 2);
  ctx.fillStyle = '#51351f';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 5);
  ctx.restore();
}

function drawChartBridge(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  shape(ctx, '#bc7e43', 'M-24 -8 Q0 -14 24 -8 V8 Q0 1 -24 8Z', '#674a31', 2);
  stroke(ctx, '#f3bf7b', 2, 'M-22 -7 Q0 -13 22 -7 M-22 3 Q0 -3 22 3 M-16 -7 v9 M-8 -8 v8 M0 -9 v8 M8 -8 v8 M16 -7 v9');
  ctx.restore();
}

function drawChartGreenhouse(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  oval(ctx, 0, 28, 47, 11, '#719b48');
  shape(ctx, '#62a69b', 'M-35 26 V2 L-14 -23 L5 -19 L35 0 V25Z', '#52694c', 2.5);
  shape(ctx, '#c4e5c4', 'M-35 2 L-14 -23 L18 -24 L36 0 L4 3 L-14 -15Z', '#546d52', 2.5);
  shape(ctx, '#88c4b3', 'M4 3 L36 0 V24 L4 26Z', '#556f54', 2);
  stroke(ctx, '#ebf1d2', 2, 'M-25 1 V24 M-15 -13 V24 M-5 1 V24 M15 3 V24 M27 1 V24 M9 -22 L26 0 M-3 -22 L14 1');
  ctx.restore();
}

function drawChartBeds(ctx, x, y, autumn = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.17);
  for (let row = 0; row < 3; row++) {
    const top = row * 10;
    stroke(ctx, '#866442', 8, `M-31 ${top} Q0 ${top - 3} 31 ${top}`);
    for (let col = 0; col < 6; col++) {
      const left = col * 10 - 25;
      oval(ctx, left, top - 2, 3.6, 2.4, autumn ? '#ea8426' : '#4d8a38');
      oval(ctx, left + 1, top - 3.5, 2.1, 1.4, autumn ? '#ffca63' : '#a3cd58');
    }
  }
  ctx.restore();
}

function drawChartStoneWall(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  shape(ctx, '#9c9d7f', 'M-38 -3 Q-10 -12 32 -6 L40 3 Q4 -3 -37 8Z', '#69775b', 2);
  stroke(ctx, '#c3bea1', 2, 'M-35 0 Q-8 -9 31 -3');
  stroke(ctx, '#728069', 1.4, 'M-21 -6 v10 M-5 -8 v8 M13 -8 v7 M27 -7 v7');
  ctx.restore();
}

function drawShed(ctx, x, y, scale, autumn = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  oval(ctx, 0, 36, 57, 13, '#74783f');
  shape(ctx, '#b37950', 'M-43 -9 L-35 36 Q-15 41 43 34 L43 -9Z', '#664338', 3);
  stroke(ctx, '#83522f', 2, 'M-43 1 H41 M-39 13 H42 M-38 26 H42');
  shape(ctx, autumn ? '#b15f37' : '#7f984e', 'M-55 -11 L-17 -42 L32 -38 L55 -11 L35 -3 L-40 -3Z', '#4c5437', 3);
  stroke(ctx, autumn ? '#e39c59' : '#b3bb64', 2, 'M-43 -15 L-12 -33 L29 -30 M13 -32 L30 -10 M-18 -28 L-29 -10');
  shape(ctx, '#523b2e', 'M-17 34 V13 Q-17 4 -3 4 Q11 5 10 13 V34Z', '#624438');
  shape(ctx, '#e2c57d', 'M18 8 L34 8 L34 21 L18 21Z', '#725136', 2);
  stroke(ctx, '#a77f45', 1.4, 'M25 9 v12 M18 15 h15');
  ctx.restore();
}

function drawChartPond(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  shape(ctx, '#62b8ce', 'M-26 3 Q-28 -11 -12 -12 Q-1 -17 5 -10 Q20 -13 24 -4 Q32 7 14 10 Q5 19 -6 13 Q-25 17 -26 3Z', '#43848a', 2);
  stroke(ctx, '#b3e5e5', 1.4, 'M-18 2 q5 -3 10 -2 M4 6 q6 1 12 -3');
  ctx.restore();
}

function drawChartWell(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  shape(ctx, '#858977', 'M-17 -1 Q0 -13 16 -1 L16 11 Q5 22 -16 12Z', '#596452', 2);
  oval(ctx, 0, -1, 13, 5, '#64b0bc');
  stroke(ctx, '#805d42', 3, 'M-13 -2 v-17 q13 -7 26 0 v17');
  shape(ctx, '#9d784e', 'M-18 -18 L-9 -28 L11 -28 L18 -18Z', '#745639');
  ctx.restore();
}
