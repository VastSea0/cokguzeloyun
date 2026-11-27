/**
 * 8 kedi ırkının saha üstü ve portre prosedürel çizimleri:
 * Havadan zıplayarak iniş (hop & squash-stretch), saldırı öncesi gerilme/atılma,
 * ırka özel illüstratif aksesuarlar (papyon, fular, hazır yün yumağı, statik kıvılcım,
 * dönen destek taç yaprakları) ve okunaklı seviye yıldız rozetleri içerir.
 */

export function drawCatOnField(ctx, cat, isSelected = false) {
  const { config, level, animTime } = cat;
  const pal = config.palette;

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

  const breath = Math.sin(animTime * 2.7) * 0.028;

  // Saldırı kasılarak atılma (squash & stretch) ve geri tepme
  let lungeOffset = 0;
  let attackSwing = 0;
  let atkStretchX = 1;
  let atkSquashY = 1;
  if (cat.attackTimer > 0 && cat.attackDuration > 0) {
    const a = Math.max(0, Math.min(1, 1 - cat.attackTimer / cat.attackDuration));
    if (a < 0.18) {
      const windup = a / 0.18;
      lungeOffset = -windup * 2.5;
      atkStretchX = 1 - windup * 0.08;
      atkSquashY = 1 + windup * 0.07;
    } else if (a < 0.48) {
      attackSwing = (a - 0.18) / 0.3;
      lungeOffset = attackSwing * (config.attackStyle === 'melee' ? 10.5 : 5.2);
      atkStretchX = 1 + attackSwing * 0.12;
      atkSquashY = 1 - attackSwing * 0.08;
    } else {
      const settle = (a - 0.48) / 0.52;
      attackSwing = 1 - settle;
      lungeOffset =
        (1 - settle) * (config.attackStyle === 'melee' ? 10.5 : 5.2) -
        Math.sin(settle * Math.PI) * 2.4;
      atkStretchX = 1 + (1 - settle) * 0.05;
      atkSquashY = 1 - (1 - settle) * 0.04;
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
    lungeOffset * 0.4,
    5,
    21.5 * placeScaleX * shadowShrink,
    17.5 * placeScaleY * shadowShrink,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Dönüşümlü ve esneyen kedi gövdesi
  ctx.save();
  ctx.translate(0, dropOffsetY);
  ctx.rotate(cat.angle);
  ctx.translate(lungeOffset, 0);
  ctx.scale(placeScaleX * atkStretchX, placeScaleY * atkSquashY);

  const bodyWidthMod =
    cat.typeId === 'sarman' || cat.typeId === 'boz'
      ? 1.12
      : cat.typeId === 'siyam' || cat.typeId === 'smokin'
      ? 0.9
      : 1.0;

  drawTail(ctx, cat, pal, animTime);
  drawTorso(ctx, cat, pal, bodyWidthMod, breath);
  drawFrontPaws(ctx, cat, pal, attackSwing);
  drawBreedSignatureProp(ctx, cat, attackSwing, animTime);

  if (level >= 2) {
    drawCollarAndBadge(ctx, cat, pal, bodyWidthMod);
  }

  drawHead(ctx, cat, pal, attackSwing, animTime);
  ctx.restore();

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

function drawBreedSignatureProp(ctx, cat, attackSwing, animTime) {
  if (cat.typeId === 'siyam' && attackSwing < 0.25) {
    // Ön patilerin arasında atışa hazır minik yün yumağı
    ctx.save();
    ctx.translate(16.5, 3.5);
    ctx.fillStyle = '#2f7c79';
    ctx.strokeStyle = '#241409';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (cat.typeId === 'boz' && cat.level >= 3) {
    // Boz Duman'ın sırtında titreşen statik mavi kıvılcım
    const sparkAlpha = 0.45 + Math.sin(animTime * 11) * 0.35;
    ctx.save();
    ctx.strokeStyle = `rgba(130, 224, 255, ${sparkAlpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(0, -16);
    ctx.lineTo(3, -12.5);
    ctx.stroke();
    ctx.restore();
  } else if (cat.typeId === 'calico' && cat.level >= 2) {
    // Calico'nun yanında minik nane yaprağı kesesi
    ctx.save();
    ctx.translate(-3, 13);
    ctx.fillStyle = '#4eb866';
    ctx.strokeStyle = '#1d4d28';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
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

function drawTail(ctx, cat, pal, animTime) {
  const wagSpeed = cat.attackTimer > 0 ? 10 : 3.3;
  const wagAmp = cat.attackTimer > 0 ? 11.5 : 7.8;
  const wag1 = Math.sin(animTime * wagSpeed) * wagAmp;
  const wag2 = Math.cos(animTime * wagSpeed * 0.85 - 0.8) * (wagAmp * 1.25);

  const tailLen = cat.typeId === 'siyam' ? 28 : 24;
  const tailThick =
    cat.typeId === 'ankara' || cat.typeId === 'van' || cat.typeId === 'boz'
      ? 7.6
      : cat.typeId === 'siyam'
      ? 4.4
      : 5.8;

  let mainColor = pal.coat;
  if (cat.typeId === 'siyam') mainColor = pal.points;
  else if (cat.typeId === 'van') mainColor = pal.accentSpot;
  else if (cat.typeId === 'calico') mainColor = pal.patchDark;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.bezierCurveTo(-22, wag1 * 0.6, -18 - tailLen * 0.45, wag1, -15 - tailLen, wag2);
  ctx.strokeStyle = '#2d1b0e';
  ctx.lineWidth = tailThick + 2.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.bezierCurveTo(-22, wag1 * 0.6, -18 - tailLen * 0.45, wag1, -15 - tailLen, wag2);
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = tailThick;
  ctx.stroke();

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
  grad.addColorStop(0.5, pal.coat);
  grad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  if (cat.typeId === 'tekir' || cat.typeId === 'sarman') {
    ctx.strokeStyle = pal.stripes;
    ctx.lineCap = 'round';
    ctx.lineWidth = cat.typeId === 'sarman' ? 3.0 : 2.3;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();

    for (const xPos of [-9, -3, 3]) {
      ctx.beginPath();
      ctx.moveTo(xPos + 1.5, -3);
      ctx.quadraticCurveTo(xPos - 2, -ry * 0.65, xPos + 1, -ry + 1);
      ctx.moveTo(xPos + 1.5, 3);
      ctx.quadraticCurveTo(xPos - 2, ry * 0.65, xPos + 1, ry - 1);
      ctx.stroke();
    }
  } else if (cat.typeId === 'smokin') {
    ctx.fillStyle = pal.bib;
    ctx.beginPath();
    ctx.ellipse(11, 0, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'van') {
    ctx.fillStyle = pal.accentSpot;
    ctx.beginPath();
    ctx.ellipse(-11, -3, 6.5, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'calico') {
    ctx.fillStyle = pal.patchOrange;
    ctx.beginPath();
    ctx.ellipse(-4, -7.5, 8.5, 6.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.patchDark;
    ctx.beginPath();
    ctx.ellipse(-7, 6.5, 7.8, 5.8, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'ankara') {
    ctx.strokeStyle = 'rgba(210, 206, 195, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(5, 0, 10.5, -1.1, 1.1);
    ctx.stroke();
  } else if (cat.typeId === 'boz') {
    ctx.fillStyle = 'rgba(200, 218, 240, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-2, -3, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();
  ctx.restore();
}

function drawFrontPaws(ctx, cat, pal, attackSwing) {
  let pawColor = pal.coatLight;
  if (cat.typeId === 'siyam') pawColor = pal.points;
  else if (cat.typeId === 'smokin') pawColor = pal.bib;
  else if (cat.typeId === 'van' || cat.typeId === 'ankara' || cat.typeId === 'calico')
    pawColor = '#ffffff';

  const style = cat.config.attackStyle;
  let leftReach = 0;
  let rightReach = 0;
  let leftSpread = -8.5;
  let rightSpread = 8.5;

  if (attackSwing > 0.02) {
    if (style === 'melee') {
      if (cat.level >= 3 || cat.swipeSide > 0) {
        rightReach = attackSwing * 14;
        rightSpread = 8.5 - attackSwing * 4.5;
      }
      if (cat.level >= 3 || cat.swipeSide < 0) {
        leftReach = attackSwing * 14;
        leftSpread = -8.5 + attackSwing * 4.5;
      }
    } else if (style === 'mortar' || style === 'support' || style === 'chain') {
      leftReach = attackSwing * 9;
      rightReach = attackSwing * 9;
    } else {
      rightReach = attackSwing * 8.5;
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
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(4, dy);
      ctx.lineTo(9, dy * 1.18);
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, 5.4, 4.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();
  ctx.restore();
}

function drawCollarAndBadge(ctx, cat, pal, widthMod) {
  ctx.save();
  const neckY = 11.8 * widthMod;
  const capeColor = cat.level === 4 && cat.specBranch === 'B' ? '#2c88b8' : pal.collar;

  if (cat.level >= 3) {
    ctx.fillStyle = capeColor;
    ctx.beginPath();
    ctx.moveTo(4, -neckY * 0.75);
    ctx.lineTo(cat.level === 4 ? -10 : -6.5, 0);
    ctx.lineTo(4, neckY * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#2d1b0e';
    ctx.stroke();
  }

  ctx.strokeStyle = capeColor;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(3, 0, neckY * 0.86, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();

  if (cat.typeId === 'smokin') {
    // Smokin kedisine şık papyon detayı
    ctx.fillStyle = '#c93b2b';
    ctx.strokeStyle = '#2b130b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(13.5, 0);
    ctx.lineTo(11, -4);
    ctx.lineTo(15.5, -3.2);
    ctx.closePath();
    ctx.moveTo(13.5, 0);
    ctx.lineTo(11, 4);
    ctx.lineTo(15.5, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(13.5, 0, cat.level >= 3 ? 3.3 : 2.6, 0, Math.PI * 2);
  ctx.fillStyle = '#f5c84c';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#6e4910';
  ctx.stroke();

  ctx.restore();
}

function drawHead(ctx, cat, pal, attackSwing) {
  ctx.save();
  ctx.translate(8.5 + attackSwing * 2.2, 0);

  const headRx = cat.typeId === 'siyam' ? 11.2 : 11.8;
  const headRy =
    cat.typeId === 'sarman' || cat.typeId === 'boz'
      ? 13.4
      : cat.typeId === 'siyam'
      ? 11.0
      : 12.4;

  const twitch = Math.sin(cat.earTwitchProgress * Math.PI) * 0.28;
  const leftEarRot = cat.earTwitchSide < 0 ? -twitch : 0;
  const rightEarRot = cat.earTwitchSide > 0 ? twitch : 0;

  const headGrad = ctx.createRadialGradient(2, -2, 1.5, 0, 0, headRy + 2);
  headGrad.addColorStop(0, pal.coatLight);
  headGrad.addColorStop(0.55, pal.coat);
  headGrad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = headGrad;
  ctx.fill();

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
  } else if (cat.typeId === 'smokin') {
    ctx.fillStyle = pal.bib;
    ctx.beginPath();
    ctx.ellipse(9.2, 0, 5.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'van') {
    ctx.fillStyle = pal.accentSpot;
    ctx.beginPath();
    ctx.ellipse(-2, -6.5, 4.5, 3.2, -0.2, 0, Math.PI * 2);
    ctx.ellipse(-2, 6.5, 4.5, 3.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat.typeId === 'calico') {
    ctx.fillStyle = pal.patchOrange;
    ctx.beginPath();
    ctx.ellipse(-1, -7, 6.5, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.patchDark;
    ctx.beginPath();
    ctx.ellipse(-2, 7.2, 6, 4.8, 0.2, 0, Math.PI * 2);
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

  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.55;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();

  const leftEarColor =
    cat.typeId === 'siyam'
      ? pal.points
      : cat.typeId === 'calico'
      ? pal.patchOrange
      : pal.coat;
  const rightEarColor =
    cat.typeId === 'siyam'
      ? pal.points
      : cat.typeId === 'calico'
      ? pal.patchDark
      : pal.coat;

  drawEar(ctx, -1, -headRy * 0.74, -1, leftEarColor, leftEarRot - attackSwing * 0.18);
  drawEar(ctx, -1, headRy * 0.74, 1, rightEarColor, rightEarRot + attackSwing * 0.18);

  if (cat.level === 4) {
    drawMiniStar(ctx, 0.5, 0, 3.8, cat.specBranch === 'B' ? '#63d2ff' : '#ffd25a');
  }

  const leftEyeColor = cat.typeId === 'van' ? pal.eyeLeft : pal.eyes;
  const rightEyeColor = cat.typeId === 'van' ? pal.eyeRight : pal.eyes;
  const isBlinking = cat.blinkTimer > 0;

  drawFelineEye(ctx, 4.8, -4.6, leftEyeColor, isBlinking, attackSwing > 0.18);
  drawFelineEye(ctx, 4.8, 4.6, rightEyeColor, isBlinking, attackSwing > 0.18);

  ctx.fillStyle = pal.nose;
  ctx.beginPath();
  ctx.moveTo(headRx - 0.5, 0);
  ctx.lineTo(headRx - 3.2, -2.1);
  ctx.lineTo(headRx - 3.2, 2.1);
  ctx.closePath();
  ctx.fill();

  const whiskerSpread = attackSwing * 1.4;
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.85)';
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(headRx - 3, side * 4.5);
    ctx.lineTo(headRx + 1.8 + whiskerSpread, side * (11.5 + whiskerSpread * 0.6));
    ctx.moveTo(headRx - 4, side * 5.2);
    ctx.lineTo(headRx - 0.8 + whiskerSpread, side * (12.8 + whiskerSpread * 0.6));
    ctx.stroke();
  }

  ctx.restore();
}

function drawEar(ctx, x, y, side, outerColor, extraRot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side * 0.28 + extraRot);

  ctx.beginPath();
  ctx.moveTo(-4.5, 0);
  ctx.quadraticCurveTo(-1, side * 9.5, 5.5, side * 8.2);
  ctx.quadraticCurveTo(5.2, side * 1.5, 3.8, -side * 1.5);
  ctx.closePath();
  ctx.fillStyle = outerColor;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();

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

  ctx.beginPath();
  ctx.ellipse(0, 0, 2.7, 3.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = irisColor;
  ctx.fill();
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = '#29170b';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0.3, 0, focused ? 0.85 : 1.18, 2.25, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1d120a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-0.7, -0.9, 0.88, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
}

/**
 * Yan panel mağaza ve detay kartları için önden bakan illüstratif kedi portresi.
 */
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

  const pal = typeConfig.palette;
  const cx = cssW / 2;
  const cy = cssH / 2 + 4;
  const s = cssW / 56;

  const bg = ctx.createRadialGradient(cx, cy - 6 * s, 4 * s, cx, cy, 28 * s);
  bg.addColorStop(0, '#fcf6e9');
  bg.addColorStop(1, '#e6d2b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  // Portre arka planında ince dairesel çerçeve süsü
  ctx.strokeStyle = 'rgba(138, 102, 62, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy - 2 * s, 23 * s, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Göğüs
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 11, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = typeConfig.id === 'smokin' ? pal.bib : pal.coat;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();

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
  for (const side of [-1, 1]) {
    let earFill = pal.coat;
    if (typeConfig.id === 'siyam') earFill = pal.points;
    else if (typeConfig.id === 'calico') earFill = side < 0 ? pal.patchOrange : pal.patchDark;

    ctx.beginPath();
    ctx.moveTo(side * 6, -11);
    ctx.lineTo(side * 16, -22);
    ctx.lineTo(side * 17, -4);
    ctx.closePath();
    ctx.fillStyle = earFill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#2d1b0e';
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
  const headRx =
    typeConfig.id === 'sarman' || typeConfig.id === 'boz'
      ? 17.5
      : typeConfig.id === 'siyam'
      ? 14.5
      : 16;
  const headRy = 14.2;
  const faceGrad = ctx.createRadialGradient(0, -3, 2, 0, 0, headRx);
  faceGrad.addColorStop(0, pal.coatLight);
  faceGrad.addColorStop(0.65, pal.coat);
  faceGrad.addColorStop(1, pal.coatDark);

  ctx.beginPath();
  ctx.ellipse(0, -2, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();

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
  } else if (typeConfig.id === 'smokin') {
    ctx.fillStyle = pal.bib;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-9, 13);
    ctx.lineTo(9, 13);
    ctx.closePath();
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
  } else if (typeConfig.id === 'calico') {
    ctx.fillStyle = pal.patchOrange;
    ctx.beginPath();
    ctx.ellipse(-9, -9, 8, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.patchDark;
    ctx.beginPath();
    ctx.ellipse(9.5, -8.5, 7.5, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, -2, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#2d1b0e';
  ctx.stroke();

  const eyeL = typeConfig.id === 'van' ? pal.eyeLeft : pal.eyes;
  const eyeR = typeConfig.id === 'van' ? pal.eyeRight : pal.eyes;
  drawPortraitEye(ctx, -6.4, -2.5, eyeL);
  drawPortraitEye(ctx, 6.4, -2.5, eyeR);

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
  ctx.arc(-2.6, 5.2, 2.6, -Math.PI * 0.1, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2.6, 5.2, 2.6, Math.PI * 0.15, Math.PI * 1.1);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 250, 240, 0.78)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, 3);
    ctx.lineTo(side * 19, 1.5);
    ctx.moveTo(side * 8, 5.5);
    ctx.lineTo(side * 18.5, 6.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPortraitEye(ctx, x, y, irisColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6, 3.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = irisColor;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#26150a';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0.2, 1.8, 2.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1c1008';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-1.1, -1.2, 1.15, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}
