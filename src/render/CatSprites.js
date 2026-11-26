/**
 * Prosedürel, çok katmanlı ve gölgelendirmeli kedi çizimleri (Saha + Portre).
 * Basit SVG veya emoji kullanmadan, her ırkın anatomisini ve desenlerini Canvas 2D ile işler.
 */

export function drawCatOnField(ctx, cat, isSelected = false) {
  const { config, level, animTime } = cat;
  const pal = config.palette;

  // Yerleştirme yaylanma ölçeği (elastic pop-in)
  let placeScale = 1;
  if (cat.placeTimer < cat.placeDuration) {
    const p = cat.placeTimer / cat.placeDuration;
    placeScale = 1 + Math.sin(p * Math.PI * 1.5) * 0.22 * (1 - p);
  }

  // Nefes alıp verme genleşmesi
  const breath = Math.sin(animTime * 2.7) * 0.028;

  // Saldırı atılma (lunge) ve geri tepme (recoil)
  let lungeOffset = 0;
  let attackSwing = 0;
  if (cat.attackTimer > 0 && cat.attackDuration > 0) {
    const a = 1 - cat.attackTimer / cat.attackDuration; // 0 -> 1
    if (a < 0.35) {
      attackSwing = a / 0.35;
      lungeOffset = attackSwing * (config.attackStyle === 'melee' ? 9 : 4.5);
    } else {
      const settle = (a - 0.35) / 0.65;
      attackSwing = 1 - settle;
      lungeOffset = (1 - settle) * (config.attackStyle === 'melee' ? 9 : 4.5) - Math.sin(settle * Math.PI) * 2.5;
    }
  }

  ctx.save();
  ctx.translate(cat.x, cat.y);

  // Seçili kedi taban halkası
  if (isSelected) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 2, 31, 0, Math.PI * 2);
    ctx.strokeStyle = '#f9e3b4';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2, 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 226, 175, 0.22)';
    ctx.fill();
    ctx.restore();
  }

  // Seviye 2 ve 3 için dokuma minder / taban rozeti
  if (level >= 2) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 2, level === 3 ? 27 : 24, 0, Math.PI * 2);
    ctx.fillStyle = level === 3 ? 'rgba(217, 152, 46, 0.26)' : 'rgba(92, 138, 88, 0.22)';
    ctx.fill();
    ctx.strokeStyle = level === 3 ? 'rgba(214, 148, 36, 0.72)' : 'rgba(72, 120, 73, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Yumuşak zemin gölgesi
  ctx.save();
  ctx.fillStyle = 'rgba(36, 22, 11, 0.26)';
  ctx.beginPath();
  ctx.ellipse(lungeOffset * 0.4, 5, 22 * placeScale, 18 * placeScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Kediyi hedefe döndür (+X ileri yön)
  ctx.rotate(cat.angle);
  ctx.translate(lungeOffset, 0);
  ctx.scale(placeScale, placeScale);

  const bodyWidthMod =
    cat.typeId === 'sarman' ? 1.13 : cat.typeId === 'siyam' ? 0.89 : 1.0;

  // 1. KUYRUK (S-eğrisi Bezier)
  drawTail(ctx, cat, pal, animTime);

  // 2. GÖVDE VE SIRTI
  drawTorso(ctx, cat, pal, bodyWidthMod, breath);

  // 3. ÖN PATİLER (Bekleme veya Saldırı Uzatması)
  drawFrontPaws(ctx, cat, pal, attackSwing);

  // 4. TASMA / FULAR VE SEVİYE AKSESUARLARI
  if (level >= 2) {
    drawCollarAndBadge(ctx, cat, pal, bodyWidthMod);
  }

  // 5. BAŞ, KULAKLAR, GÖZLER, BURUN VE BIYIKLAR
  drawHead(ctx, cat, pal, attackSwing);

  ctx.restore();
}

