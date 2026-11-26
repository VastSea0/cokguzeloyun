import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

const args = new Set(process.argv.slice(2));
const shouldOpenBrowser = args.has('--open') && !args.has('--no-open');
const preferredPort = Number(process.env.PORT) || 5173;
const host = process.env.HOST || '127.0.0.1';

function openInBrowser(url) {
  let command;
  let cmdArgs;

  if (process.platform === 'darwin') {
    command = 'open';
    cmdArgs = [url];
  } else if (process.platform === 'win32') {
    command = 'cmd';
    cmdArgs = ['/c', 'start', '', url];
  } else {
    command = 'xdg-open';
    cmdArgs = [url];
  }

  const child = spawn(command, cmdArgs, {
    stdio: 'ignore',
    detached: true,
  });
  child.on('error', () => {});
  child.unref();
}

function createStaticServer() {
  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', `http://${host}`);
      const rawPathname = decodeURIComponent(parsedUrl.pathname);
      const relativePath = rawPathname === '/' ? 'index.html' : rawPathname.replace(/^\/+/, '');
      const filePath = path.resolve(ROOT_DIR, relativePath);

      // Dizin dışına çıkışı engelle
      if (!filePath.startsWith(ROOT_DIR + path.sep) && filePath !== path.join(ROOT_DIR, 'index.html')) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Erişim reddedildi.');
        return;
      }

      const info = await stat(filePath).catch(() => null);
      if (!info || !info.isFile()) {
        if (rawPathname === '/favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Dosya bulunamadı.');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      });

      createReadStream(filePath).pipe(res);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Sunucu hatası.');
    }
  });
}

function startListening(port, attemptsLeft = 10) {
  const server = createStaticServer();

  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      startListening(port + 1, attemptsLeft - 1);
      return;
    }
    console.error(`Sunucu başlatılamadı: ${err.message}`);
    process.exit(1);
  });

  server.listen(port, host, () => {
    const url = `http://${host}:${port}/`;
    console.log('');
    console.log('  Pati Nöbeti — Yerel Oyun Sunucusu');
    console.log(`  Adres : ${url}`);
    console.log('  Çıkış : Ctrl+C');
    console.log('');

    if (shouldOpenBrowser) {
      openInBrowser(url);
    }
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startListening(preferredPort);
