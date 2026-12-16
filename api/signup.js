import { neon } from '@neondatabase/serverless';

const clip = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  const { email, dish, place } = req.body || {};
  const e = clip(email)?.toLowerCase();
  if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return res.status(400).json({ error: 'Invalid email' });
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`create table if not exists signups (id serial primary key, email text unique not null, dish text, place text, created_at timestamptz default now())`;
    await sql`insert into signups (email, dish, place) values (${e}, ${clip(dish)}, ${clip(place)}) on conflict (email) do nothing`;
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Could not save' });
  }
}
