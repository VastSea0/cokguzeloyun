/**
 * Balık Maması (kaynak), Kiler Canı ve toplam av istatistiklerini yönetir.
 */
export class Economy {
  constructor({ initialFood = 165, initialLives = 20, onChange = null } = {}) {
    this.initialFood = initialFood;
    this.initialLives = initialLives;
    this.onChange = onChange;

    this.food = initialFood;
    this.lives = initialLives;
    this.maxLives = initialLives;
    this.totalKills = 0;
  }

  configureDifficulty({ startFood, startLives }) {
    this.initialFood = startFood;
    this.initialLives = startLives;
    this.maxLives = startLives;
  }

  reset() {
    this.food = this.initialFood;
    this.lives = this.initialLives;
    this.totalKills = 0;
    this.notify();
  }

  canAfford(cost) {
    return this.food >= cost;
  }

  spend(cost) {
    if (!this.canAfford(cost)) return false;
    this.food -= cost;
    this.notify();
    return true;
  }

  earn(amount) {
    if (amount <= 0) return;
    this.food += Math.round(amount);
    this.notify();
  }

  loseLives(amount) {
    this.lives = Math.max(0, this.lives - amount);
    this.notify();
    return this.lives <= 0;
  }

  recordKill() {
    this.totalKills += 1;
    this.notify();
  }

  notify() {
    if (typeof this.onChange === 'function') {
      this.onChange(this);
    }
  }
}
