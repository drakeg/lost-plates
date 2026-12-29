import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { db, T, dishId } from '../lib/db.js';
import { allow, tooMany } from '../lib/limit.js';

const hash = (p) => { const salt = randomBytes(16).toString('hex'); return `${salt}:${scryptSync(p, salt, 64).toString('hex')}`; };
const check = (p, stored) => {
  const [salt, h] = stored.split(':');
  const a = Buffer.from(h, 'hex'), b = scryptSync(p, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
};
const cookie = (req) => (req.headers.cookie || '').match(/(?:^|;\s*)lp_admin=([a-f0-9]{64})/)?.[1];
const setCookie = (res, token, maxAge) =>
  res.setHeader('Set-Cookie', `lp_admin=${token}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`);

async function login(sql, res, adminId) {
  const token = randomBytes(32).toString('hex');
  await sql`delete from sessions where expires < now()`;
  await sql`insert into sessions (token, admin_id, expires) values (${token}, ${adminId}, now() + interval '14 days')`;
  setCookie(res, token, 14 * 86400);
}

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  try {
    const sql = await db();
    const [{ n }] = await sql`select count(*)::int n from admins`;
    const token = cookie(req);
    const [me] = token ? await sql`select a.id, a.email from sessions s join admins a on a.id = s.admin_id where s.token = ${token} and s.expires > now()` : [];

    if (req.method === 'GET') {
      if (!me) return res.json({ setup: n === 0, signedIn: false });
      if (req.query.stats) {
        const rows = await sql`select name, sum(n)::int total, coalesce(sum(n) filter (where day > current_date - 7), 0)::int week from stats group by name`;
        return res.json({ stats: rows });
      }
      if (req.query.photo) {
        const [p] = await sql`select encode(data, 'base64') b from photos where dish_id = ${dishId(req.query.photo)}`;
        if (!p) return res.status(404).json({ error: 'Not found' });
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'private, no-store');
        return res.send(Buffer.from(p.b, 'base64'));
      }
      const filter = ['hidden', 'reported', 'photos'].includes(req.query.filter) ? req.query.filter : 'all';
      const rows = await sql`select d.id, name, restaurant, town, state, years, memory, original, lighter, misses, verified, hidden, reports, email, d.created_at, p.approved photo
        from dishes d left join photos p on p.dish_id = d.id
        where ${filter} = 'all' or (${filter} = 'hidden' and hidden) or (${filter} = 'reported' and reports > 0) or (${filter} = 'photos' and p.approved is false)
        order by case when ${filter} = 'reported' then reports else 0 end desc, d.created_at desc limit 200`;
      const [{ waiting }] = await sql`select count(*)::int waiting from photos where not approved`;
      return res.json({ signedIn: true, email: me.email, dishes: rows, waiting });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body || {};

    if (b.action === 'setup') {
      if (n > 0) return res.status(409).json({ error: 'An admin already exists. Sign in instead.' });
      const email = T(b.email, 200)?.toLowerCase(), pass = typeof b.password === 'string' ? b.password : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email' });
      if (pass.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
      // Insert only if still no admin, so two simultaneous setups can't both win.
      const [a] = await sql`insert into admins (email, pass) select ${email}, ${hash(pass)} where not exists (select 1 from admins) returning id`;
      if (!a) return res.status(409).json({ error: 'An admin already exists. Sign in instead.' });
      await login(sql, res, a.id);
      return res.json({ ok: true });
    }
    if (b.action === 'login') {
      if (!(await allow(sql, req, 'login'))) return tooMany(res);
      const email = T(b.email, 200)?.toLowerCase();
      const [a] = email ? await sql`select id, pass from admins where email = ${email}` : [];
      if (!a || typeof b.password !== 'string' || !check(b.password, a.pass)) return res.status(401).json({ error: 'Wrong email or password' });
      await login(sql, res, a.id);
      return res.json({ ok: true });
    }
    if (b.action === 'logout') {
      if (token) await sql`delete from sessions where token = ${token}`;
      setCookie(res, '', 0);
      return res.json({ ok: true });
    }

    if (!me) return res.status(401).json({ error: 'Sign in first' });
    const id = +b.id;
    if (b.action === 'set') {
      // Toggle verified/hidden. Unhiding clears reports so it isn't re-hidden by old reports.
      if (typeof b.verified === 'boolean') await sql`update dishes set verified = ${b.verified} where id = ${id}`;
      if (typeof b.hidden === 'boolean') await sql`update dishes set hidden = ${b.hidden}, reports = case when ${b.hidden} then reports else 0 end where id = ${id}`;
      return res.json({ ok: true });
    }
    if (b.action === 'edit') {
      const name = T(b.name, 120), restaurant = T(b.restaurant, 120);
      if (!name || !restaurant) return res.status(400).json({ error: 'Dish and restaurant are required' });
      await sql`update dishes set name=${name}, restaurant=${restaurant}, town=${T(b.town, 80)}, state=${T(b.state, 40)}, years=${T(b.years, 40)},
        memory=${T(b.memory, 2000)}, original=${T(b.original, 8000)}, lighter=${T(b.lighter, 8000)} where id = ${id}`;
      return res.json({ ok: true });
    }
    if (b.action === 'photo') {
      if (b.approve) await sql`update photos set approved = true where dish_id = ${id}`;
      else await sql`delete from photos where dish_id = ${id}`;
      return res.json({ ok: true });
    }
    if (b.action === 'delete') {
      await sql`delete from dishes where id = ${id}`;
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
