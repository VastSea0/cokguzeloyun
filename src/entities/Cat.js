import { CAT_ATTACK_RELEASE, SELL_REFUND_RATIO } from '../data/cats.js';
import { Projectile } from './Projectile.js';

let nextCatId = 1;

const YARN_COLORS = ['#2f7c79', '#c95349', '#d48a29', '#6e589c'];

/**
 * Savunmacı kedi varlığı:
 * Sv.1 -> Sv.3 doğrusal gelişim ve Sv.4'te A / B uzmanlık dalı seçimi,
 * Ankara dost aura güçlendirmeleri ve 8 farklı saldırı arketipi içerir.
 */
export class Cat {
  constructor(typeConfig, col, row, x, y) {
    this.id = nextCatId++;
    this.typeId = typeConfig.id;
    this.config = typeConfig;
    this.col = col;
    this.row = row;
    this.x = x;
    this.y = y;

    this.levelIndex = 0; // 0..2 (Sv.1..Sv.3)
    this.specObj = null; // Sv.4 uzmanlığı seçildiğinde dolar
    this.totalSpent = typeConfig.cost;
    this.kills = 0;
    this.priority = 'first';

    // Ankara kedisi aurasından alınan anlık bonuslar ve düşman reçine yavaşlatması
    this.auraRateBonus = 0;
    this.auraRangeBonus = 0;
    this.auraDamageBonus = 0;
    this.webbedTimer = 0;
    this.webSlowFactor = 0;

    this.angle = 0;
    this.cooldown = 0.08;

    // Canlılık animasyonları
    this.animTime = Math.random() * 10;
    this.earTwitchCooldown = 1.8 + Math.random() * 3.2;
    this.earTwitchProgress = 0;
    this.earTwitchSide = 1;
    this.blinkCooldown = 2.4 + Math.random() * 3.5;
    this.blinkTimer = 0;

    this.placeTimer = 0;
    this.placeDuration = 0.36;
    this.attackTimer = 0;
    this.attackDuration = 0.24;
    this.pendingRelease = false;
    this.trapAim = null;
    this.swipeSide = 1;
    this.shotCounter = 0;
  }

  get level() {
    return this.specObj ? 4 : this.levelIndex + 1;
  }

  get specBranch() {
    return this.specObj ? this.specObj.branch : null;
  }

  get stats() {
    return this.specObj || this.config.levels[this.levelIndex];
  }

  get nextLinearStats() {
    if (this.specObj) return null;
    return this.config.levels[this.levelIndex + 1] || null;
  }

  get isReadyForSpecialization() {
    return !this.specObj && this.levelIndex === this.config.levels.length - 1;
  }

  get isMaxLevel() {
    return Boolean(this.specObj);
  }

  get isBuffed() {
    return this.auraRateBonus > 0.01 || this.auraDamageBonus > 0.01;
  }

  get isWebbed() {
    return this.webbedTimer > 0.05;
  }

  get effectiveDamage() {
    return Math.round(this.stats.damage * (1 + this.auraDamageBonus));
  }

  get effectiveFireRate() {
    const webMult = this.webbedTimer > 0 ? Math.max(0.45, 1 - this.webSlowFactor) : 1;
    return this.stats.fireRate * (1 + this.auraRateBonus) * webMult;
  }

  applyWebSlow(factor = 0.4, duration = 2.6) {
    // Ankara kedisi aurası içindeyse reçine ağı tutunamaz
    if (this.isBuffed || this.typeId === 'ankara') {
      this.webbedTimer = Math.min(0.35, duration * 0.15);
      this.webSlowFactor = factor * 0.4;
      return;
    }
    this.webSlowFactor = Math.max(this.webSlowFactor, factor);
    this.webbedTimer = Math.max(this.webbedTimer, duration);
  }

  get sellValue() {
    return Math.round(this.totalSpent * SELL_REFUND_RATIO);
  }

  getRangePx(tileSize) {
    return this.stats.range * (1 + this.auraRangeBonus) * tileSize;
  }

  resetAuraBuffs() {
    this.auraRateBonus = 0;
    this.auraRangeBonus = 0;
    this.auraDamageBonus = 0;
  }

  applyAuraBuff(rateBonus, rangeBonus, damageBonus) {
    this.auraRateBonus = Math.max(this.auraRateBonus, rateBonus || 0);
    this.auraRangeBonus = Math.max(this.auraRangeBonus, rangeBonus || 0);
    this.auraDamageBonus = Math.max(this.auraDamageBonus, damageBonus || 0);
    if (this.webbedTimer > 0) {
      this.webbedTimer = 0;
      this.webSlowFactor = 0;
    }
  }

