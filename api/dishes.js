import { db, T, count, REPORT_LIMIT } from '../lib/db.js';

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  try {
    const sql = await db();
    if (req.method === 'GET') {
      const { id, q, sort } = req.query;
      if (id) {
        const [d] = await sql`select id,name,restaurant,town,state,years,memory,original,lighter,misses,verified,seeded,created_at from dishes where id=${+id} and not hidden`;
        return d ? res.json(d) : res.status(404).json({ error: 'Not found' });
      }
      const like = q ? `%${String(q).slice(0, 80)}%` : '%';
      const rows = sort === 'new'
        ? await sql`select id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l from dishes where not hidden and (name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like}) order by created_at desc limit 60`
        : await sql`select id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l from dishes where not hidden and (name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like}) order by misses desc, created_at desc limit 60`;
      return res.json(rows);
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot
    if (b.action === 'track') {
      if (['home', 'dish', 'share'].includes(b.name)) await count(sql, b.name);
      return res.json({ ok: true });
    }
    if (b.action === 'create') {
      const name = T(b.name, 120), restaurant = T(b.restaurant, 120);
      if (!name || !restaurant) return res.status(400).json({ error: 'Dish and restaurant are required' });
      const email = T(b.email, 200);
      const [r] = await sql`insert into dishes (name,restaurant,town,state,years,memory,original,lighter,email)
        values (${name},${restaurant},${T(b.town, 80)},${T(b.state, 40)},${T(b.years, 40)},${T(b.memory, 2000)},${T(b.original, 8000)},${T(b.lighter, 8000)},${email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null})
        returning id`;
      await count(sql, 'add');
      return res.json({ id: r.id });
    }
    if (b.action === 'miss') {
      const [r] = await sql`update dishes set misses = misses + 1 where id=${+b.id} returning misses`;
      if (r) await count(sql, 'miss');
      return r ? res.json(r) : res.status(404).json({ error: 'Not found' });
    }
    if (b.action === 'recipe') {
      const text = T(b.text, 8000);
      if (!text) return res.status(400).json({ error: 'Recipe is empty' });
      const r = b.kind === 'lighter'
        ? await sql`update dishes set lighter=${text} where id=${+b.id} and lighter is null returning id`
        : await sql`update dishes set original=${text} where id=${+b.id} and original is null returning id`;
      if (r.length) await count(sql, 'recipe');
      return r.length ? res.json({ ok: true }) : res.status(409).json({ error: 'A recipe is already there' });
    }
    if (b.action === 'report') {
      const [r] = await sql`update dishes set reports = reports + 1, hidden = hidden or reports + 1 >= ${REPORT_LIMIT} where id=${+b.id} returning id`;
      return r ? res.json({ ok: true }) : res.status(404).json({ error: 'Not found' });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
