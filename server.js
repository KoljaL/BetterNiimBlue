import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT) || 3000;
const host = '0.0.0.0';

const blockedPrefixes = ['/node_modules/', '/.git/'];
const blockedPaths = new Set(['/server.js', '/package.json', '/package-lock.json']);

app.use((req, res, next) => {
  if (blockedPaths.has(req.path) || blockedPrefixes.some((prefix) => req.path.startsWith(prefix))) {
    return res.status(404).end();
  }
  next();
});

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      }
    },
  }),
);

app.listen(port, host, () => {
  console.log(`BetterNiimBlue listening on http://${host}:${port}`);
});