  canUpgradeLinear() {
    return !this.specObj && this.levelIndex < this.config.levels.length - 1;
  }

  upgradeLinear() {
    if (!this.canUpgradeLinear()) return false;
    const next = this.nextLinearStats;
    this.levelIndex++;
    this.totalSpent += next.upgradeCost;
    this.placeTimer = 0;
    return true;
  }

  chooseSpecialization(branchKey) {
    if (!this.isReadyForSpecialization) return false;
    const found = this.config.specializations.find((s) => s.branch === branchKey);
    if (!found) return false;
    this.specObj = found;
    this.totalSpent += found.upgradeCost;
    this.placeTimer = 0;
    return true;
  }

  canTargetPest(pest, distSq) {
    if (pest.dead || pest.reachedGoal) return false;
    if (pest.flying && !this.config.canHitFlying) return false;
    // Kamuflajlı örümcekler ancak 115px yakına girdiğinde veya açığa çıktığında hedeflenir
    if (pest.isStealthed && distSq > 115 * 115) return false;
    return true;
  }

  scorePest(pest, distSq) {
    switch (this.priority) {
      case 'strong':
        return pest.hp * 10 + pest.effectiveArmor * 85 + (pest.isBoss ? 5000 : 0);
      case 'fast':
        return pest.currentSpeed * 12 + pest.pathProgress * 0.1;
      case 'close':
        return -distSq;
      case 'first':
      default:
        return pest.pathProgress;
    }
  }

