// The web side: pages, the API, and live updates (Server-Sent Events).
import { createHash, randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS, problem } from './rooms.js';

const SITE = fileURLToPath(new URL('../site', import.meta.url));
const GAMES = fileURLToPath(new URL('../games', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// 127.0.0.1:8765 is Anki on the visitor's own computer (site/deck.js)
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; connect-src 'self' http://127.0.0.1:8765 http://127.0.0.1:19633; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
};
const ACTIONS = ['bot', 'rename', 'avatar', 'level', 'deck', 'join', 'leave', 'kick', 'change', 'start', 'vote', 'act'];

const files = new Map(); // path → { stamp, body, tag }. Only files that exist get in, so it can't grow past the site itself

/** A file and a tag that changes when it does. Read again only after it's edited, so working on a page still needs just a reload. */
async function load(path) {
  const { mtimeMs, size } = await stat(path);
  const stamp = `${mtimeMs} ${size}`;
  if (files.get(path)?.stamp !== stamp) {
    const body = await readFile(path);
    files.set(path, { stamp, body, tag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"` });
  }
  return files.get(path);
}

export function createApp({ rooms, games, solo = false }) {
  const menu = [...games.values()].map(({ id, name, about, rules, players, levels = false, settings }) => ({ id, name, about, rules, players, levels, settings }));

  return createServer(async (request, response) => {
    const send = (status, body, type, extra) => response.writeHead(status, { ...HEADERS, 'Cache-Control': 'no-cache', 'Content-Type': type, ...extra }).end(body);
    const json = (value, status = 200, extra = {}) => send(status, JSON.stringify(value), 'application/json', { 'Cache-Control': 'no-store', ...extra });
    /** Browsers ask each time whether a file is still the same (no-cache), so a new version shows at once. If it is, only that is sent. */
    const sendFile = async (path, type) => {
      const { body, tag } = await load(path);
      const had = (request.headers['if-none-match'] ?? '').split(',').map((t) => t.trim().replace(/^W\//, '')); // Cloudflare adds the W/
      if (had.includes(tag)) return response.writeHead(304, { ...HEADERS, 'Cache-Control': 'no-cache', ETag: tag }).end();
      return send(200, body, type, { ETag: tag });
    };
    try {
      const { pathname } = new URL(request.url, 'http://site');
      const secret = /(?:^|;\s*)jop=([\w-]{32})(?:;|$)/.exec(request.headers.cookie ?? '')?.[1];

      if (request.method === 'POST') {
        checkOrigin(request);
        const body = await readJson(request, pathname.endsWith('/deck') ? 300_000 : 4096);
        if (!secret) throw problem('Your browser needs to allow cookies for this site.', 403);
        if (pathname === '/api/rooms') return json(rooms.create(secret, body));
        if (pathname === '/api/deck') return json(rooms.rate(body));
        const [, code, action] = /^\/api\/rooms\/([A-Za-z]{5})\/([a-z]+)$/.exec(pathname) ?? [];
        if (!ACTIONS.includes(action)) throw problem('Not found.', 404);
        return json(rooms[action](code, secret, body) ?? {});
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') throw problem('Not allowed.', 405);

      if (pathname === '/healthz') return send(200, 'ok', 'text/plain');
      if (pathname === '/api/menu') {
        // The first thing every page asks for, so it's also where a browser gets its cookie
        const secure = request.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        const cookie = `jop=${secret ?? randomBytes(24).toString('base64url')}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`;
        return json({ games: menu, rooms: rooms.listed(), solo }, 200, { 'Set-Cookie': cookie });
      }
      const events = /^\/api\/rooms\/([A-Za-z]{5})\/events$/.exec(pathname);
      if (events) return stream(rooms, events[1], secret ?? '', response);
      if (pathname.startsWith('/api/')) throw problem('Not found.', 404);

      // Of a game's folder, only the page's half is served: client.js, and whatever is in page/
      const client = /^\/games\/([a-z0-9-]+)\/(client\.js|page\/[a-z0-9-]+(\.[a-z0-9]+))$/.exec(pathname);
      if (client && games.has(client[1]) && TYPES[client[3] ?? '.js']) return await sendFile(join(GAMES, client[1], client[2]), TYPES[client[3] ?? '.js']);
      const page = pathname === '/' || /^\/[A-Za-z]{5}$/.test(pathname);
      const file = join(SITE, page ? 'index.html' : normalize(decodeURIComponent(pathname)));
      if (!file.startsWith(SITE + sep) || !TYPES[extname(file)]) throw problem('Not found.', 404);
      return await sendFile(file, TYPES[extname(file)]);
    } catch (error) {
      if (error.code === 'ENOENT' || error instanceof URIError) return json({ error: 'Not found.' }, 404);
      if (!error.expected) console.error(error);
      return json({ error: error.expected ? error.message : 'Something went wrong on the server.' }, error.expected ? error.status : 500);
    }
  });
}

/** Other websites can't act for you: browsers always say which site a POST comes from. */
function checkOrigin(request) {
  let host;
  try { host = new URL(request.headers.origin).host; } catch { /* refused below */ }
  if (!host || host !== request.headers.host) throw problem('Not from this site.', 403);
}

async function readJson(request, most) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > most) throw problem('Too much data.', 413);
    parts.push(part);
  }
  try {
    const value = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* refused below */ }
  throw problem("That isn't JSON.");
}

function stream(rooms, code, secret, response) {
  let stop = () => {};
  const early = [];
  let open = false;
  const write = (text) => {
    if (!open) return early.push(text);
    if (response.writableLength > LIMITS.backlog) return response.destroy(); // it stopped reading
    response.write(text);
  };
  // Throws, before anything is sent, if there's no such lobby
  stop = rooms.listen(code, secret, { send: (snapshot) => write(`data: ${JSON.stringify(snapshot)}\n\n`), end: () => { write('event: closed\ndata: {}\n\n'); response.end(); } });
  response.writeHead(200, { ...HEADERS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' });
  open = true;
  early.forEach(write);
  const ping = setInterval(() => write(': still here\n\n'), 25_000);
  response.on('close', () => { clearInterval(ping); stop(); });
}