function drawTail(ctx, cat, pal, animTime) {
  const wagSpeed = cat.attackTimer > 0 ? 9.5 : 3.2;
  const wagAmp = cat.attackTimer > 0 ? 11 : 7.5;
  const wag1 = Math.sin(animTime * wagSpeed) * wagAmp;
  const wag2 = Math.cos(animTime * wagSpeed * 0.85 - 0.8) * (wagAmp * 1.25);

  const tailLen = cat.typeId === 'siyam' ? 28 : 25;
  const tailThick = cat.typeId === 'van' ? 7.2 : cat.typeId === 'siyam' ? 4.4 : 5.8;
  const mainColor = cat.typeId === 'siyam' ? pal.points : cat.typeId === 'van' ? pal.accentSpot : pal.coat;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dış kontur
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.bezierCurveTo(-22, wag1 * 0.6, -18 - tailLen * 0.45, wag1, -15 - tailLen, wag2);
  ctx.strokeStyle = '#3b2414';
  ctx.lineWidth = tailThick + 2.4;
  ctx.stroke();

  // Ana kuyruk kürkü
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.bezierCurveTo(-22, wag1 * 0.6, -18 - tailLen * 0.45, wag1, -15 - tailLen, wag2);
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = tailThick;
  ctx.stroke();

  // Tekir ve Sarman kuyruk halkaları
  if (cat.typeId === 'tekir' || cat.typeId === 'sarman') {
    ctx.strokeStyle = pal.stripes;
    ctx.lineWidth = tailThick * 0.82;
    ctx.setLineDash([2.6, 4.4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawTorso(ctx, cat, pal, widthMod, breath) {
  const rx = 16.5 * (1 + breath * 0.5);
  const ry = 13.8 * widthMod * (1 + breath);

  ctx.save();
  ctx.translate(-3, 0);

  const grad = ctx.createRadialGradient(2, -3, 2, 0, 0, Math.max(rx, ry) + 2);
  grad.addColorStop(0, pal.coatLight);
  grad.addColorStop(0.45, pal.coat);
  grad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // Irka özel sırt desenleri
  ctx.save();
  ctx.clip();

  if (cat.typeId === 'tekir' || cat.typeId === 'sarman') {
    ctx.strokeStyle = pal.stripes;
    ctx.lineCap = 'round';
    ctx.lineWidth = cat.typeId === 'sarman' ? 3.0 : 2.3;

    // Omurga çizgisi
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();

    // Yan kaplan şeritleri
    for (const xPos of [-9, -3, 3]) {
      ctx.beginPath();
      ctx.moveTo(xPos + 1.5, -3);
      ctx.quadraticCurveTo(xPos - 2, -ry * 0.65, xPos + 1, -ry + 1);
      ctx.moveTo(xPos + 1.5, 3);
      ctx.quadraticCurveTo(xPos - 2, ry * 0.65, xPos + 1, ry - 1);
      ctx.stroke();
    }
  } else if (cat.typeId === 'van') {
    // Van kedisinin kuyruk dibi kehribar beneği
    ctx.fillStyle = pal.accentSpot;
    ctx.beginPath();
    ctx.ellipse(-11, -3, 6.5, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'siyam') {
    // Siyam kalça gölgesi
    ctx.fillStyle = 'rgba(74, 50, 38, 0.16)';
    ctx.beginPath();
    ctx.ellipse(-10, 0, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

function drawFrontPaws(ctx, cat, pal, attackSwing) {
  const pawColor =
    cat.typeId === 'siyam' ? pal.points : cat.typeId === 'van' ? '#ffffff' : pal.coatLight;

  const style = cat.config.attackStyle;
  let leftReach = 0;
  let rightReach = 0;
  let leftSpread = -8.5;
  let rightSpread = 8.5;

  if (attackSwing > 0.02) {
    if (style === 'melee') {
      if (cat.level === 3 || cat.swipeSide > 0) {
        rightReach = attackSwing * 13;
        rightSpread = 8.5 - attackSwing * 4;
      }
      if (cat.level === 3 || cat.swipeSide < 0) {
        leftReach = attackSwing * 13;
        leftSpread = -8.5 + attackSwing * 4;
      }
    } else if (style === 'mortar') {
      leftReach = attackSwing * 9;
      rightReach = attackSwing * 9;
    } else {
      rightReach = attackSwing * 8;
    }
  }

  drawSinglePaw(ctx, 12 + leftReach, leftSpread, pawColor, leftReach > 4 && style === 'melee');
  drawSinglePaw(ctx, 12 + rightReach, rightSpread, pawColor, rightReach > 4 && style === 'melee');
}

function drawSinglePaw(ctx, x, y, fill, showClaws) {
  ctx.save();
  ctx.translate(x, y);

  if (showClaws) {
    ctx.strokeStyle = '#fff9ec';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(4, dy);
      ctx.lineTo(8.5, dy * 1.15);
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, 5.4, 4.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // Pati parmak çizgileri
  ctx.strokeStyle = 'rgba(59, 36, 20, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(2.2, -1.6);
  ctx.lineTo(4.6, -1.6);
  ctx.moveTo(2.4, 1.6);
  ctx.lineTo(4.6, 1.6);
  ctx.stroke();

  ctx.restore();
}

function drawCollarAndBadge(ctx, cat, pal, widthMod) {
  ctx.save();
  const neckY = 11.8 * widthMod;

  // Seviye 3 pelerin/fular ucu
  if (cat.level >= 3) {
    ctx.fillStyle = pal.collar;
    ctx.beginPath();
    ctx.moveTo(4, -neckY * 0.72);
    ctx.lineTo(-6, 0);
    ctx.lineTo(4, neckY * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#3b2414';
    ctx.stroke();
  }

  // Boyun tasması
  ctx.strokeStyle = pal.collar;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(3, 0, neckY * 0.86, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();

  // Altın çıngırak
  ctx.beginPath();
  ctx.arc(13.5, 0, cat.level >= 3 ? 3.3 : 2.6, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c14e';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#6e4910';
  ctx.stroke();

  ctx.restore();
}

function drawHead(ctx, cat, pal, attackSwing) {
  ctx.save();
  ctx.translate(8.5 + attackSwing * 2, 0);

  const headRx = cat.typeId === 'siyam' ? 11.2 : 11.8;
  const headRy = cat.typeId === 'sarman' ? 13.4 : cat.typeId === 'siyam' ? 11.0 : 12.4;

  // Kulak seğirme açısı
  const twitch = Math.sin(cat.earTwitchProgress * Math.PI) * 0.26;
  const leftEarRot = cat.earTwitchSide < 0 ? -twitch : 0;
  const rightEarRot = cat.earTwitchSide > 0 ? twitch : 0;

  // Kafatası ve yanak tüyleri
  const headGrad = ctx.createRadialGradient(2, -2, 1.5, 0, 0, headRy + 2);
  headGrad.addColorStop(0, pal.coatLight);
  headGrad.addColorStop(0.55, pal.coat);
  headGrad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = headGrad;
  ctx.fill();

  // Van kedisi kulak arası lekeleri / Siyam yüz maskesi / Tekir 'M' çizgileri
  ctx.save();
  ctx.clip();
  if (cat.typeId === 'siyam') {
    const maskGrad = ctx.createRadialGradient(8, 0, 1, 7, 0, 9.5);
    maskGrad.addColorStop(0, pal.points);
    maskGrad.addColorStop(0.7, pal.points);
    maskGrad.addColorStop(1, 'rgba(74, 50, 38, 0)');
    ctx.fillStyle = maskGrad;
    ctx.beginPath();
    ctx.arc(7, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'van') {
    ctx.fillStyle = pal.accentSpot;
    ctx.beginPath();
    ctx.ellipse(-2, -6.5, 4.5, 3.2, -0.2, 0, Math.PI * 2);
    ctx.ellipse(-2, 6.5, 4.5, 3.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'tekir' || cat.typeId === 'sarman') {
    ctx.strokeStyle = pal.stripes;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(2, 0);
    ctx.moveTo(-4, -3.5);
    ctx.lineTo(1.5, -2.3);
    ctx.moveTo(-4, 3.5);
    ctx.lineTo(1.5, 2.3);
    ctx.stroke();
  }
  ctx.restore();

  // Baş dış konturu
  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.55;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // Kulaklar (sol = -Y, sağ = +Y)
  const earColor = cat.typeId === 'siyam' ? pal.points : pal.coat;
  drawEar(ctx, -1, -headRy * 0.74, -1, earColor, leftEarRot - attackSwing * 0.16);
  drawEar(ctx, -1, headRy * 0.74, 1, earColor, rightEarRot + attackSwing * 0.16);

  // Gözler (Heterokromi Van kedisinde sol mavi, sağ kehribar)
  const leftEyeColor = cat.typeId === 'van' ? pal.eyeLeft : pal.eyes;
  const rightEyeColor = cat.typeId === 'van' ? pal.eyeRight : pal.eyes;
  const isBlinking = cat.blinkTimer > 0;

  drawFelineEye(ctx, 4.8, -4.6, leftEyeColor, isBlinking, attackSwing > 0.2);
  drawFelineEye(ctx, 4.8, 4.6, rightEyeColor, isBlinking, attackSwing > 0.2);

  // Minik pembe/kahve burun
  ctx.fillStyle = pal.nose;
  ctx.beginPath();
  ctx.moveTo(headRx - 0.5, 0);
  ctx.lineTo(headRx - 3.2, -2.1);
  ctx.lineTo(headRx - 3.2, 2.1);
  ctx.closePath();
  ctx.fill();

  // İnce bıyıklar
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.82)';
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(headRx - 3, side * 4.5);
    ctx.lineTo(headRx + 1.5, side * 11.5);
    ctx.moveTo(headRx - 4, side * 5.2);
    ctx.lineTo(headRx - 1, side * 12.8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEar(ctx, x, y, side, outerColor, extraRot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side * 0.28 + extraRot);

  // Dış kulak kepçesi
  ctx.beginPath();
  ctx.moveTo(-4.5, 0);
  ctx.quadraticCurveTo(-1, side * 9.5, 5.5, side * 8.2);
  ctx.quadraticCurveTo(5.2, side * 1.5, 3.8, -side * 1.5);
  ctx.closePath();
  ctx.fillStyle = outerColor;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // İç kulak pembe oyuğu
  ctx.beginPath();
  ctx.moveTo(-1.8, side * 1.1);
  ctx.quadraticCurveTo(0.2, side * 6.5, 3.8, side * 6.2);
  ctx.quadraticCurveTo(3.5, side * 2.2, 2.2, side * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#e8a59e';
  ctx.fill();

  ctx.restore();
}

function drawFelineEye(ctx, x, y, irisColor, isBlinking, focused) {
  ctx.save();
  ctx.translate(x, y);

  if (isBlinking) {
    ctx.strokeStyle = '#341e10';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // İris
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.7, 3.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = irisColor;
  ctx.fill();
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = '#29170b';
  ctx.stroke();

  // Göz bebeği
  ctx.beginPath();
  ctx.ellipse(0.3, 0, focused ? 1.55 : 1.05, 2.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1d120a';
  ctx.fill();

  // Işık yansıması
  ctx.beginPath();
  ctx.arc(-0.7, -0.9, 0.85, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
}

/**
 * Yan paneldeki mağaza ve kedi detay ekranları için önden bakan illüstratif kedi portresi çizer.
 */
export function drawCatPortrait(ctx, typeConfig, level = 1, cssW = 54, cssH = 54) {
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (ctx.canvas.width !== targetW || ctx.canvas.height !== targetH) {
    ctx.canvas.width = targetW;
    ctx.canvas.height = targetH;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const pal = typeConfig.palette;
  const cx = cssW / 2;
  const cy = cssH / 2 + 4;
  const s = cssW / 56;

  // Sıcak madalyon arka planı
  const bg = ctx.createRadialGradient(cx, cy - 6 * s, 4 * s, cx, cy, 28 * s);
  bg.addColorStop(0, '#fcf6e9');
  bg.addColorStop(1, '#e8d5b5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Omuz/göğüs
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 11, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = pal.coat;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // Seviye tasması
  if (level >= 2) {
    ctx.strokeStyle = pal.collar;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 9, 11, 0.2, Math.PI - 0.2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 20, 3.1, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c14e';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#6e4910';
    ctx.stroke();
  }

  // Kulaklar
  const earFill = typeConfig.id === 'siyam' ? pal.points : pal.coat;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -11);
    ctx.lineTo(side * 16, -22);
    ctx.lineTo(side * 17, -4);
    ctx.closePath();
    ctx.fillStyle = earFill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#3b2414';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(side * 8, -11);
    ctx.lineTo(side * 14.2, -18.5);
    ctx.lineTo(side * 14.5, -6.5);
    ctx.closePath();
    ctx.fillStyle = '#e8a59e';
    ctx.fill();
  }

  // Yüz
  const headRx = typeConfig.id === 'sarman' ? 17.5 : typeConfig.id === 'siyam' ? 14.5 : 16;
  const headRy = 14.2;
  const faceGrad = ctx.createRadialGradient(0, -3, 2, 0, 0, headRx);
  faceGrad.addColorStop(0, pal.coatLight);
  faceGrad.addColorStop(0.65, pal.coat);
  faceGrad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, -2, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Yüz lekeleri
  ctx.save();
  ctx.clip();
  if (typeConfig.id === 'siyam') {
    const mask = ctx.createRadialGradient(0, 1, 1, 0, 1, 11);
    mask.addColorStop(0, pal.points);
    mask.addColorStop(0.72, pal.points);
    mask.addColorStop(1, 'rgba(74, 50, 38, 0)');
    ctx.fillStyle = mask;
    ctx.beginPath();
    ctx.arc(0, 1, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (typeConfig.id === 'tekir' || typeConfig.id === 'sarman') {
    ctx.strokeStyle = pal.stripes;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.5, -8.5);
    ctx.lineTo(-2.2, -12.5);
    ctx.lineTo(0, -9.2);
    ctx.lineTo(2.2, -12.5);
    ctx.lineTo(4.5, -8.5);
    ctx.stroke();
  } else if (typeConfig.id === 'van') {
    ctx.fillStyle = pal.accentSpot;
    ctx.beginPath();
    ctx.ellipse(-7, -12, 5.5, 4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(7, -12, 5.5, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, -2, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3b2414';
  ctx.stroke();

  // Gözler
  const eyeL = typeConfig.id === 'van' ? pal.eyeLeft : pal.eyes;
  const eyeR = typeConfig.id === 'van' ? pal.eyeRight : pal.eyes;
  drawPortraitEye(ctx, -6.4, -2.5, eyeL);
  drawPortraitEye(ctx, 6.4, -2.5, eyeR);

  // Burun & sevimli kedi ağzı
  ctx.fillStyle = pal.nose;
  ctx.beginPath();
  ctx.moveTo(0, 4.2);
  ctx.lineTo(-2.7, 1.6);
  ctx.lineTo(2.7, 1.6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = typeConfig.id === 'siyam' ? '#f5e7d0' : '#4a2e1b';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4.2);
  ctx.quadraticCurveTo(-2.5, 7.2, -5, 5.6);
  ctx.moveTo(0, 4.2);
  ctx.quadraticCurveTo(2.5, 7.2, 5, 5.6);
  ctx.stroke();

  // Bıyıklar
  ctx.strokeStyle = 'rgba(255, 250, 242, 0.85)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, 2.5);
    ctx.lineTo(side * 19, 0.5);
    ctx.moveTo(side * 8, 5);
    ctx.lineTo(side * 18.5, 5.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPortraitEye(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6, 3.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#241409';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0.2, 1.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1a0e06';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-1.1, -1.2, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}