  selectTargets(pests, tileSize, maxCount = 1) {
    const rangePx = this.getRangePx(tileSize);
    const rangeSq = rangePx * rangePx;
    const candidates = [];

    for (const pest of pests) {
      const dx = pest.x - this.x;
      const dy = pest.y - this.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > rangeSq) continue;
      if (!this.canTargetPest(pest, distSq)) continue;
      candidates.push({ pest, score: this.scorePest(pest, distSq) });
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, maxCount).map((c) => c.pest);
  }

  update(dt, context) {
    this.animTime += dt;

    if (this.placeTimer < this.placeDuration) {
      this.placeTimer = Math.min(this.placeDuration, this.placeTimer + dt);
    }

    this.earTwitchCooldown -= dt;
    if (this.earTwitchCooldown <= 0) {
      this.earTwitchCooldown = 2.5 + Math.random() * 4.2;
      this.earTwitchProgress = 1;
      this.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
    }
    if (this.earTwitchProgress > 0) {
      this.earTwitchProgress = Math.max(0, this.earTwitchProgress - dt * 5.5);
    }

    this.blinkCooldown -= dt;
    if (this.blinkCooldown <= 0) {
      this.blinkCooldown = 2.8 + Math.random() * 4.4;
      this.blinkTimer = 0.13;
    }
    if (this.blinkTimer > 0) {
      this.blinkTimer = Math.max(0, this.blinkTimer - dt);
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
    }

    if (this.webbedTimer > 0) {
      this.webbedTimer = Math.max(0, this.webbedTimer - dt);
      if (this.webbedTimer === 0) this.webSlowFactor = 0;
    }

    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }

    // Calico tuzakçı patikada haşere olmasa bile dalga aktifken menzilindeki patikaya tuzak atabilir
    if (this.config.attackStyle === 'trap') {
      this.updateTrapLayer(dt, context);
      return;
    }

    const wantedCount = this.stats.multiShot || 1;
    const targets = this.selectTargets(context.pests, context.tileSize, wantedCount);

    if (this.isReleaseDue()) {
      this.pendingRelease = false;
      if (targets.length > 0) {
        this.angle = Math.atan2(targets[0].y - this.y, targets[0].x - this.x);
        this.releaseAttack(targets, context);
      }
    }

    if (targets.length > 0) {
      const mainTarget = targets[0];
      const desiredAngle = Math.atan2(mainTarget.y - this.y, mainTarget.x - this.x);
      this.angle = smoothAngle(this.angle, desiredAngle, Math.min(1, dt * 13));

      if (this.cooldown <= 0) {
        this.beginAttack();
      }
    }
  }

  updateTrapLayer(dt, context) {
    if (this.isReleaseDue()) {
      this.pendingRelease = false;
      const aim = this.trapAim;
      this.trapAim = null;
      this.shotCounter++;
      this.angle = Math.atan2(aim.y - this.y, aim.x - this.x);
      context.sound.playAttack(this.typeId);
      const st = this.stats;
      context.spawnProjectile(new Projectile({
        kind: 'trapPouch',
        ownerCat: this,
        x: this.x + Math.cos(this.angle) * 18,
        y: this.y + Math.sin(this.angle) * 18,
        targetX: aim.x,
        targetY: aim.y,
        flightTime: 0.36,
        damage: this.effectiveDamage,
        trapRadius: st.trapRadius,
        trapDuration: st.trapDuration,
        trapSlow: st.trapSlow,
        trapGoldBonus: st.goldBonus,
        trapArmorMelt: st.trapArmorMelt || 0,
      }));
    }

    let aim = this.trapAim || this.selectTargets(context.pests, context.tileSize)[0];
    if (!aim && context.waveActive) {
      const rangePx = this.getRangePx(context.tileSize);
      const path = context.pathPoints.filter(pt => Math.hypot(pt.x - this.x, pt.y - this.y) <= rangePx);
      if (path.length) aim = path[this.shotCounter % path.length];
    }

    if (!aim) return;
    const desiredAngle = Math.atan2(aim.y - this.y, aim.x - this.x);
    this.angle = smoothAngle(this.angle, desiredAngle, Math.min(1, dt * 10));

    if (this.cooldown <= 0) {
      this.trapAim = { x: aim.x, y: aim.y };
      this.beginAttack();
    }
  }

  beginAttack() {
    this.swipeSide *= -1;
    this.attackDuration = Math.min(0.32, 0.55 / this.effectiveFireRate);
    this.attackTimer = this.attackDuration;
    this.pendingRelease = true;
    this.cooldown = 1 / this.effectiveFireRate;
  }

  isReleaseDue() {
    return this.pendingRelease &&
      this.attackTimer <= this.attackDuration * (1 - CAT_ATTACK_RELEASE[this.typeId]);
  }

  releaseAttack(targets, context) {
    const stats = this.stats;
    const dmg = this.effectiveDamage;
    const primary = targets[0];

    this.shotCounter++;
    context.sound.playAttack(this.typeId);

    const muzzleDist = 20;
    const mx = this.x + Math.cos(this.angle) * muzzleDist;
    const my = this.y + Math.sin(this.angle) * muzzleDist;

    switch (this.config.attackStyle) {
      case 'melee':
        context.resolveMeleeSlash(this, primary, dmg);
        break;

      case 'yarn':
        for (const t of targets) {
          const yarnColor = YARN_COLORS[(this.shotCounter + t.id) % YARN_COLORS.length];
          context.spawnProjectile(
            new Projectile({
              kind: 'yarn',
              ownerCat: this,
              x: mx,
              y: my,
              target: t,
              speed: stats.projectileSpeed,
              damage: dmg,
              slowFactor: stats.slowFactor,
              slowDuration: stats.slowDuration,
              stunDuration: stats.stunDuration || 0,
              splashRadius: stats.splashRadius,
              color: yarnColor,
            })
          );
        }
        break;

      case 'thorn':
        for (const t of targets) {
          context.spawnProjectile(
            new Projectile({
              kind: 'thorn',
              ownerCat: this,
              x: mx,
              y: my,
              target: t,
              speed: stats.projectileSpeed,
              damage: dmg,
              bleedDps: Math.round(stats.bleedDps * (1 + this.auraDamageBonus)),
              bleedDuration: stats.bleedDuration,
              exposeBonus: stats.exposeBonus,
              color: '#3e8c47',
            })
          );
        }
        break;

      case 'mortar': {
        const leadSeconds = stats.flightTime * 0.42;
        const leadX = primary.x + Math.cos(primary.angle) * primary.currentSpeed * leadSeconds;
        const leadY = primary.y + Math.sin(primary.angle) * primary.currentSpeed * leadSeconds;
        context.spawnProjectile(
          new Projectile({
            kind: 'mortar',
            ownerCat: this,
            x: mx,
            y: my,
            targetX: leadX,
            targetY: leadY,
            damage: dmg,
            flightTime: stats.flightTime,
            splashRadius: stats.splashRadius,
            armorShred: stats.armorShred,
            stunDuration: stats.stunDuration,
            clusterCount: stats.clusterCount || 0,
          })
        );
        break;
      }

      case 'support':
        context.resolveSupportPulse(this, dmg);
        break;

      case 'pierce':
        context.spawnProjectile(
          new Projectile({
            kind: 'pierce',
            ownerCat: this,
            x: mx,
            y: my,
            targetX: primary.x,
            targetY: primary.y,
            speed: stats.projectileSpeed,
            damage: dmg,
            pierceCount: stats.pierceCount,
            armorIgnore: stats.armorIgnore,
            bossAirBonus: stats.bossAirBonus || 0,
          })
        );
        break;

      case 'chain':
        context.resolveChainLightning(this, primary, dmg);
        break;

      default:
        break;
    }
  }
}

function smoothAngle(current, target, t) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}
