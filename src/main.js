import { Game } from './core/Game.js';

const game = new Game();

window.patiGoBack = () => game.goBack(true);

let hidden = document.hidden;
let nativeBackground = false;
function syncVisibility() {
  const next = document.hidden || nativeBackground;
  if (next === hidden) return;
  hidden = next;
  if (hidden) {
    game.pauseInBackground();
    game.sound.ctx?.suspend().catch(() => {});
  } else {
    previousTime = performance.now();
    game.sound.ctx?.resume().catch(() => {});
  }
}

document.addEventListener('visibilitychange', syncVisibility);
window.addEventListener('pati-background', () => {
  nativeBackground = true;
  syncVisibility();
});
window.addEventListener('pati-foreground', () => {
  nativeBackground = false;
  syncVisibility();
});

let previousTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - previousTime) / 1000;
  previousTime = now;

  // Sekme değişimlerinde aşırı fizik sıçramasını önlemek için üst sınır uygula
  const dt = Math.min(0.05, Math.max(0, rawDt));
  if (!hidden) game.tick(dt);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
