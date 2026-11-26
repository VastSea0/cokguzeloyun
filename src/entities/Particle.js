/**
 * Parçacık varlığı: toz bulutu, tüy, kabuk parçası, ip kırıntısı ve yüzen ödül metinleri.
 */
export class Particle {
  constructor({
    x,
    y,
    vx = 0,
    vy = 0,
    size = 5,
    endSize = 0,
    color = '#f5ead6',
    alpha = 1,
    life = 0.45,
    gravity = 0,
    drag = 2.4,
    rotation = 0,
    spin = 0,
    shape = 'circle', // 'circle' | 'fur' | 'shard' | 'yarn' | 'text'
    text = '',
  }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.endSize = endSize;
    this.color = color;
    this.baseAlpha = alpha;
    this.life = life;
    this.maxLife = life;
    this.gravity = gravity;
    this.drag = drag;
    this.rotation = rotation;
    this.spin = spin;
    this.shape = shape;
    this.text = text;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      return;
    }

    const damping = Math.exp(-this.drag * dt);
    this.vx *= damping;
    this.vy = this.vy * damping + this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rotation += this.spin * dt;
  }

  get progress() {
    return 1 - Math.max(0, this.life) / this.maxLife;
  }
}
