import { Particle } from '../entities/Particle.js';

/**
 * Görsel geri bildirim yöneticisi:
 * Pençe kavisleri (ve 360° kasırga), darbe halkaları, zincirleme statik yıldırımlar,
 * mırıldama ses halkaları, parçacıklar ve ekran sarsıntısı.
 */
export class EffectsManager {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.rings = [];
    this.lightnings = [];

    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeX = 0;
    this.shakeY = 0;

    this.breachFlash = 0;
    this.enableShake = true;
    this.enableFloatingNumbers = true;
  }

  reset() {
    this.particles.length = 0;
    this.slashes.length = 0;
    this.rings.length = 0;
    this.lightnings.length = 0;
    this.shakeTimer = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.breachFlash = 0;
  }

  triggerShake(intensity = 3.5, duration = 0.18) {
    if (!this.enableShake) return;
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

  spawnUpgradeBurst(x, y, isMastery = false) {
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: isMastery ? 64 : 50,
      color: isMastery ? '#ffe066' : '#f2c14e',
      lineWidth: isMastery ? 4.2 : 3.2,
      life: 0.46,
      maxLife: 0.46,
    });

    const count = isMastery ? 20 : 14;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const spd = 55 + Math.random() * (isMastery ? 90 : 65);
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: isMastery ? 6 : 5,
          endSize: 0.5,
          color: i % 2 === 0 ? '#f6cf65' : '#7fe0a0',
          alpha: 0.95,
          life: 0.52,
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

  spawnClawSlash(x, y, angle, radius, side = 1, isCrit = false, level = 1, fullCircle = false) {
    this.slashes.push({
      x,
      y,
      angle,
      radius,
      side,
      fullCircle,
      color: isCrit ? '#ffd369' : '#fff8e7',
      glowColor: isCrit ? '#df7626' : '#d99b4e',
      life: fullCircle ? 0.24 : 0.19,
      maxLife: fullCircle ? 0.24 : 0.19,
      doubleClaw: level >= 3,
    });
  }

  spawnSupportPulse(x, y, radius, isHeavy = false) {
    this.rings.push({
      x,
      y,
      startRadius: 16,
      endRadius: radius,
      color: isHeavy ? '#7ce8ff' : '#ffe699',
      lineWidth: isHeavy ? 3.8 : 2.6,
      life: 0.42,
      maxLife: 0.42,
    });
  }

  spawnBossRoar(x, y, radius = 150) {
    this.triggerShake(3.2, 0.22);
    this.rings.push({
      x,
      y,
      startRadius: 18,
      endRadius: radius,
      color: '#f58231',
      lineWidth: 3.6,
      life: 0.48,
      maxLife: 0.48,
    });
  }

  spawnHealPulse(x, y, radius = 95) {
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: radius,
      color: '#5cf2a6',
      lineWidth: 2.5,
      life: 0.4,
      maxLife: 0.4,
    });
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      this.particles.push(
        new Particle({
          x: x + Math.cos(a) * 14,
          y: y + Math.sin(a) * 14,
          vx: Math.cos(a) * 20,
          vy: -28,
          size: 3.6,
          endSize: 0.8,
          color: '#7bf7ba',
          alpha: 0.9,
          life: 0.42,
          drag: 2.0,
        })
      );
    }
  }

  spawnWebSpit(fromX, fromY, toX, toY) {
    this.lightnings.push({
      segments: [[{ x: fromX, y: fromY }, { x: toX, y: toY }]],
      color: '#d9fff8',
      glowColor: '#3fd4b8',
      life: 0.22,
      maxLife: 0.22,
    });
    this.rings.push({
      x: toX,
      y: toY,
      startRadius: 6,
      endRadius: 28,
      color: '#52e0c4',
      lineWidth: 2.6,
      life: 0.3,
      maxLife: 0.3,
    });
  }

  spawnChainLightning(points, isHighVoltage = false) {
    if (points.length < 2) return;
    const segments = [];
    for (let i = 0; i < points.length - 1; i++) {
      segments.push(buildJaggedBolt(points[i], points[i + 1], 5));
    }

    this.lightnings.push({
      segments,
      color: isHighVoltage ? '#fff3a8' : '#e6f9ff',
      glowColor: isHighVoltage ? '#f59f28' : '#3db8f5',
      life: 0.2,
      maxLife: 0.2,
    });

    for (let i = 1; i < points.length; i++) {
      this.spawnPierceSpark(points[i].x, points[i].y, Math.random() * Math.PI * 2);
    }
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
    this.triggerShake(3.4, 0.18);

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

    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
      const spd = 65 + Math.random() * (radius * 1.35);
      const isScale = i % 2 === 0;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: isScale ? 5.5 : 7.5,
          endSize: 1,
          color: isScale ? '#7c471e' : '#e6cfa8',
          alpha: 0.88,
          life: 0.4,
          drag: 3.8,
          rotation: a,
          spin: (Math.random() - 0.5) * 8,
          shape: isScale ? 'shard' : 'circle',
        })
      );
    }
  }

  spawnPierceSpark(x, y, angle) {
    for (let i = 0; i < 5; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.8;
      const spd = 65 + Math.random() * 75;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          size: 4.2,
          endSize: 0.5,
          color: i % 2 === 0 ? '#7ad3f0' : '#f7c35c',
          alpha: 0.92,
          life: 0.22,
          drag: 3.2,
          rotation: spread,
          shape: 'shard',
        })
      );
    }
  }

  spawnPestHit(x, y, bodyColor, resisted = false) {
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 55;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3.5,
          endSize: 0.6,
          color: resisted ? '#cfd2de' : bodyColor,
          alpha: 0.85,
          life: 0.2,
          drag: 4.0,
          shape: 'shard',
          rotation: a,
        })
      );
    }
  }

  spawnPestDefeat(x, y, pest, rewardEarned) {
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

    const count = pest.isBoss ? 22 : 9;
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
          life: pest.isBoss ? 0.55 : 0.34,
          drag: 3.3,
          rotation: a,
          spin: (Math.random() - 0.5) * 10,
          shape: 'shard',
        })
      );
    }

    if (this.enableFloatingNumbers) {
      const bonusColored = rewardEarned > pest.reward;
      this.particles.push(
        new Particle({
          x,
          y: y - pest.radius,
          vx: 0,
          vy: -34,
          life: 0.68,
          drag: 1.4,
          color: bonusColored ? '#7ef79a' : '#ffe299',
          shape: 'text',
          text: `+${rewardEarned}`,
        })
      );
    }
  }

  spawnFloatingText(x, y, text, color = '#ffe299') {
    if (!this.enableFloatingNumbers) return;
    this.particles.push(
      new Particle({
        x,
        y,
        vx: 0,
        vy: -30,
        life: 0.85,
        drag: 1.2,
        color,
        shape: 'text',
        text,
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

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update(dt);
      if (p.dead) this.particles.splice(i, 1);
    }
  }

  render(ctx, worldWidth, worldHeight) {
    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = r.startRadius + (r.endRadius - r.startRadius) * ease;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.8, r.lineWidth * (1 - t * 0.6));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.slashes) {
      const t = 1 - s.life / s.maxLife;
      drawSlashArc(ctx, s, t);
    }

    // Zincirleme yıldırımlar
    for (const bolt of this.lightnings) {
      const alpha = bolt.life / bolt.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const pts of bolt.segments) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = bolt.glowColor;
        ctx.lineWidth = 5.2;
        ctx.stroke();

        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.particles) {
      const t = p.progress;
      const alpha = p.baseAlpha * (1 - t);
      const sz = p.size + (p.endSize - p.size) * t;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);

      if (p.shape === 'text') {
        ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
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

function buildJaggedBolt(p1, p2, subdivisions = 5) {
  const pts = [p1];
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const nx = -dy / (Math.hypot(dx, dy) || 1);
  const ny = dx / (Math.hypot(dx, dy) || 1);

  for (let i = 1; i < subdivisions; i++) {
    const t = i / subdivisions;
    const jitter = (Math.random() - 0.5) * 18;
    pts.push({
      x: p1.x + dx * t + nx * jitter,
      y: p1.y + dy * t + ny * jitter,
    });
  }
  pts.push(p2);
  return pts;
}

function drawSlashArc(ctx, slash, t) {
  ctx.save();
  ctx.translate(slash.x, slash.y);
  ctx.rotate(slash.angle + (slash.fullCircle ? t * 2.2 : 0));
  ctx.globalAlpha = (1 - t) * 0.92;

  const startA = slash.fullCircle ? 0 : -0.58;
  const endA = slash.fullCircle ? Math.PI * 1.85 : 0.58;
  const r = slash.radius * (0.78 + t * 0.24);

  const offsets = slash.doubleClaw ? [-3.5, 0, 3.5] : [-2, 2];
  for (const dr of offsets) {
    ctx.beginPath();
    ctx.arc(slash.fullCircle ? 0 : 4, 0, Math.max(6, r + dr), startA, endA);
    ctx.strokeStyle = slash.glowColor;
    ctx.lineWidth = 5 * (1 - t * 0.5);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(slash.fullCircle ? 0 : 4, 0, Math.max(6, r + dr), startA + 0.08, endA - 0.08);
    ctx.strokeStyle = slash.color;
    ctx.lineWidth = 2.4 * (1 - t * 0.4);
    ctx.stroke();
  }

  ctx.restore();
}
