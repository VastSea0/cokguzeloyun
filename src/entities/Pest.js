let nextPestId = 1;

/**
 * Gelişmiş haşere varlığı:
 * Uçma, kamuflaj, sıçrama, yarı canda zırh küresi, şifa aurası,
 * kedi yavaşlatan reçine tükürüğü, bölünme ve kükreme içerir.
 */
export class Pest {
  constructor(typeConfig, waypoints, hpScale = 1, speedScale = 1, spawnOverride = null) {
    this.id = nextPestId++;
    this.typeId = typeConfig.id;
    this.name = typeConfig.name;
    this.tag = typeConfig.tag || '';
    this.isBoss = Boolean(typeConfig.isBoss);
    this.flying = Boolean(typeConfig.flying);
    this.palette = typeConfig.palette;
    this.radius = typeConfig.radius;

    this.maxHp = Math.max(8, Math.round(typeConfig.maxHp * hpScale));
    this.hp = this.maxHp;
    this.baseSpeed = typeConfig.speed * speedScale;
    this.baseArmor = typeConfig.armor;
    this.armor = typeConfig.armor;
    this.reward = typeConfig.reward;
    this.lifeDamage = typeConfig.lifeDamage;

    this.leaper = Boolean(typeConfig.leaper);
    this.leapCooldown = 1.9 + Math.random() * 1.2;
    this.leapTimer = 0;

    this.curlsOnHalfHp = Boolean(typeConfig.curlsOnHalfHp);
    this.hasCurled = false;
    this.curlTimer = 0;

    this.hasStealth = Boolean(typeConfig.stealth);
    this.revealTimer = 0;
    this.proximityRevealed = false;

    this.healsAllies = Boolean(typeConfig.healsAllies);
    this.healCooldown = 1.4 + Math.random() * 0.6;

    this.websCats = Boolean(typeConfig.websCats);
    this.webCooldown = 2.2 + Math.random() * 1.0;

    this.ralliesAllies = Boolean(typeConfig.ralliesAllies);
    this.rallyCooldown = 3.8;
    this.rallyBoostTimer = 0;

    this.spawnOnDeath = typeConfig.spawnOnDeath || null;

    this.waypoints = waypoints;
    if (spawnOverride) {
      this.x = spawnOverride.x;
      this.y = spawnOverride.y;
      this.waypointIndex = spawnOverride.waypointIndex;
      this.pathProgress = spawnOverride.pathProgress;
      this.angle = spawnOverride.angle || 0;
    } else {
      this.waypointIndex = 1;
      this.x = waypoints[0].x;
      this.y = waypoints[0].y;
      this.pathProgress = 0;
      this.angle =
        waypoints.length > 1
          ? Math.atan2(waypoints[1].y - this.y, waypoints[1].x - this.x)
          : 0;
    }

    this.walkCycle = Math.random() * Math.PI * 2;
    this.wingPhase = Math.random() * Math.PI * 2;
    this.wobbleSeed = Math.random() * 10;

    this.hitFlash = 0;
    this.hitJolt = 0;
    this.slowTimer = 0;
    this.slowFactor = 0;
    this.stunTimer = 0;

    this.bleedDps = 0;
    this.bleedTimer = 0;
    this.bleedAccum = 0;
    this.bleedOwner = null;

    this.exposeBonus = 0;
    this.exposeTimer = 0;

    this.catnipBonus = 0;
    this.catnipTimer = 0;

    this.dead = false;
    this.reachedGoal = false;
  }

  get isStealthed() {
    return this.hasStealth && this.revealTimer <= 0 && !this.proximityRevealed;
  }

  get isCurled() {
    return this.curlTimer > 0;
  }

  get isBleeding() {
    return this.bleedTimer > 0;
  }

  get isSlowed() {
    return this.slowTimer > 0.02;
  }

  get effectiveArmor() {
    return this.armor + (this.isCurled ? 22 : 0);
  }

  get currentSpeed() {
    if (this.stunTimer > 0) return 0;
    let mult = 1;
    if (this.slowTimer > 0) {
      mult *= Math.max(0.24, 1 - this.slowFactor);
    }
    if (this.leapTimer > 0) {
      mult *= 2.1;
    }
    if (this.isCurled) {
      mult *= 1.22;
    }
    if (this.rallyBoostTimer > 0) {
      mult *= 1.28;
    }
    return this.baseSpeed * mult;
  }

  reveal(duration = 2.5) {
    if (this.hasStealth) {
      this.revealTimer = Math.max(this.revealTimer, duration);
    }
  }

