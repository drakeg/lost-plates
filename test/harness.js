// Runs the whole site on an in-memory Postgres (PGlite), with no accounts or network. `npm run dev` serves it on :3000.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { neonConfig } from '@neondatabase/serverless';

process.env.DATABASE_URL = 'postgresql://user:pass@db.local.test/db';
export const pg = new PGlite();
const oids = [16, 17, 20, 21, 23, 25, 700, 701, 1043, 1082, 1114, 1184, 1700];
const asText = Object.fromEntries(oids.map((o) => [o, (v) => v]));
const toText = Object.fromEntries(oids.map((o) => [o, (v) => String(v)]));
// Speaks Neon's HTTP protocol, so the real driver is what gets tested.
neonConfig.fetchFunction = async (_url, { body }) => {
  const { query, params } = JSON.parse(body);
  try {
    const r = await pg.query(query, params, { rowMode: 'array', parsers: asText, serializers: toText });
    return Response.json({ fields: r.fields, rows: r.rows, command: query.trim().split(/\s/)[0].toUpperCase(), rowCount: r.affectedRows ?? r.rows.length });
  } catch (e) { return Response.json({ message: e.message, code: e.code }, { status: 400 }); }
};

const load = async (n) => (await import(`../api/${n}.js`));
export async function serve(port = 0) {
  // The same rewrites Vercel uses, so the tests cover them too.
  const rewrites = JSON.parse(readFileSync('vercel.json', 'utf8')).rewrites.map((r) => ({ re: new RegExp(`^${r.source.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`), to: r.destination }));
  const api = { browse: await load('browse'), dishes: await load('dishes'), admin: await load('admin'), page: await load('page'), photo: await load('photo'), unsubscribe: await load('unsubscribe'), sitemap: await load('sitemap'), og: await load('og') };
  const server = http.createServer(async (req, res) => {
    let url = new URL(req.url, 'http://localhost');
    for (const { re, to } of rewrites) {
      const m = url.pathname.match(re);
      if (m) { url = new URL(to.replace(/:(\w+)/g, (_, k) => m.groups[k]), url); break; }
    }
    const name = url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (!api[name]) {
      const file = { '/': 'index.html', '/admin.html': 'admin.html' }[url.pathname];
      res.statusCode = file ? 200 : 404;
      if (file) res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(file ? readFileSync(file) : 'Not found');
    }
    if (api[name].GET) {
      const r = await api[name].GET(new Request(url));
      res.writeHead(r.status, Object.fromEntries(r.headers));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString();
    req.query = Object.fromEntries(url.searchParams);
    req.body = /json/.test(req.headers['content-type']) && raw ? JSON.parse(raw) : raw;
    req.headers['x-real-ip'] ??= '127.0.0.1';
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
    res.send = (b) => res.end(b);
    return api[name].default(req, res);
  });
  await new Promise((ok) => server.listen(port, ok));
  return server;
}
if (process.argv[1] === import.meta.filename) {
  await serve(+process.env.PORT || 3000);
  console.log('Lost Plates on http://localhost:' + (process.env.PORT || 3000));
}
