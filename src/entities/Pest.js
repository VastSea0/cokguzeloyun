let nextPestId = 1;

/**
 * Patika üzerinde ilerleyen haşere varlığı.
 * Yürüyüş döngüsü, yavaşlatma, sarsılma, zırh aşınması ve anlık hasar parlaması (hit flash) içerir.
 */
export class Pest {
  constructor(typeConfig, waypoints, hpScale = 1) {
    this.id = nextPestId++;
    this.typeId = typeConfig.id;
    this.name = typeConfig.name;
    this.isBoss = Boolean(typeConfig.isBoss);
    this.palette = typeConfig.palette;
    this.radius = typeConfig.radius;

    this.maxHp = Math.round(typeConfig.maxHp * hpScale);
    this.hp = this.maxHp;
    this.baseSpeed = typeConfig.speed;
    this.baseArmor = typeConfig.armor;
    this.armor = typeConfig.armor;
    this.reward = typeConfig.reward;
    this.lifeDamage = typeConfig.lifeDamage;

    this.waypoints = waypoints;
    this.waypointIndex = 1;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.angle = 0;

    if (waypoints.length > 1) {
      this.angle = Math.atan2(waypoints[1].y - this.y, waypoints[1].x - this.x);
    }

    this.pathProgress = 0;
    this.walkCycle = Math.random() * Math.PI * 2;
    this.wobbleSeed = Math.random() * 10;

    // Görsel ve durum zamanlayıcıları
    this.hitFlash = 0;
    this.hitJolt = 0;
    this.slowTimer = 0;
    this.slowFactor = 0;
    this.stunTimer = 0;

    this.dead = false;
    this.reachedGoal = false;
  }

  get currentSpeed() {
    if (this.stunTimer > 0) return 0;
    const mult = this.slowTimer > 0 ? Math.max(0.25, 1 - this.slowFactor) : 1;
    return this.baseSpeed * mult;
  }

  get isSlowed() {
    return this.slowTimer > 0.02;
  }

  applySlow(factor, duration) {
    const effectiveFactor = this.isBoss ? factor * 0.55 : factor;
    if (effectiveFactor >= this.slowFactor || this.slowTimer <= 0.25) {
      this.slowFactor = Math.max(this.slowFactor, effectiveFactor);
      this.slowTimer = Math.max(this.slowTimer, duration);
    }
  }

  applyStun(duration) {
    const effective = this.isBoss ? duration * 0.35 : duration;
    this.stunTimer = Math.max(this.stunTimer, effective);
  }

  takeDamage(rawDamage, { ignoreArmor = 0, armorShred = 0 } = {}) {
    if (this.dead) return { dealt: 0, killed: false, resisted: false };

    if (armorShred > 0 && this.armor > 0) {
      this.armor = Math.max(0, this.armor - armorShred);
    }

    const effectiveArmor = this.armor * (1 - Math.min(1, Math.max(0, ignoreArmor)));
    const minDamage = Math.max(2, Math.round(rawDamage * 0.2));
    const dealt = Math.max(minDamage, Math.round(rawDamage - effectiveArmor));
    const resisted = effectiveArmor >= 5 && ignoreArmor < 0.5;

    this.hp = Math.max(0, this.hp - dealt);
    this.hitFlash = 0.115;
    this.hitJolt = 1;

    if (this.hp <= 0) {
      this.dead = true;
    }

    return { dealt, killed: this.dead, resisted };
  }

  update(dt) {
    if (this.dead || this.reachedGoal) return;

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
    }
    if (this.hitJolt > 0) {
      this.hitJolt = Math.max(0, this.hitJolt - dt * 8);
    }
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer === 0) this.slowFactor = 0;
    }
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
    }

    let remainingMove = this.currentSpeed * dt;
    this.walkCycle += remainingMove * 0.22;

    while (remainingMove > 0 && this.waypointIndex < this.waypoints.length) {
      const target = this.waypoints[this.waypointIndex];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 0.001) {
        this.waypointIndex++;
        continue;
      }

      const desiredAngle = Math.atan2(dy, dx);
      this.angle = lerpAngle(this.angle, desiredAngle, Math.min(1, dt * 14));

      if (remainingMove >= dist) {
        this.x = target.x;
        this.y = target.y;
        this.pathProgress += dist;
        remainingMove -= dist;
        this.waypointIndex++;
      } else {
        const ratio = remainingMove / dist;
        this.x += dx * ratio;
        this.y += dy * ratio;
        this.pathProgress += remainingMove;
        remainingMove = 0;
      }
    }

    if (this.waypointIndex >= this.waypoints.length) {
      this.reachedGoal = true;
    }
  }
}

function lerpAngle(current, target, t) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}