  receiveHeal(rawHeal) {
    if (this.dead || this.hp >= this.maxHp) return 0;
    // Hırçın Smokin kanaması iyileşmeyi %70 keser
    const mult = this.isBleeding ? 0.3 : 1;
    const actual = Math.max(1, Math.round(rawHeal * mult));
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + actual);
    return this.hp - before;
  }

  applySlow(factor, duration) {
    const effectiveFactor = this.isBoss ? factor * 0.5 : factor;
    if (effectiveFactor >= this.slowFactor || this.slowTimer <= 0.25) {
      this.slowFactor = Math.max(this.slowFactor, effectiveFactor);
      this.slowTimer = Math.max(this.slowTimer, duration);
    }
    if (effectiveFactor >= 0.3) {
      this.leapTimer = 0;
    }
  }

  applyStun(duration) {
    if (!duration || duration <= 0) return;
    const effective = this.isBoss ? duration * 0.35 : duration;
    this.stunTimer = Math.max(this.stunTimer, effective);
  }

  applyBleed(dps, duration, ownerCat) {
    if (dps >= this.bleedDps || this.bleedTimer <= 0.4) {
      this.bleedDps = Math.max(this.bleedDps, dps);
      this.bleedOwner = ownerCat || this.bleedOwner;
    }
    this.bleedTimer = Math.max(this.bleedTimer, duration);
  }

  applyExpose(bonus, duration) {
    if (bonus <= 0) return;
    this.exposeBonus = Math.max(this.exposeBonus, bonus);
    this.exposeTimer = Math.max(this.exposeTimer, duration);
  }

  applyCatnipMark(goldBonus, duration) {
    this.catnipBonus = Math.max(this.catnipBonus, goldBonus);
    this.catnipTimer = Math.max(this.catnipTimer, duration);
    this.reveal(1.4);
  }

  getRewardAmount() {
    const mult = this.catnipTimer > 0 ? 1 + this.catnipBonus : 1;
    return Math.max(1, Math.round(this.reward * mult));
  }

  takeDamage(rawDamage, { ignoreArmor = 0, armorShred = 0, isDoT = false } = {}) {
    if (this.dead) return { dealt: 0, killed: false, resisted: false };

    if (armorShred > 0 && this.armor > 0) {
      this.armor = Math.max(0, this.armor - armorShred);
    }

    const vulnMult = this.exposeTimer > 0 ? 1 + this.exposeBonus : 1;
    const scaledRaw = rawDamage * vulnMult;

    const totalArmor = this.effectiveArmor * (1 - Math.min(1, Math.max(0, ignoreArmor)));
    const minDamage = isDoT ? 1 : Math.max(2, Math.round(scaledRaw * 0.16));
    const dealt = Math.max(minDamage, Math.round(scaledRaw - (isDoT ? 0 : totalArmor)));
    const resisted = !isDoT && totalArmor >= 6 && ignoreArmor < 0.5;

    this.hp = Math.max(0, this.hp - dealt);

    if (!isDoT) {
      this.hitFlash = 0.11;
      this.hitJolt = 1;
      this.reveal(1.5);
    }

    if (this.curlsOnHalfHp && !this.hasCurled && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this.hasCurled = true;
      this.curlTimer = 2.4;
    }

    if (this.hp <= 0) {
      this.dead = true;
    }

    return { dealt, killed: this.dead, resisted };
  }

  update(dt, callbacks = null) {
    if (this.dead || this.reachedGoal) return;

    this.wingPhase += dt * 42;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.hitJolt > 0) this.hitJolt = Math.max(0, this.hitJolt - dt * 8);
    if (this.revealTimer > 0) this.revealTimer = Math.max(0, this.revealTimer - dt);
    if (this.curlTimer > 0) this.curlTimer = Math.max(0, this.curlTimer - dt);
    if (this.rallyBoostTimer > 0) this.rallyBoostTimer = Math.max(0, this.rallyBoostTimer - dt);
    if (this.catnipTimer > 0) this.catnipTimer = Math.max(0, this.catnipTimer - dt);

    if (this.exposeTimer > 0) {
      this.exposeTimer = Math.max(0, this.exposeTimer - dt);
      if (this.exposeTimer === 0) this.exposeBonus = 0;
    }

    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer === 0) this.slowFactor = 0;
    }

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
    }

    if (this.leapTimer > 0) {
      this.leapTimer = Math.max(0, this.leapTimer - dt);
    } else if (this.leaper && !this.isSlowed && this.stunTimer <= 0) {
      this.leapCooldown -= dt;
      if (this.leapCooldown <= 0) {
        this.leapCooldown = 2.4 + Math.random() * 1.1;
        this.leapTimer = 0.3;
      }
    }

    if (this.healsAllies && this.stunTimer <= 0) {
      this.healCooldown -= dt;
      if (this.healCooldown <= 0) {
        this.healCooldown = 1.65;
        if (callbacks && callbacks.onHealerPulse) {
          callbacks.onHealerPulse(this);
        }
      }
    }

    if (this.websCats && this.stunTimer <= 0) {
      this.webCooldown -= dt;
      if (this.webCooldown <= 0) {
        this.webCooldown = 2.9;
        if (callbacks && callbacks.onSpitWeb) {
          callbacks.onSpitWeb(this);
        }
      }
    }

    if (this.ralliesAllies && this.stunTimer <= 0) {
      this.rallyCooldown -= dt;
      if (this.rallyCooldown <= 0) {
        this.rallyCooldown = 5.0;
        if (callbacks && callbacks.onBossRally) {
          callbacks.onBossRally(this);
        }
      }
    }

    if (this.bleedTimer > 0) {
      this.bleedTimer = Math.max(0, this.bleedTimer - dt);
      this.bleedAccum += dt;
      while (this.bleedAccum >= 0.25 && !this.dead) {
        this.bleedAccum -= 0.25;
        const tickDmg = Math.max(1, Math.round(this.bleedDps * 0.25));
        if (callbacks && callbacks.onBleedTick) {
          callbacks.onBleedTick(this, tickDmg, this.bleedOwner);
        } else {
          this.takeDamage(tickDmg, { ignoreArmor: 1, isDoT: true });
        }
      }
      if (this.bleedTimer === 0) {
        this.bleedDps = 0;
      }
    }

    if (this.dead) return;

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
