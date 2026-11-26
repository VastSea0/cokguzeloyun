import { Particle } from '../entities/Particle.js';

/**
 * Görsel geri bildirim yöneticisi:
 * Pençe kavisleri, darbe halkaları, parçacıklar, yüzen ödüller ve ekran sarsıntısı.
 */
export class EffectsManager {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.rings = [];

    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeX = 0;
    this.shakeY = 0;

    this.breachFlash = 0;
  }

  reset() {
    this.particles.length = 0;
    this.slashes.length = 0;
    this.rings.length = 0;
    this.shakeTimer = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.breachFlash = 0;
  }

  triggerShake(intensity = 3.5, duration = 0.18) {
    if (intensity >= this.shakeIntensity || this.shakeTimer <= 0.04) {
      this.shakeIntensity = intensity;
      this.shakeDuration = duration;
      this.shakeTimer = duration;
    }
  }

  triggerBreachFlash() {
    this.breachFlash = 1;
    this.triggerShake(6.5, 0.32);
  }

  spawnPlacementBurst(x, y, coatColor = '#f5e6cc') {
    this.rings.push({
      x,
      y,
      startRadius: 12,
      endRadius: 42,
      color: '#f8ecd4',
      lineWidth: 2.8,
      life: 0.34,
      maxLife: 0.34,
    });

    // Sıcak toz ve kedi tüyü parçacıkları
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
      const spd = 45 + Math.random() * 55;
      const isFur = i % 3 === 0;
      this.particles.push(
        new Particle({
          x: x + Math.cos(a) * 8,
          y: y + Math.sin(a) * 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (isFur ? 18 : 0),
          size: isFur ? 5.5 : 6.5,
          endSize: 1,
          color: isFur ? coatColor : '#e8d7b9',
          alpha: 0.88,
          life: isFur ? 0.52 : 0.38,
          drag: 3.6,
          rotation: a,
          spin: (Math.random() - 0.5) * 6,
          shape: isFur ? 'fur' : 'circle',
        })
      );
    }
  }

  spawnUpgradeBurst(x, y) {
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: 50,
      color: '#f2c14e',
      lineWidth: 3.2,
      life: 0.42,
      maxLife: 0.42,
    });

    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const spd = 55 + Math.random() * 65;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: 5,
          endSize: 0.5,
          color: i % 2 === 0 ? '#f6cf65' : '#85c88a',
          alpha: 0.95,
          life: 0.48,
          drag: 2.8,
          shape: 'shard',
          rotation: a,
          spin: 5,
        })
      );
    }
  }

  spawnSellPuff(x, y) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 45;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 7,
          endSize: 1,
          color: '#efe2ca',
          alpha: 0.8,
          life: 0.34,
          drag: 3.5,
        })
      );
    }
  }

  spawnClawSlash(x, y, angle, radius, side = 1, isCrit = false, level = 1) {
    this.slashes.push({
      x,
      y,
      angle,
      radius,
      side,
      color: isCrit ? '#ffd369' : '#fff8e7',
      glowColor: isCrit ? '#df7626' : '#d99b4e',
      life: 0.19,
      maxLife: 0.19,
      doubleClaw: level >= 3,
    });
  }

  spawnYarnImpact(x, y, color, splashRadius = 0) {
    if (splashRadius > 0) {
      this.rings.push({
        x,
        y,
        startRadius: 8,
        endRadius: splashRadius,
        color,
        lineWidth: 2.4,
        life: 0.28,
        maxLife: 0.28,
      });
    }

    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 65;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 6,
          endSize: 2,
          color,
          alpha: 0.9,
          life: 0.34,
          drag: 3.4,
          rotation: a,
          spin: (Math.random() - 0.5) * 9,
          shape: 'yarn',
        })
      );
    }
  }

  spawnMortarExplosion(x, y, radius) {
    this.triggerShake(3.6, 0.2);

    this.rings.push({
      x,
      y,
      startRadius: 12,
      endRadius: radius,
      color: '#eb9d42',
      lineWidth: 4.2,
      life: 0.34,
      maxLife: 0.34,
    });

    // Kozalak pulu ve toz dağılması
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
      const spd = 65 + Math.random() * (radius * 1.45);
      const isScale = i % 2 === 0;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: isScale ? 5.5 : 8,
          endSize: 1,
          color: isScale ? '#7c471e' : '#e6cfa8',
          alpha: 0.88,
          life: 0.42,
          drag: 3.8,
          rotation: a,
          spin: (Math.random() - 0.5) * 8,
          shape: isScale ? 'shard' : 'circle',
        })
      );
    }
  }

  spawnPierceSpark(x, y, angle) {
    for (let i = 0; i < 6; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.7;
      const spd = 70 + Math.random() * 80;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          size: 4.5,
          endSize: 0.5,
          color: i % 2 === 0 ? '#7ad3f0' : '#f7c35c',
          alpha: 0.92,
          life: 0.24,
          drag: 3.2,
          rotation: spread,
          shape: 'shard',
        })
      );
    }
  }

  spawnPestHit(x, y, bodyColor, resisted = false) {
    const count = resisted ? 4 : 5;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 55;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3.6,
          endSize: 0.6,
          color: resisted ? '#cfd2de' : bodyColor,
          alpha: 0.85,
          life: 0.22,
          drag: 4.0,
          shape: 'shard',
          rotation: a,
        })
      );
    }
  }

  spawnPestDefeat(x, y, pest) {
    if (pest.isBoss) {
      this.triggerShake(7, 0.38);
    }

    this.rings.push({
      x,
      y,
      startRadius: 6,
      endRadius: pest.radius * 2.1,
      color: '#f5dfb5',
      lineWidth: pest.isBoss ? 3.5 : 2,
      life: 0.28,
      maxLife: 0.28,
    });

    const count = pest.isBoss ? 24 : 10;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = (pest.isBoss ? 80 : 45) + Math.random() * 75;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: pest.isBoss ? 6.5 : 4.5,
          endSize: 0.8,
          color: i % 3 === 0 ? pest.palette.highlight : pest.palette.body,
          alpha: 0.92,
          life: pest.isBoss ? 0.55 : 0.36,
          drag: 3.3,
          rotation: a,
          spin: (Math.random() - 0.5) * 10,
          shape: 'shard',
        })
      );
    }

    // Yüzen Mama ödülü
    this.particles.push(
      new Particle({
        x,
        y: y - pest.radius,
        vx: 0,
        vy: -34,
        life: 0.68,
        drag: 1.4,
        color: '#ffe299',
        shape: 'text',
        text: `+${pest.reward}`,
      })
    );
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTimer / this.shakeDuration : 0;
      const mag = this.shakeIntensity * decay;
      this.shakeX = (Math.random() * 2 - 1) * mag;
      this.shakeY = (Math.random() * 2 - 1) * mag;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
      this.shakeIntensity = 0;
    }

    if (this.breachFlash > 0) {
      this.breachFlash = Math.max(0, this.breachFlash - dt * 2.4);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update(dt);
      if (p.dead) this.particles.splice(i, 1);
    }
  }

  render(ctx, worldWidth, worldHeight) {
    // Darbe halkaları
    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = r.startRadius + (r.endRadius - r.startRadius) * ease;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.78;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.8, r.lineWidth * (1 - t * 0.6));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pençe savurma izleri
    for (const s of this.slashes) {
      const t = 1 - s.life / s.maxLife;
      drawSlashArc(ctx, s, t);
    }

    // Parçacıklar
    for (const p of this.particles) {
      const t = p.progress;
      const alpha = p.baseAlpha * (1 - t);
      const sz = p.size + (p.endSize - p.size) * t;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);

      if (p.shape === 'text') {
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(42, 26, 14, 0.85)';
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, 0, 0);
      } else {
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'fur') {
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.25, sz * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'shard') {
          ctx.beginPath();
          ctx.moveTo(sz, 0);
          ctx.lineTo(-sz * 0.7, -sz * 0.65);
          ctx.lineTo(-sz * 0.4, sz * 0.7);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'yarn') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-sz, -2);
          ctx.quadraticCurveTo(0, 3, sz, -1);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.5, sz), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Haşere eve ulaştığında kenar uyarı vinyeti
    if (this.breachFlash > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        worldWidth / 2,
        worldHeight / 2,
        worldHeight * 0.32,
        worldWidth / 2,
        worldHeight / 2,
        worldWidth * 0.62
      );
      grad.addColorStop(0, 'rgba(184, 66, 51, 0)');
      grad.addColorStop(1, `rgba(184, 66, 51, ${this.breachFlash * 0.42})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, worldWidth, worldHeight);
      ctx.restore();
    }
  }
}

function drawSlashArc(ctx, slash, t) {
  ctx.save();
  ctx.translate(slash.x, slash.y);
  ctx.rotate(slash.angle);
  ctx.globalAlpha = (1 - t) * 0.92;

  const arcSpan = 1.15;
  const startA = -arcSpan * 0.5;
  const endA = arcSpan * 0.5;
  const r = slash.radius * (0.78 + t * 0.24);

  const offsets = slash.doubleClaw ? [-3.5, 0, 3.5] : [-2, 2];
  for (const dr of offsets) {
    ctx.beginPath();
    ctx.arc(4, 0, Math.max(6, r + dr), startA, endA);
    ctx.strokeStyle = slash.glowColor;
    ctx.lineWidth = 5 * (1 - t * 0.5);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(4, 0, Math.max(6, r + dr), startA + 0.08, endA - 0.08);
    ctx.strokeStyle = slash.color;
    ctx.lineWidth = 2.4 * (1 - t * 0.4);
    ctx.stroke();
  }

  ctx.restore();
}
