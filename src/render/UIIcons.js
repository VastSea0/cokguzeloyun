/**
 * Arayüzdeki tüm rozet, buton, sekme ve kısayol ikonlarını
 * basit SVG veya emoji kullanmadan, gölgelendirmeli Canvas 2D çizimleriyle üretir.
 */

export function setupHiDPICanvas(canvas, w, h, drawFn) {
  if (!canvas) return;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx, w, h);
  ctx.restore();
}

export function drawPawShape(ctx, cx, cy, scale = 1, fill = '#fff7e8') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;

  ctx.beginPath();
  ctx.ellipse(0, 3.6, 6.4, 5.1, 0, 0, Math.PI * 2);
  ctx.fill();

  const toes = [
    [-7.4, -3.2, -0.32],
    [-2.7, -6.8, -0.1],
    [2.7, -6.8, 0.1],
    [7.4, -3.2, 0.32],
  ];
  for (const [tx, ty, rot] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 2.4, 3.3, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFishIcon(ctx, cx, cy, scale = 1, bodyColor = '#d97a1e', outline = '#4f2906') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.18);

  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';

  // Kuyruk yüzgeci
  ctx.beginPath();
  ctx.moveTo(-5.5, 0);
  ctx.lineTo(-11, -4.8);
  ctx.lineTo(-9.4, 0);
  ctx.lineTo(-11, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Balık gövdesi
  const grad = ctx.createLinearGradient(0, -5, 0, 5);
  grad.addColorStop(0, '#f8be4c');
  grad.addColorStop(0.55, bodyColor);
  grad.addColorStop(1, '#a9540d');

  ctx.beginPath();
  ctx.ellipse(1.6, 0, 7.8, 4.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.stroke();

  // Solungaç ve göz
  ctx.strokeStyle = 'rgba(79, 41, 6, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(3.8, 0, 2.8, 2.2, 4.1);
  ctx.stroke();

  ctx.fillStyle = '#2e1804';
  ctx.beginPath();
  ctx.arc(5.8, -1.0, 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderAllStaticHudIcons(dom, state = {}) {
  // Sol üst sarkan kırmızı flama
  setupHiDPICanvas(dom.pennantCanvas, 38, 52, (ctx) => {
    // Ahşap askı çubuğu
    ctx.fillStyle = '#7d5233';
    ctx.strokeStyle = '#2d1a0d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(2, 3, 34, 5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Kırmızı kumaş flama
    const g = ctx.createLinearGradient(0, 7, 0, 48);
    g.addColorStop(0, '#d14b38');
    g.addColorStop(1, '#982c1e');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#4c140d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 7);
    ctx.lineTo(32, 7);
    ctx.lineTo(32, 46);
    ctx.lineTo(19, 38);
    ctx.lineTo(6, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Altın kenar şeridi
    ctx.strokeStyle = 'rgba(250, 214, 140, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(9, 41);
    ctx.moveTo(29, 9);
    ctx.lineTo(29, 41);
    ctx.stroke();

    drawPawShape(ctx, 19, 23, 0.72, '#fff5e4');
  });

  // Başlık pati madalyonu
  setupHiDPICanvas(dom.brandEmblem, 42, 42, (ctx) => {
    const outer = ctx.createRadialGradient(21, 18, 4, 21, 21, 19);
    outer.addColorStop(0, '#f3b352');
    outer.addColorStop(0.7, '#b86c22');
    outer.addColorStop(1, '#6e3b10');
    ctx.fillStyle = outer;
    ctx.strokeStyle = '#2b1608';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(21, 21, 18.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const inner = ctx.createRadialGradient(21, 19, 2, 21, 21, 14.5);
    inner.addColorStop(0, '#724423');
    inner.addColorStop(1, '#432510');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(21, 21, 14.5, 0, Math.PI * 2);
    ctx.fill();

    drawPawShape(ctx, 21, 21.5, 0.92, '#f9dca0');
  });

  // Kiler Canı (Parlak Kalp)
  setupHiDPICanvas(dom.iconLives, 26, 26, (ctx) => {
    const g = ctx.createRadialGradient(10, 9, 2, 13, 14, 13);
    g.addColorStop(0, '#f46c5a');
    g.addColorStop(0.6, '#cc3929');
    g.addColorStop(1, '#8c1f14');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#4f120b';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(13, 22.5);
    ctx.bezierCurveTo(2.5, 16, 2.5, 6.2, 8.8, 5.2);
    ctx.bezierCurveTo(11.6, 4.8, 13, 7.2, 13, 8.6);
    ctx.bezierCurveTo(13, 7.2, 14.4, 4.8, 17.2, 5.2);
    ctx.bezierCurveTo(23.5, 6.2, 23.5, 16, 13, 22.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 240, 236, 0.65)';
    ctx.beginPath();
    ctx.ellipse(8.8, 9.4, 2.3, 1.3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mama (Altın Balık)
  setupHiDPICanvas(dom.iconFood, 26, 26, (ctx) => {
    drawFishIcon(ctx, 13.5, 13, 1.02);
  });

  // Dalga (Yeşil Sancak)
  setupHiDPICanvas(dom.iconWave, 26, 26, (ctx) => {
    drawFlagIcon(ctx, 13, 13, '#3f8442', '#224b24', '#4d2f18');
  });

  // Dalgayı Başlat üçgeni
  setupHiDPICanvas(dom.iconStartWave, 16, 16, (ctx) => {
    ctx.fillStyle = '#fff8ea';
    ctx.strokeStyle = 'rgba(84, 38, 6, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 2.6);
    ctx.lineTo(13.4, 8);
    ctx.lineTo(4, 13.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Yeniden Başlat döngü oku
  setupHiDPICanvas(dom.iconRestart, 16, 16, (ctx) => {
    ctx.strokeStyle = '#3f2715';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8, 8.2, 5.1, 0.35, Math.PI * 1.68);
    ctx.stroke();

    ctx.fillStyle = '#3f2715';
    ctx.beginPath();
    ctx.moveTo(12.2, 2.6);
    ctx.lineTo(13.6, 6.7);
    ctx.lineTo(9.4, 5.8);
    ctx.closePath();
    ctx.fill();
  });

  // Sağ panel sekme ikonları: Kedi Ekibi (pati) ve Çevre Öğeleri (yaprak)
  setupHiDPICanvas(dom.iconTabCats, 18, 18, (ctx) => {
    drawPawShape(ctx, 9, 9.5, 0.72, '#3d2514');
  });

  setupHiDPICanvas(dom.iconTabEnv, 18, 18, (ctx) => {
    ctx.save();
    ctx.translate(9, 9);
    ctx.rotate(-0.35);
    const g = ctx.createLinearGradient(-5, -6, 5, 6);
    g.addColorStop(0, '#6aa84f');
    g.addColorStop(1, '#3b6e28');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#244718';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(6.5, -1, 0, 6.5);
    ctx.quadraticCurveTo(-6.5, -1, 0, -6.5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(0, 7.5);
    ctx.stroke();
    ctx.restore();
  });

  // Sıradaki Dalga başlık bayrağı (altın sarısı)
  setupHiDPICanvas(dom.iconIntelFlag, 18, 18, (ctx) => {
    drawFlagIcon(ctx, 9, 9, '#f0be52', '#8f6212', '#f7e5bd', 0.72);
  });

  // Alt çubuk fare sol tık / sağ tık ve ipucu ampulü
  setupHiDPICanvas(dom.iconMouseLeft, 18, 22, (ctx) => {
    drawMouseIcon(ctx, 'left');
  });

  setupHiDPICanvas(dom.iconMouseRight, 18, 22, (ctx) => {
    drawMouseIcon(ctx, 'right');
  });

  setupHiDPICanvas(dom.iconTips, 16, 18, (ctx) => {
    const g = ctx.createRadialGradient(8, 6.5, 1, 8, 7, 6);
    g.addColorStop(0, '#fff7c2');
    g.addColorStop(1, '#f0ad31');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#5c3608';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(8, 6.8, 4.8, Math.PI * 0.78, Math.PI * 0.22, false);
    ctx.lineTo(10, 12.2);
    ctx.lineTo(6, 12.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8b5e2b';
    ctx.fillRect(6.2, 12.6, 3.6, 2.6);
  });

  renderPauseIcon(dom.iconPause, Boolean(state.paused));
  renderAudioIcon(dom.iconAudio, Boolean(state.muted));
  renderMusicIcon(dom.iconHudMusic, Boolean(state.musicActive));
}

export function renderPauseIcon(canvas, isPaused) {
  setupHiDPICanvas(canvas, 15, 15, (ctx) => {
    ctx.fillStyle = isPaused ? '#fff7e8' : '#3a2313';
    if (isPaused) {
      ctx.beginPath();
      ctx.moveTo(3.5, 2.5);
      ctx.lineTo(12.5, 7.5);
      ctx.lineTo(3.5, 12.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(3.2, 2.8, 3.1, 9.4, 1);
      ctx.roundRect(8.7, 2.8, 3.1, 9.4, 1);
      ctx.fill();
    }
  });
}

export function renderMusicIcon(canvas, isActive = true) {
  setupHiDPICanvas(canvas, 20, 20, (ctx) => {
    const ink = isActive ? '#3d2514' : '#7f6750';
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // İkili onaltılık nota sapları ve üst kiriş
    ctx.beginPath();
    ctx.moveTo(7.2, 14.2);
    ctx.lineTo(7.2, 5.2);
    ctx.lineTo(15.6, 3.6);
    ctx.lineTo(15.6, 12.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(7.2, 7.6);
    ctx.lineTo(15.6, 6.0);
    ctx.stroke();

    // Nota başları
    ctx.beginPath();
    ctx.ellipse(5.3, 14.6, 2.7, 2.0, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(13.7, 13.0, 2.7, 2.0, -0.32, 0, Math.PI * 2);
    ctx.fill();

    if (!isActive) {
      ctx.strokeStyle = '#b83b2b';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(3.5, 16.5);
      ctx.lineTo(16.8, 3.5);
      ctx.stroke();
    }
  });
}

export function renderAudioIcon(canvas, isMuted) {
  setupHiDPICanvas(canvas, 20, 20, (ctx) => {
    ctx.fillStyle = '#3d2514';
    ctx.strokeStyle = '#3d2514';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(2.5, 7.5);
    ctx.lineTo(6.2, 7.5);
    ctx.lineTo(10.8, 3.8);
    ctx.lineTo(10.8, 16.2);
    ctx.lineTo(6.2, 12.5);
    ctx.lineTo(2.5, 12.5);
    ctx.closePath();
    ctx.fill();

    if (isMuted) {
      ctx.strokeStyle = '#b83b2b';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(13.5, 7.2);
      ctx.lineTo(18.2, 12.8);
      ctx.moveTo(18.2, 7.2);
      ctx.lineTo(13.5, 12.8);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(12.2, 10, 3.2, -0.75, 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12.2, 10, 5.8, -0.75, 0.75);
      ctx.stroke();
    }
  });
}

export function renderCatStatIcon(canvas, kind) {
  setupHiDPICanvas(canvas, 13, 13, (ctx) => {
    if (kind === 'damage') {
      // Çapraz kılıç / pençe sembolü
      ctx.strokeStyle = '#6e4726';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.2, 10.8);
      ctx.lineTo(10.8, 2.2);
      ctx.moveTo(2.2, 2.2);
      ctx.lineTo(10.8, 10.8);
      ctx.stroke();
    } else {
      // Kum saati / menzil nişangahı
      ctx.strokeStyle = '#6e4726';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(6.5, 6.5, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#b86c22';
      ctx.beginPath();
      ctx.arc(6.5, 6.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function renderCostFishIcon(canvas) {
  setupHiDPICanvas(canvas, 18, 14, (ctx) => {
    drawFishIcon(ctx, 9.5, 7, 0.68, '#5a320c', '#361c04');
  });
}

export function renderEndEmblem(canvas, isVictory) {
  setupHiDPICanvas(canvas, 84, 84, (ctx) => {
    const cx = 42;
    const cy = 42;

    if (isVictory) {
      // Zafer defne yaprağı çelengi
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, cy + 4);
        ctx.scale(side, 1);
        for (let i = 0; i < 4; i++) {
          const a = -0.35 - i * 0.34;
          const lx = Math.cos(a) * 35;
          const ly = Math.sin(a) * 34;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(a + 1.2);
          ctx.fillStyle = i % 2 === 0 ? '#f5c449' : '#d99824';
          ctx.strokeStyle = '#4a2b08';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(0, 0, 6.2, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    const bg = ctx.createRadialGradient(cx, cy - 6, 6, cx, cy, 34);
    if (isVictory) {
      bg.addColorStop(0, '#ffe8a8');
      bg.addColorStop(1, '#c97e1d');
    } else {
      bg.addColorStop(0, '#e8beb6');
      bg.addColorStop(1, '#9c3628');
    }

    ctx.fillStyle = bg;
    ctx.strokeStyle = '#382010';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isVictory) {
      drawPawShape(ctx, cx, cy + 2, 1.72, '#fff9ec');
    } else {
      ctx.fillStyle = '#f8f2e4';
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy + 10, 16, 5.2, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3c7a89';
      ctx.strokeStyle = '#24160d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx - 5, cy - 2, 12.5, 9, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
}

export function renderBotanicalBackdrop(canvas) {
  if (!canvas) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Sıcak orman-bahçe zemin geçişi
  const bg = ctx.createRadialGradient(w * 0.45, h * 0.5, h * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  bg.addColorStop(0, '#4f6d2f');
  bg.addColorStop(0.65, '#354c21');
  bg.addColorStop(1, '#233315');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dört köşede dekoratif bahçe yaprakları ve minik kır çiçekleri
  drawCornerFoliage(ctx, 0, 0, 1, 1);
  drawCornerFoliage(ctx, w, 0, -1, 1);
  drawCornerFoliage(ctx, 0, h, 1, -1);
  drawCornerFoliage(ctx, w, h, -1, -1);

  ctx.restore();
}

function drawCornerFoliage(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);

  const leaves = [
    { cx: 18, cy: 48, rot: 0.45, len: 52, wid: 20, c1: '#6ca63c', c2: '#3f6e21' },
    { cx: 52, cy: 18, rot: 1.15, len: 48, wid: 18, c1: '#7bb548', c2: '#487a28' },
    { cx: 42, cy: 42, rot: 0.78, len: 62, wid: 22, c1: '#598f30', c2: '#315818' },
    { cx: 92, cy: 14, rot: 1.35, len: 38, wid: 15, c1: '#7cb847', c2: '#457624' },
    { cx: 14, cy: 92, rot: 0.22, len: 40, wid: 15, c1: '#74af40', c2: '#3e6c20' },
  ];

  for (const lf of leaves) {
    ctx.save();
    ctx.translate(lf.cx, lf.cy);
    ctx.rotate(lf.rot);
    const g = ctx.createLinearGradient(0, -lf.wid, lf.len, lf.wid);
    g.addColorStop(0, lf.c1);
    g.addColorStop(1, lf.c2);
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(24, 42, 12, 0.7)';
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(lf.len * 0.45, -lf.wid, lf.len, 0);
    ctx.quadraticCurveTo(lf.len * 0.45, lf.wid, -8, 0);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(205, 236, 152, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(lf.len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Minik papatya dokunuşu
  for (const [fx, fy] of [[74, 24], [28, 76]]) {
    ctx.fillStyle = '#fbf4df';
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e59a28';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFlagIcon(ctx, cx, cy, fill, stroke, poleColor, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.strokeStyle = poleColor;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(-6, 9.5);
  ctx.stroke();

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-5, -7.5);
  ctx.lineTo(8.5, -4.2);
  ctx.lineTo(5.2, -0.8);
  ctx.lineTo(8.5, 2.8);
  ctx.lineTo(-5, 4.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawMouseIcon(ctx, activeHalf) {
  ctx.fillStyle = '#f5ead6';
  ctx.strokeStyle = '#2d1a0d';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(2.5, 2, 13, 18, 6.5);
  ctx.fill();
  ctx.stroke();

  // Aktif tıklama yarısı turuncu vurgu
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(2.5, 2, 13, 18, 6.5);
  ctx.clip();
  ctx.fillStyle = '#df7b26';
  if (activeHalf === 'left') {
    ctx.fillRect(2.5, 2, 6.5, 8.5);
  } else {
    ctx.fillRect(9, 2, 6.5, 8.5);
  }
  ctx.restore();

  ctx.strokeStyle = '#2d1a0d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(2.5, 2, 13, 18, 6.5);
  ctx.moveTo(9, 2);
  ctx.lineTo(9, 10.5);
  ctx.moveTo(2.5, 10.5);
  ctx.lineTo(15.5, 10.5);
  ctx.stroke();
}
