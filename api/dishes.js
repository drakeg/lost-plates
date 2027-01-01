import { randomBytes } from 'node:crypto';
import { db, T, count, dishId, mailAddr, REPORT_LIMIT } from '../lib/db.js';
import { allow, tooMany } from '../lib/limit.js';
import { recipeAdded, suggestionWaiting } from '../lib/mail.js';
import { estimate } from '../lib/nutrition.js';
import { saving, swaps } from '../lib/swaps.js';
import { link } from '../lib/places.js';

const WAITING_LIMIT = 10; // undecided suggestions per dish

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  try {
    const sql = await db();
    if (req.method === 'GET') {
      const { id, q, sort } = req.query;
      if (id) {
        const [d] = await sql`select d.id,name,restaurant,town,state,years,memory,original,lighter,misses,verified,seeded,d.created_at,
          case when p.approved then extract(epoch from p.created_at)::int end photo, (p.approved is false) photo_waiting
          from dishes d left join photos p on p.dish_id = d.id where d.id=${dishId(id)} and not hidden`;
        return d ? res.json({ ...d, links: { restaurant: link('restaurant', d.restaurant), state: link('state', d.state) }, nutrition: { original: estimate(d.original), lighter: estimate(d.lighter) }, swaps: swaps(d.original).map(({ save, ...s }) => ({ ...s, saves: saving(save) })) }) : res.status(404).json({ error: 'Not found' });
      }
      const like = q ? `%${String(q).slice(0, 80)}%` : '%';
      const rows = sort === 'new'
        ? await sql`select d.id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l,extract(epoch from p.created_at)::int photo from dishes d left join photos p on p.dish_id = d.id and p.approved where not hidden and (name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like}) order by d.created_at desc limit 60`
        : await sql`select d.id,name,restaurant,town,state,misses,verified,(original is not null) has_o,(lighter is not null) has_l,extract(epoch from p.created_at)::int photo from dishes d left join photos p on p.dish_id = d.id and p.approved where not hidden and (name ilike ${like} or restaurant ilike ${like} or town ilike ${like} or state ilike ${like}) order by misses desc, d.created_at desc limit 60`;
      return res.json(rows);
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot
    if (b.action === 'track') {
      if (['home', 'dish', 'share', 'browse'].includes(b.name)) await count(sql, b.name);
      return res.json({ ok: true });
    }
    const id = dishId(String(b.id));
    if (b.action === 'create') {
      const name = T(b.name, 120), restaurant = T(b.restaurant, 120);
      if (!name || !restaurant) return res.status(400).json({ error: 'Dish and restaurant are required' });
      if (!(await allow(sql, req, 'create'))) return tooMany(res);
      const email = mailAddr(b.email);
      const [r] = await sql`insert into dishes (name,restaurant,town,state,years,memory,original,lighter,email,notify,notify_token)
        values (${name},${restaurant},${T(b.town, 80)},${T(b.state, 40)},${T(b.years, 40)},${T(b.memory, 2000)},${T(b.original, 8000)},${T(b.lighter, 8000)},${email},${!!email},${randomBytes(16).toString('hex')})
        returning id`;
      await count(sql, 'add');
      return res.json({ id: r.id });
    }
    if (b.action === 'miss') {
      if (!(await allow(sql, req, 'miss')) || !(await allow(sql, req, 'miss-dish', id))) return tooMany(res);
      const [r] = await sql`update dishes set misses = misses + 1 where id=${id} and not hidden returning misses`;
      if (r) await count(sql, 'miss');
      return r ? res.json(r) : res.status(404).json({ error: 'Not found' });
    }
    if (b.action === 'recipe') {
      const text = T(b.text, 8000);
      if (!text) return res.status(400).json({ error: 'Recipe is empty' });
      if (!(await allow(sql, req, 'recipe'))) return tooMany(res);
      const r = b.kind === 'lighter'
        ? await sql`update dishes set lighter=${text} where id=${id} and lighter is null and not hidden returning *`
        : await sql`update dishes set original=${text} where id=${id} and original is null and not hidden returning *`;
      if (r.length) { await count(sql, 'recipe'); await recipeAdded(r[0], b.kind); }
      return r.length ? res.json({ ok: true }) : res.status(409).json({ error: 'A recipe is already there' });
    }
    if (b.action === 'suggest') {
      const text = T(b.text, 8000), kind = b.kind === 'lighter' ? 'lighter' : 'original', email = mailAddr(b.email);
      if (!text) return res.status(400).json({ error: 'Recipe is empty' });
      if (T(b.email) && !email) return res.status(400).json({ error: "That email address doesn't look right. Fix it or leave it blank." });
      if (!(await allow(sql, req, 'suggest'))) return tooMany(res);
      const [d] = await sql`select case when ${kind} = 'lighter' then lighter else original end now,
        (select count(*)::int from suggestions where dish_id = ${id} and status = 'waiting') waiting from dishes where id = ${id} and not hidden`;
      if (!d) return res.status(404).json({ error: 'Not found' });
      if (!d.now) return res.status(409).json({ error: 'There is no recipe here yet. Add yours directly.' });
      if (d.now.trim() === text) return res.status(400).json({ error: "That's the same as the recipe already here." });
      if (d.waiting >= WAITING_LIMIT) return res.status(409).json({ error: 'This dish already has several suggestions waiting. Please try again later.' });
      await sql`insert into suggestions (dish_id, kind, text, why, email) values (${id}, ${kind}, ${text}, ${T(b.why, 500)}, ${email})`;
      await count(sql, 'suggest');
      await suggestionWaiting(sql);
      return res.json({ ok: true });
    }
    if (b.action === 'report') {
      if (!(await allow(sql, req, 'report'))) return tooMany(res);
      if (!(await allow(sql, req, 'report-dish', id))) return res.json({ ok: true }); // already counted today
      const [r] = await sql`update dishes set reports = reports + 1, hidden = hidden or reports + 1 >= ${REPORT_LIMIT} where id=${id} returning id`;
      return r ? res.json({ ok: true }) : res.status(404).json({ error: 'Not found' });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
