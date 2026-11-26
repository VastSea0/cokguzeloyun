/**
 * Kedilerin fırlattığı mermiler:
 * - 'yarn': Siyam kedisinin yün yumağı (takip + ip izi + yavaşlatma)
 * - 'mortar': Sarman kedisinin kavisli kozalak atışı (gölge + alan patlaması + zırh kırma)
 * - 'pierce': Van kedisinin doğrusal zırh delici tüy-oku (birden çok hedefi deler)
 */
export class Projectile {
  constructor({
    kind,
    ownerCat,
    x,
    y,
    target = null,
    targetX = 0,
    targetY = 0,
    speed = 420,
    damage = 20,
    flightTime = 0.44,
    splashRadius = 0,
    slowFactor = 0,
    slowDuration = 0,
    armorShred = 0,
    stunDuration = 0,
    pierceCount = 1,
    armorIgnore = 0,
    color = '#2f7c79',
  }) {
    this.kind = kind;
    this.ownerCat = ownerCat;
    this.x = x;
    this.y = y;
    this.startX = x;
    this.startY = y;

    this.target = target;
    this.targetX = target ? target.x : targetX;
    this.targetY = target ? target.y : targetY;

    this.speed = speed;
    this.damage = damage;
    this.flightTime = flightTime;
    this.elapsed = 0;
    this.arcHeight = 0;

    this.splashRadius = splashRadius;
    this.slowFactor = slowFactor;
    this.slowDuration = slowDuration;
    this.armorShred = armorShred;
    this.stunDuration = stunDuration;
    this.pierceRemaining = pierceCount;
    this.armorIgnore = armorIgnore;
    this.color = color;

    this.angle = Math.atan2(this.targetY - y, this.targetX - x);
    this.spinAngle = Math.random() * Math.PI * 2;
    this.trail = [];
    this.hitSet = new Set();
    this.maxDistance = 420;
    this.traveled = 0;
    this.dead = false;
  }

  update(dt, context) {
    if (this.dead) return;

    if (this.kind === 'yarn') {
      this.updateYarn(dt, context);
    } else if (this.kind === 'mortar') {
      this.updateMortar(dt, context);
    } else if (this.kind === 'pierce') {
      this.updatePierce(dt, context);
    }
  }

  updateYarn(dt, context) {
    if (this.target && !this.target.dead && !this.target.reachedGoal) {
      this.targetX = this.target.x;
      this.targetY = this.target.y;
    }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();

    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dt;
    this.spinAngle += dt * 14;

    if (dist <= Math.max(14, step)) {
      this.x = this.targetX;
      this.y = this.targetY;
      context.resolveYarnImpact(this);
      this.dead = true;
      return;
    }

    this.angle = Math.atan2(dy, dx);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }

  updateMortar(dt, context) {
    this.elapsed += dt;
    this.spinAngle += dt * 9;

    const t = Math.min(1, this.elapsed / this.flightTime);
    this.x = this.startX + (this.targetX - this.startX) * t;
    this.y = this.startY + (this.targetY - this.startY) * t;
    // Parabolik yükseklik (gölge ile mermi arasındaki fark için)
    this.arcHeight = 4 * 62 * t * (1 - t);

    if (t >= 1) {
      context.resolveMortarImpact(this);
      this.dead = true;
    }
  }

  updatePierce(dt, context) {
    const step = this.speed * dt;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 6) this.trail.shift();

    this.x += Math.cos(this.angle) * step;
    this.y += Math.sin(this.angle) * step;
    this.traveled += step;

    for (const pest of context.pests) {
      if (pest.dead || pest.reachedGoal || this.hitSet.has(pest.id)) continue;
      const dist = Math.hypot(pest.x - this.x, pest.y - this.y);
      if (dist <= pest.radius + 10) {
        this.hitSet.add(pest.id);
        context.resolvePierceHit(this, pest);
        this.pierceRemaining--;
        if (this.pierceRemaining <= 0) {
          this.dead = true;
          return;
        }
      }
    }

    if (
      this.traveled >= this.maxDistance ||
      this.x < -30 ||
      this.x > context.worldWidth + 30 ||
      this.y < -30 ||
      this.y > context.worldHeight + 30
    ) {
      this.dead = true;
    }
  }
}
