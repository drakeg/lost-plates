import { neon } from '@neondatabase/serverless';

const T = (v, n = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
let ready;
async function db() {
  const sql = neon(process.env.DATABASE_URL);
  ready ??= sql`create table if not exists dishes (
    id serial primary key, name text not null, restaurant text not null, town text, state text, years text,
    memory text, original text, lighter text, misses int not null default 1, verified boolean not null default false,
    email text, created_at timestamptz not null default now())`;
  await ready;
  return sql;
}

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  try {
    const sql = await db();
    if (req.method === 'GET') {
      const { id, q, sort } = req.query;
      if (id) {
        const [d] = await sql`select id,name,restaurant,town,state,years,memory,original,lighter,misses,verified,created_at from dishes where id=${+id}`;
        return d ? res.json(d) : res.status(404).json({ error: 'Not found' });
      }
      const like = q ? `%${String(q).slice(0, 80)}%` : '%';
      const rows = sort === 'new'
        ? await sql`select id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l from dishes where name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like} order by created_at desc limit 60`
        : await sql`select id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l from dishes where name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like} order by misses desc, created_at desc limit 60`;
      return res.json(rows);
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot
    if (b.action === 'create') {
      const name = T(b.name, 120), restaurant = T(b.restaurant, 120);
      if (!name || !restaurant) return res.status(400).json({ error: 'Dish and restaurant are required' });
      const email = T(b.email, 200);
      const [r] = await sql`insert into dishes (name,restaurant,town,state,years,memory,original,lighter,email)
        values (${name},${restaurant},${T(b.town, 80)},${T(b.state, 40)},${T(b.years, 40)},${T(b.memory, 2000)},${T(b.original, 8000)},${T(b.lighter, 8000)},${email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null})
        returning id`;
      return res.json({ id: r.id });
    }
    if (b.action === 'miss') {
      const [r] = await sql`update dishes set misses = misses + 1 where id=${+b.id} returning misses`;
      return r ? res.json(r) : res.status(404).json({ error: 'Not found' });
    }
    if (b.action === 'recipe') {
      const text = T(b.text, 8000);
      if (!text) return res.status(400).json({ error: 'Recipe is empty' });
      const r = b.kind === 'lighter'
        ? await sql`update dishes set lighter=${text} where id=${+b.id} and lighter is null returning id`
        : await sql`update dishes set original=${text} where id=${+b.id} and original is null returning id`;
      return r.length ? res.json({ ok: true }) : res.status(409).json({ error: 'A recipe is already there' });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
