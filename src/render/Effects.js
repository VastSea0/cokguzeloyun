import { Particle } from '../entities/Particle.js';

/**
 * Görsel geri bildirim ve illüstratif efekt yöneticisi:
 * Zemin izleri (kozalak krateri, reçine lekesi, pati izi), seviye atlama ışık sütunları,
 * pençe kavisleri (ve 360° kasırga), yıldız patlamalı kritik vuruşlar, zincirleme yıldırımlar ve sarsıntı.
 */
export class EffectsManager {
  constructor() {
    this.decals = [];
    this.pillars = [];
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
    this.decals.length = 0;
    this.pillars.length = 0;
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

  addGroundDecal(decal) {
    if (this.decals.length >= 28) {
      this.decals.shift();
    }
    this.decals.push(decal);
  }

  spawnPlacementBurst(x, y, coatColor = '#f5e6cc') {
    this.addGroundDecal({
      kind: 'pawLanding',
      x,
      y: y + 3,
      radius: 26,
      color: 'rgba(255, 244, 214, 0.55)',
      life: 0.9,
      maxLife: 0.9,
    });

    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: 46,
      color: '#f8ecd4',
      lineWidth: 3.0,
      life: 0.36,
      maxLife: 0.36,
    });

    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.25;
      const spd = 48 + Math.random() * 58;
      const isLeaf = i % 3 === 0;
      const isFur = i % 3 === 1;
      this.particles.push(
        new Particle({
          x: x + Math.cos(a) * 8,
          y: y + Math.sin(a) * 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (isLeaf ? 24 : 8),
          size: isLeaf ? 6.2 : isFur ? 5.5 : 6.0,
          endSize: 1,
          color: isLeaf ? '#7ec247' : isFur ? coatColor : '#e8d7b9',
          alpha: 0.92,
          life: isLeaf ? 0.58 : 0.4,
          drag: 3.4,
          rotation: a,
          spin: (Math.random() - 0.5) * 7,
          shape: isLeaf ? 'leaf' : isFur ? 'fur' : 'circle',
        })
      );
    }
  }

  spawnUpgradeBurst(x, y, isMastery = false, branch = 'A') {
    const accent = isMastery && branch === 'B' ? '#6be0ff' : isMastery ? '#ffe066' : '#f5c84c';

    this.pillars.push({
      x,
      y,
      radius: isMastery ? 34 : 25,
      height: isMastery ? 96 : 68,
      color: accent,
      life: isMastery ? 0.58 : 0.44,
      maxLife: isMastery ? 0.58 : 0.44,
    });

    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: isMastery ? 68 : 52,
      color: accent,
      lineWidth: isMastery ? 4.4 : 3.2,
      life: 0.48,
      maxLife: 0.48,
    });

    const count = isMastery ? 22 : 14;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const spd = 55 + Math.random() * (isMastery ? 95 : 65);
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 24,
          size: isMastery ? 6.8 : 5.4,
          endSize: 0.6,
          color: i % 2 === 0 ? accent : '#86ebaa',
          alpha: 0.96,
          life: 0.56,
          drag: 2.7,
          shape: i % 3 === 0 ? 'starburst' : 'shard',
          rotation: a,
          spin: 5,
        })
      );
    }
  }

  spawnSellPuff(x, y) {
    this.rings.push({
      x,
      y,
      startRadius: 24,
      endRadius: 6,
      color: '#efe2ca',
      lineWidth: 2.2,
      life: 0.26,
      maxLife: 0.26,
    });

    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const spd = 32 + Math.random() * 48;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 10,
          size: i % 2 === 0 ? 7.2 : 5.4,
          endSize: 1,
          color: i % 2 === 0 ? '#f3e5cc' : '#85ba48',
          alpha: 0.85,
          life: 0.38,
          drag: 3.4,
          shape: i % 2 === 0 ? 'circle' : 'leaf',
          rotation: a,
          spin: 4,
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
      color: isCrit ? '#ffe47a' : '#fff9eb',
      edgeColor: isCrit ? '#a75332' : '#8a6245',
      life: fullCircle ? 0.27 : 0.18,
      maxLife: fullCircle ? 0.27 : 0.18,
      doubleClaw: level >= 3,
    });

    if (isCrit) {
      const sx = x + Math.cos(angle) * (radius * 0.72);
      const sy = y + Math.sin(angle) * (radius * 0.72);
      this.particles.push(
        new Particle({
          x: sx,
          y: sy,
          vx: 0,
          vy: -8,
          size: 11,
          endSize: 2,
          color: '#ffe066',
          alpha: 0.98,
          life: 0.24,
          drag: 2,
          rotation: angle,
          spin: 6,
          shape: 'starburst',
        })
      );
    }
  }

  spawnSupportPulse(x, y, radius, isHeavy = false) {
    this.rings.push({
      x,
      y,
      startRadius: 16,
      endRadius: radius,
      color: isHeavy ? '#7ce8ff' : '#ffe699',
      lineWidth: isHeavy ? 3.8 : 2.6,
      life: 0.44,
      maxLife: 0.44,
    });

    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      this.particles.push(
        new Particle({
          x: x + Math.cos(a) * 18,
          y: y + Math.sin(a) * 18,
          vx: Math.cos(a) * 38,
          vy: Math.sin(a) * 38 - 14,
          size: 5.2,
          endSize: 1.2,
          color: isHeavy ? '#9ef0ff' : '#ffe89c',
          alpha: 0.88,
          life: 0.42,
          drag: 2.2,
          shape: 'starburst',
          rotation: a,
          spin: 4,
        })
      );
    }
  }

  spawnBossRoar(x, y, radius = 150) {
    this.triggerShake(3.4, 0.24);
    this.rings.push({
      x,
      y,
      startRadius: 18,
      endRadius: radius,
      color: '#f58231',
      lineWidth: 4.0,
      life: 0.5,
      maxLife: 0.5,
    });
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: radius * 0.68,
      color: '#ffd166',
      lineWidth: 2.4,
      life: 0.38,
      maxLife: 0.38,
    });
  }

  spawnHealPulse(x, y, radius = 95) {
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: radius,
      color: '#5cf2a6',
      lineWidth: 2.6,
      life: 0.42,
      maxLife: 0.42,
    });
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      this.particles.push(
        new Particle({
          x: x + Math.cos(a) * 14,
          y: y + Math.sin(a) * 14,
          vx: Math.cos(a) * 20,
          vy: -30,
          size: 4.4,
          endSize: 0.8,
          color: '#7bf7ba',
          alpha: 0.92,
          life: 0.44,
          drag: 2.0,
          shape: 'starburst',
        })
      );
    }
  }

  spawnWebSpit(fromX, fromY, toX, toY) {
    this.lightnings.push({
      segments: [[{ x: fromX, y: fromY }, { x: toX, y: toY }]],
      color: '#d9fff8',
      edgeColor: '#437e69',
      life: 0.24,
      maxLife: 0.24,
    });
    this.rings.push({
      x: toX,
      y: toY,
      startRadius: 6,
      endRadius: 30,
      color: '#52e0c4',
      lineWidth: 2.8,
      life: 0.32,
      maxLife: 0.32,
    });
  }

  spawnChainLightning(points, isHighVoltage = false) {
    if (points.length < 2) return;
    const segments = [];
    for (let i = 0; i < points.length - 1; i++) {
      segments.push(buildJaggedBolt(points[i], points[i + 1], 6));
    }

    this.lightnings.push({
      segments,
      color: isHighVoltage ? '#fff3a8' : '#e6f9ff',
      edgeColor: isHighVoltage ? '#ad603d' : '#4f7791',
      life: 0.22,
      maxLife: 0.22,
    });

    for (let i = 1; i < points.length; i++) {
      this.spawnPierceSpark(points[i].x, points[i].y, Math.random() * Math.PI * 2);
    }
  }

  spawnYarnImpact(x, y, color, splashRadius = 0) {
    this.spawnImpactMark(x, y, color, 8, 'knot');
    if (splashRadius > 0) {
      this.rings.push({
        x,
        y,
        startRadius: 8,
        endRadius: splashRadius,
        color,
        lineWidth: 2.6,
        life: 0.3,
        maxLife: 0.3,
      });
    }

    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.3;
      const spd = 42 + Math.random() * 68;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 6.5,
          endSize: 2,
          color,
          alpha: 0.92,
          life: 0.36,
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

    this.addGroundDecal({
      kind: 'scorch',
      x,
      y,
      radius: Math.min(34, radius * 0.48),
      color: 'rgba(54, 30, 12, 0.38)',
      life: 1.75,
      maxLife: 1.75,
    });

    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: radius,
      color: '#f0a646',
      lineWidth: 4.5,
      life: 0.36,
      maxLife: 0.36,
    });

    this.spawnImpactMark(x, y - 6, '#ffda87', Math.min(27, radius * 0.43));
    this.spawnDustPuffs(x, y, Math.min(14, radius * 0.19), '#d4b384', 5);

    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.25;
      const spd = 65 + Math.random() * (radius * 1.35);
      const isScale = i % 2 === 0;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: isScale ? 5.8 : 7.5,
          endSize: 1,
          color: isScale ? '#7c471e' : '#e6cfa8',
          alpha: 0.9,
          life: 0.42,
          drag: 3.8,
          rotation: a,
          spin: (Math.random() - 0.5) * 8,
          shape: isScale ? 'shard' : 'puff',
        })
      );
    }
  }

  spawnPierceSpark(x, y, angle) {
    this.spawnImpactMark(x, y, '#c9e3dd', 9, 'hit', angle);

    for (let i = 0; i < 5; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.8;
      const spd = 65 + Math.random() * 75;
      this.particles.push(
        new Particle({
          x,
          y,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          size: 4.4,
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

  spawnImpactMark(x, y, color, size, shape = 'hit', rotation = 0) {
    this.particles.push(new Particle({
      x, y, color, size, endSize: size * 1.32, life: shape === 'knot' ? 0.2 : 0.15,
      shape, rotation,
    }));
  }

  spawnDustPuffs(x, y, size, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 3 + i * Math.PI * 2 / count;
      this.particles.push(new Particle({
        x: x + Math.cos(angle) * size * 0.45,
        y: y + Math.sin(angle) * size * 0.45,
        vx: Math.cos(angle) * 47,
        vy: Math.sin(angle) * 33 - 24,
        size,
        endSize: size * 1.6,
        color,
        alpha: 0.84,
        life: 0.27 + i * 0.025,
        shape: 'puff',
        rotation: angle,
      }));
    }
  }

  spawnPestHit(x, y, resisted = false, critical = false) {
    const color = resisted ? '#dbded2' : critical ? '#ffd475' : '#fff0ca';
    this.spawnImpactMark(x, y, color, critical ? 13 : resisted ? 9 : 7, resisted ? 'ricochet' : 'hit');
    for (const direction of [-1, 1]) {
      this.particles.push(new Particle({
        x, y, vx: direction * 42, vy: -40, size: 3, endSize: 0.5,
        color, life: 0.16, shape: 'shard', rotation: direction,
      }));
    }
  }

  spawnPestDefeat(x, y, pest, rewardEarned, lift = 0) {
    if (pest.isBoss) {
      this.triggerShake(7.2, 0.4);
    }

    if (!pest.flying) {
      this.addGroundDecal({
        kind: 'splat',
        x,
        y,
        radius: pest.radius * 0.9,
        color: 'rgba(38, 26, 12, 0.22)',
        life: 1.2,
        maxLife: 1.2,
      });
    }

    const impactY = y + lift;
    this.spawnImpactMark(x, impactY, pest.isBoss ? '#ffcf79' : '#f4deb4', pest.isBoss ? 22 : 10);
    this.spawnDustPuffs(x, impactY, pest.isBoss ? 13 : 6.5, '#e1cea6', pest.isBoss ? 6 : 3);

    if (this.enableFloatingNumbers && rewardEarned > 0) {
      const bonusColored = rewardEarned > pest.reward;
      this.particles.push(
        new Particle({
          x,
          y: impactY - pest.radius,
          vx: 0,
          vy: -36,
          life: 0.72,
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
        vy: -32,
        life: 0.88,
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

    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }

    for (let i = this.pillars.length - 1; i >= 0; i--) {
      this.pillars[i].life -= dt;
      if (this.pillars[i].life <= 0) this.pillars.splice(i, 1);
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

  /**
   * Birimlerin altında kalan zemin izleri (kozalak krater çatlakları, iniş halkası vb.).
   */
  renderGroundDecals(ctx) {
    for (const d of this.decals) {
      const alpha = Math.min(1, d.life / (d.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);

      if (d.kind === 'scorch') {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, d.radius);
        g.addColorStop(0, 'rgba(42, 22, 8, 0.46)');
        g.addColorStop(0.65, 'rgba(68, 38, 16, 0.22)');
        g.addColorStop(1, 'rgba(68, 38, 16, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(46, 24, 9, 0.45)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 + 0.3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
          ctx.lineTo(Math.cos(a) * (d.radius * 0.78), Math.sin(a) * (d.radius * 0.78));
          ctx.stroke();
        }
      } else if (d.kind === 'pawLanding') {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, d.radius, d.radius * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(0, 2, d.radius, d.radius * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  render(ctx, worldWidth, worldHeight) {
    // Seviye atlama ve uzmanlık ışık sütunları
    for (const pl of this.pillars) {
      const t = 1 - pl.life / pl.maxLife;
      const widthScale = 1 - t * 0.45;
      const w = pl.radius * widthScale;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.65;
      const g = ctx.createLinearGradient(pl.x, pl.y + 8, pl.x, pl.y - pl.height);
      g.addColorStop(0, pl.color);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(pl.x - w, pl.y + 6);
      ctx.lineTo(pl.x - w * 0.65, pl.y - pl.height);
      ctx.lineTo(pl.x + w * 0.65, pl.y - pl.height);
      ctx.lineTo(pl.x + w, pl.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = Math.max(1, r.startRadius + (r.endRadius - r.startRadius) * ease);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.84;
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

    // Zincirleme yıldırımlar ve reçine atış izleri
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
        ctx.strokeStyle = bolt.edgeColor;
        ctx.lineWidth = 5.2;
        ctx.stroke();

        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.particles) {
      const t = p.progress;
      const alpha = p.baseAlpha * (1 - t);
      const sz = Math.max(0.4, p.size + (p.endSize - p.size) * t);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);

      if (p.shape === 'text') {
        const popScale = t < 0.18 ? 0.82 + (t / 0.18) * 0.3 : 1.12 - (t - 0.18) * 0.15;
        ctx.scale(popScale, popScale);
        ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(42, 26, 14, 0.88)';
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, 0, 0);
      } else {
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'hit' || p.shape === 'ricochet' || p.shape === 'knot' || p.shape === 'puff') {
          drawImpactShape(ctx, p.shape, sz, t, alpha);
        } else if (p.shape === 'fur') {
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.28, sz * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'leaf') {
          ctx.beginPath();
          ctx.moveTo(-sz, 0);
          ctx.quadraticCurveTo(0, -sz * 0.75, sz, 0);
          ctx.quadraticCurveTo(0, sz * 0.75, -sz, 0);
          ctx.fill();
        } else if (p.shape === 'starburst') {
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? sz * 1.35 : sz * 0.38;
            const ang = (k * Math.PI) / 4;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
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
          ctx.arc(0, 0, sz, 0, Math.PI * 2);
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

function buildJaggedBolt(p1, p2, subdivisions = 6) {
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
  ctx.rotate(slash.angle + (slash.fullCircle ? t * 2.8 : 0));
  ctx.scale(1, slash.side);
  ctx.globalAlpha = t < 0.54 ? 0.96 : (1 - t) / 0.48;
  ctx.lineJoin = 'round';
  const radius = slash.radius * (t < 0.35 ? 0.78 : 1);
  const offsets = slash.doubleClaw ? [-7, 0, 7] : [-3.5, 3.5];

  for (const offset of offsets) {
    const r = Math.max(7, radius + offset);
    const start = slash.fullCircle ? 0 : -0.68 - offset * 0.014;
    const end = slash.fullCircle ? Math.PI * 1.87 : 0.51 - offset * 0.028;
    ctx.beginPath();
    ctx.arc(0, 0, r, start, end);
    const innerEnd = end - 0.17;
    const innerStart = start + 0.1;
    ctx.quadraticCurveTo(
      Math.cos(end - 0.035) * (r - 2),
      Math.sin(end - 0.035) * (r - 2),
      Math.cos(innerEnd) * (r - 5),
      Math.sin(innerEnd) * (r - 5)
    );
    ctx.arc(0, 0, r - 5, innerEnd, innerStart, true);
    ctx.closePath();
    ctx.fillStyle = slash.color;
    ctx.strokeStyle = slash.edgeColor;
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

const IMPACT_PATHS = {
  hit: new Path2D('M-1 -0.12 L-0.39 -0.49 L-0.34 -1 L0.14 -0.62 L0.73 -0.88 L0.64 -0.27 L1.1 0.03 L0.54 0.24 L0.45 0.85 L0.02 0.54 L-0.41 0.92 L-0.59 0.32Z'),
  ricochet: new Path2D('M-0.94 -0.8 L-0.2 -0.27 L0.2 -0.9 L0.32 -0.24 L0.97 -0.39 L0.54 0.04 L0.79 0.42 L0.14 0.38 L-0.17 0.84 L-0.29 0.23 L-1 0.14 L-0.53 -0.16Z'),
  knot: new Path2D('M-0.11 -0.26 C-0.88 -1.32 -1.25 -0.2 -0.74 0.22 C-0.17 0.69 0.83 -0.69 0.96 -0.03 C1.09 0.64 -0.01 0.84 -0.11 -0.26 M-0.11 -0.26 Q0.11 0.87 0.62 0.92'),
  puff: new Path2D('M-0.96 0.12 Q-1.13 -0.43 -0.56 -0.48 Q-0.53 -1.06 0.04 -0.9 Q0.47 -1 0.63 -0.56 Q1.14 -0.42 0.93 0.13 Q1.02 0.59 0.53 0.65 Q0.24 1.04 -0.19 0.79 Q-0.63 0.87 -0.69 0.53 Q-1 0.49 -0.96 0.12Z'),
};

function drawImpactShape(ctx, shape, size, progress, alpha) {
  const pose = progress < 0.3 ? 0.82 : 1;
  ctx.scale(size * pose, size * pose);
  ctx.globalAlpha = shape === 'puff' ? alpha : progress < 0.56 ? 1 : alpha * 1.7;
  ctx.strokeStyle = '#5b412e';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.55 / size;
  const path = IMPACT_PATHS[shape];
  if (shape === 'knot') {
    ctx.lineWidth = 4.2 / size;
    ctx.stroke(path);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2.4 / size;
    ctx.stroke(path);
  } else {
    ctx.fill(path);
    ctx.stroke(path);
  }
}
