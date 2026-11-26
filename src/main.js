import { Game } from './core/Game.js';

const game = new Game();

let previousTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - previousTime) / 1000;
  previousTime = now;

  // Sekme değişimlerinde aşırı fizik sıçramasını önlemek için üst sınır uygula
  const dt = Math.min(0.05, Math.max(0, rawDt));
  game.tick(dt);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
