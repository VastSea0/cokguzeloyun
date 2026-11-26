import { SELL_REFUND_RATIO } from '../data/cats.js';
import { Projectile } from './Projectile.js';

let nextCatId = 1;

const YARN_COLORS = ['#2f7c79', '#c95349', '#d48a29', '#6e589c'];

/**
 * Izgara karesine yerleştirilmiş savunmacı kedi varlığı.
 * Bekleme animasyonu (nefes, kuyruk, kulak seğirmesi, göz kırpma), hedefleme, saldırı ve yükseltme içerir.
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

    this.levelIndex = 0;
    this.totalSpent = typeConfig.cost;
    this.kills = 0;
    this.priority = 'first'; // 'first' | 'strong' | 'fast' | 'close'

    this.angle = 0;
    this.cooldown = 0.08;

    // Prosedürel canlılık durumları
    this.animTime = Math.random() * 10;
    this.earTwitchCooldown = 1.8 + Math.random() * 3.2;
    this.earTwitchProgress = 0;
    this.earTwitchSide = 1;

    this.blinkCooldown = 2.4 + Math.random() * 3.5;
    this.blinkTimer = 0;

    // Yerleştirme yaylanması ve saldırı hamlesi
    this.placeTimer = 0;
    this.placeDuration = 0.36;

    this.attackTimer = 0;
    this.attackDuration = 0.24;
    this.swipeSide = 1;
    this.shotCounter = 0;
  }

  get level() {
    return this.levelIndex + 1;
  }

  get stats() {
    return this.config.levels[this.levelIndex];
  }

  get nextStats() {
    return this.config.levels[this.levelIndex + 1] || null;
  }

  get sellValue() {
    return Math.round(this.totalSpent * SELL_REFUND_RATIO);
  }

  getRangePx(tileSize) {
    return this.stats.range * tileSize;
  }

  canUpgrade() {
    return this.levelIndex < this.config.levels.length - 1;
  }

  upgrade() {
    if (!this.canUpgrade()) return false;
    const next = this.nextStats;
    this.levelIndex++;
    this.totalSpent += next.upgradeCost;
    this.placeTimer = 0;
    return true;
  }

  selectTarget(pests, tileSize) {
    const rangePx = this.getRangePx(tileSize);
    const rangeSq = rangePx * rangePx;
    let best = null;
    let bestScore = -Infinity;

    for (const pest of pests) {
      if (pest.dead || pest.reachedGoal) continue;
      const dx = pest.x - this.x;
      const dy = pest.y - this.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > rangeSq) continue;

      let score = 0;
      switch (this.priority) {
        case 'strong':
          score = pest.hp * 10 + pest.armor * 80 + pest.pathProgress * 0.05;
          break;
        case 'fast':
          score = pest.currentSpeed * 12 + pest.pathProgress * 0.1;
          break;
        case 'close':
          score = -distSq;
          break;
        case 'first':
        default:
          score = pest.pathProgress;
          break;
      }

      if (score > bestScore) {
        bestScore = score;
        best = pest;
      }
    }

    return best;
  }

  update(dt, context) {
    this.animTime += dt;

    if (this.placeTimer < this.placeDuration) {
      this.placeTimer = Math.min(this.placeDuration, this.placeTimer + dt);
    }

    // Kulak seğirmesi
    this.earTwitchCooldown -= dt;
    if (this.earTwitchCooldown <= 0) {
      this.earTwitchCooldown = 2.5 + Math.random() * 4.2;
      this.earTwitchProgress = 1;
      this.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
    }
    if (this.earTwitchProgress > 0) {
      this.earTwitchProgress = Math.max(0, this.earTwitchProgress - dt * 5.5);
    }

    // Göz kırpma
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

    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }

    const target = this.selectTarget(context.pests, context.tileSize);
    if (target) {
      const desiredAngle = Math.atan2(target.y - this.y, target.x - this.x);
      this.angle = smoothAngle(this.angle, desiredAngle, Math.min(1, dt * 13));

      if (this.cooldown <= 0) {
        this.performAttack(target, context);
        this.cooldown = 1 / this.stats.fireRate;
      }
    }
  }

  performAttack(target, context) {
    const stats = this.stats;
    this.shotCounter++;
    this.swipeSide *= -1;
    this.attackDuration = Math.min(0.28, 0.55 / stats.fireRate);
    this.attackTimer = this.attackDuration;

    context.sound.playAttack(this.typeId);

    const muzzleDist = 20;
    const mx = this.x + Math.cos(this.angle) * muzzleDist;
    const my = this.y + Math.sin(this.angle) * muzzleDist;

    if (this.config.attackStyle === 'melee') {
      context.resolveMeleeSlash(this, target);
      return;
    }

    if (this.config.attackStyle === 'yarn') {
      const yarnColor = YARN_COLORS[this.shotCounter % YARN_COLORS.length];
      context.spawnProjectile(
        new Projectile({
          kind: 'yarn',
          ownerCat: this,
          x: mx,
          y: my,
          target,
          speed: stats.projectileSpeed,
          damage: stats.damage,
          slowFactor: stats.slowFactor,
          slowDuration: stats.slowDuration,
          splashRadius: stats.splashRadius,
          color: yarnColor,
        })
      );
      return;
    }

    if (this.config.attackStyle === 'mortar') {
      // Hareketli haşereye hafif önleme (lead) hesabı
      const leadSeconds = stats.flightTime * 0.42;
      const leadX = target.x + Math.cos(target.angle) * target.currentSpeed * leadSeconds;
      const leadY = target.y + Math.sin(target.angle) * target.currentSpeed * leadSeconds;

      context.spawnProjectile(
        new Projectile({
          kind: 'mortar',
          ownerCat: this,
          x: mx,
          y: my,
          targetX: leadX,
          targetY: leadY,
          damage: stats.damage,
          flightTime: stats.flightTime,
          splashRadius: stats.splashRadius,
          armorShred: stats.armorShred,
          stunDuration: stats.stunDuration,
        })
      );
      return;
    }

    if (this.config.attackStyle === 'pierce') {
      context.spawnProjectile(
        new Projectile({
          kind: 'pierce',
          ownerCat: this,
          x: mx,
          y: my,
          targetX: target.x,
          targetY: target.y,
          speed: stats.projectileSpeed,
          damage: stats.damage,
          pierceCount: stats.pierceCount,
          armorIgnore: stats.armorIgnore,
        })
      );
    }
  }
}

function smoothAngle(current, target, t) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}
