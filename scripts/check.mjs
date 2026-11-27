import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function collectJsFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      results.push(full);
    }
  }
  return results;
}

const jsFiles = collectJsFiles(ROOT_DIR);
for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const html = readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));

const domConsumerFiles = ['src/core/Game.js', 'src/ui/MenuManager.js'];
let totalBindings = 0;

for (const rel of domConsumerFiles) {
  const src = readFileSync(path.join(ROOT_DIR, rel), 'utf8');
  const jsIds = [...src.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
  totalBindings += jsIds.length;
  for (const id of jsIds) {
    if (!htmlIds.has(id)) {
      console.error(`Eksik DOM id (${rel}): #${id}`);
      process.exit(1);
    }
  }
}

console.log(`Doğrulama başarılı: ${jsFiles.length} modül ve ${totalBindings} arayüz bağlantısı kontrol edildi.`);
