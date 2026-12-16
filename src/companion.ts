import { randomBytes } from 'crypto';
import { createServer } from 'http';

// Only short-lived RTC/RTM tokens belong in the companion document.
// REST authentication and the stop operation remain in the extension host.
export async function startCompanion(html: string, stop: () => Promise<void>) {
  const route = '/' + randomBytes(32).toString('hex');
  let origin = '';
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.headers.host !== new URL(origin).host) {
      res.writeHead(403).end();
      return;
    }
    if (req.method === 'GET' && req.url === route && !req.headers.origin) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(html);
      return;
    }
    if (req.method === 'POST' && req.url === route + '/stop' && req.headers.origin === origin) {
      try {
        await stop();
        res.writeHead(204).end();
      } catch {
        res.writeHead(502).end();
      }
      return;
    }
    res.writeHead(403).end();
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') return reject(new Error('Companion failed to bind.'));
      origin = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
  server.unref();
  return { url: origin + route, close: () => server.close() };
}
