import { db, SITE } from '../lib/db.js';

export default async function handler(req, res) {
  try {
    const rows = await (await db())`select id from dishes where not hidden order by id desc limit 5000`;
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
    return res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...rows.map((r) => `/dish/${r.id}`)].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`);
  } catch (e) {
    console.error(e);
    return res.status(500).send('Server error');
  }
}
