// GET serves a dish's approved photo (add &s=card for the small home page size). POST adds one, which stays private until an admin approves it.
import sharp from 'sharp';
import { db, count, dishId } from '../lib/db.js';
import { allow, tooMany } from '../lib/limit.js';
import { cleanJpeg } from '../lib/jpeg.js';
import { photoWaiting } from '../lib/mail.js';

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database not connected yet' });
  try {
    const sql = await db();
    if (req.method === 'GET') {
      const id = dishId(req.query.id);
      const [p] = id ? await sql`select encode(p.data, 'base64') b from photos p join dishes d on d.id = p.dish_id where p.dish_id = ${id} and p.approved and not d.hidden` : [];
      if (!p) return res.status(404).json({ error: 'Not found' });
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
      const full = Buffer.from(p.b, 'base64');
      if (req.query.s !== 'card') return res.send(full);
      // The CDN keeps the result, so each photo is only resized now and then.
      return res.send(await sharp(full).resize(560, 320, { fit: 'cover' }).jpeg({ quality: 76 }).toBuffer());
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const id = dishId(String(req.body?.id)), raw = req.body?.data;
    const img = typeof raw === 'string' && raw.length < 1_000_000 ? cleanJpeg(Buffer.from(raw, 'base64')) : null;
    if (!id || !img) return res.status(400).json({ error: "That photo couldn't be used. Try a different one." });
    if (!(await allow(sql, req, 'photo'))) return tooMany(res);
    const [r] = await sql`insert into photos (dish_id, data) select id, decode(${img.toString('base64')}, 'base64') from dishes where id = ${id} and not hidden
      on conflict (dish_id) do nothing returning dish_id`;
    if (!r) return res.status(409).json({ error: 'This dish already has a photo, or one is waiting for review.' });
    await count(sql, 'photo');
    await photoWaiting(sql);
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
