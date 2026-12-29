// Serves /dish/:id: index.html with this dish's title, share tags and text filled in,
// so link previews and search engines see the dish. The page script then takes over.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { db, esc, SITE, dishId } from '../lib/db.js';
import { estimate } from '../lib/nutrition.js';

const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const id = dishId(req.query.id);
  let d;
  try {
    const sql = await db();
    if (id) [d] = await sql`select d.id, name, restaurant, town, state, years, memory, original, lighter, extract(epoch from p.created_at)::int photo
      from dishes d left join photos p on p.dish_id = d.id and p.approved where d.id = ${id} and not hidden`;
  } catch (e) {
    console.error(e);
    return res.status(500).send(html); // the page script shows the error
  }
  if (!d) return res.status(404).send(html.replace('<title>', '<meta name="robots" content="noindex">\n<title>'));

  const place = [d.town, d.state].filter(Boolean).join(', ');
  const title = `${d.name} from ${d.restaurant}`;
  const about = (d.memory || `Do you miss this dish${place ? ` from ${place}` : ''}? Share a memory, or add the recipe if you know it.`).replace(/\s+/g, ' ');
  const desc = about.length > 200 ? about.slice(0, 197).trimEnd() + '...' : about;
  const url = `${SITE}/dish/${d.id}`;
  const head = `<title>${esc(title)} | Lost Plates</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Lost Plates">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/api/og?id=${d.id}${d.photo ? `&amp;v=${d.photo}` : ''}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">`;
  const rec = (t, v) => {
    const n = estimate(v);
    return v ? `<div><h2>${t}</h2><p class="rec">${esc(v)}</p>${n.ok ? `<p class="sm">Estimated per serving: ${n.cal} calories, ${n.fat} g fat, ${n.sodium} mg sodium, ${n.protein} g protein</p>` : ''}</div>` : '';
  };
  const body = `<div class="dish"><a class="back" href="/">← All dishes</a><h1>${esc(d.name)}</h1><p class="meta">${esc([d.restaurant, place, d.years].filter(Boolean).join(' · '))}</p>${d.photo ? `<img class="photo" src="/api/photo?id=${d.id}&amp;v=${d.photo}" alt="${esc(title)}">` : ''}${d.memory ? `<blockquote>${esc(d.memory)}</blockquote>` : ''}<div class="two">${rec('Original', d.original)}${rec('Lighter version', d.lighter)}</div></div>`;
  // Function replacers, so "$" in user text is never treated as a pattern.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
  return res.send(html
    .replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head)
    .replace('<!--app-->', () => body)
    .replace('id="hero"', 'id="hero" hidden')
    .replace('id="how"', 'id="how" hidden'));
}
