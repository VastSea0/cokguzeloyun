/**
 * Kedilerin fırlattığı mermi türleri:
 * - 'yarn': Siyam yün yumağı
 * - 'thorn': Smokin gül dikeni (kanama + zayıflatma)
 * - 'mortar': Sarman kozalak havanı (ve Sv.4B salkım şarapneli)
 * - 'pierce': Van tüy-mızrağı (doğrusal delici)
 * - 'trapPouch': Calico kedi nanesi kesesi (patikada kalıcı bulut açar)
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
    bleedDps = 0,
    bleedDuration = 0,
    exposeBonus = 0,
    armorShred = 0,
    stunDuration = 0,
    clusterCount = 0,
    isClusterChild = false,
    pierceCount = 1,
    armorIgnore = 0,
    bossAirBonus = 0,
    trapRadius = 56,
    trapDuration = 4.0,
    trapSlow = 0.25,
    trapGoldBonus = 0.35,
    trapArmorMelt = 0,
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
    this.bleedDps = bleedDps;
    this.bleedDuration = bleedDuration;
    this.exposeBonus = exposeBonus;
    this.armorShred = armorShred;
    this.stunDuration = stunDuration;
    this.clusterCount = clusterCount;
    this.isClusterChild = isClusterChild;

    this.pierceRemaining = pierceCount;
    this.armorIgnore = armorIgnore;
    this.bossAirBonus = bossAirBonus;

    this.trapRadius = trapRadius;
    this.trapDuration = trapDuration;
    this.trapSlow = trapSlow;
    this.trapGoldBonus = trapGoldBonus;
    this.trapArmorMelt = trapArmorMelt;

    this.color = color;
    this.angle = Math.atan2(this.targetY - y, this.targetX - x);
    this.spinAngle = Math.random() * Math.PI * 2;
    this.trail = [];
    this.hitSet = new Set();
    this.maxDistance = 470;
    this.traveled = 0;
    this.dead = false;
  }

  update(dt, context) {
    if (this.dead) return;

    switch (this.kind) {
      case 'yarn':
      case 'thorn':
        this.updateHoming(dt, context);
        break;
      case 'mortar':
      case 'trapPouch':
        this.updateParabolic(dt, context);
        break;
      case 'pierce':
        this.updatePierce(dt, context);
        break;
      default:
        this.dead = true;
        break;
    }
  }

  updateHoming(dt, context) {
    if (this.target && !this.target.dead && !this.target.reachedGoal) {
      this.targetX = this.target.x;
      this.targetY = this.target.y;
    }

    this.trail.push({ x: this.x, y: this.y });
    const maxTrail = this.kind === 'yarn' ? 8 : 5;
    if (this.trail.length > maxTrail) this.trail.shift();

    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dt;
    this.spinAngle += dt * 14;

    if (dist <= Math.max(14, step)) {
      this.x = this.targetX;
      this.y = this.targetY;
      if (this.kind === 'yarn') {
        context.resolveYarnImpact(this);
      } else {
        context.resolveThornImpact(this);
      }
      this.dead = true;
      return;
    }

    this.angle = Math.atan2(dy, dx);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }

  updateParabolic(dt, context) {
    this.elapsed += dt;
    this.spinAngle += dt * 9;

    const t = Math.min(1, this.elapsed / this.flightTime);
    this.x = this.startX + (this.targetX - this.startX) * t;
    this.y = this.startY + (this.targetY - this.startY) * t;
    const peak = this.isClusterChild ? 34 : 58;
    this.arcHeight = 4 * peak * t * (1 - t);

    if (t >= 1) {
      if (this.kind === 'mortar') {
        context.resolveMortarImpact(this);
      } else {
        context.resolveTrapLand(this);
      }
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
      if (pest.dead || pest.reachedGoal || pest.isStealthed || this.hitSet.has(pest.id)) continue;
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
