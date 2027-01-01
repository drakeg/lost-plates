// Browse pages: /states, /state/:slug, /restaurants and /restaurant/:slug. Rendered here in full; the page script leaves them alone.
import { db, esc } from '../lib/db.js';
import { groups, link, stateOf, KINDS } from '../lib/places.js';
import { fill, page, noindex } from '../lib/shell.js';

const LIMIT = 200; // dishes on one page
const dishes = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'dish' : 'dishes'}`;
const top = (on) => `<p class="crumbs"><a href="/">All dishes</a>${Object.entries({ state: 'By state', restaurant: 'By restaurant' })
  .map(([k, t]) => `<a href="${KINDS[k].index}"${on === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</p>`;
const wrap = (kind, title, rest) => `<div class="browse">${top(kind)}<h1>${esc(title)}</h1>${rest}</div>`;

const card = (d, kind) => {
  const place = [d.town, d.state && stateOf(d.state)?.name].filter(Boolean).join(', ');
  const tag = (on, t, c = '') => (on ? `<span class="tag${c}">${t}</span>` : '');
  return `<a class="card" href="/dish/${d.id}">${d.photo ? `<img src="/api/photo?id=${d.id}&amp;s=card&amp;v=${d.photo}" alt="" loading="lazy" width="560" height="320">` : ''}<h2>${esc(d.name)}</h2><p>${esc([kind === 'state' ? d.restaurant : '', kind === 'state' ? d.town : place].filter(Boolean).join(' · '))}</p><div class="tags">${tag(d.verified, 'Verified', ' r')}${tag(true, d.has_o ? 'Original recipe' : 'Recipe needed')}${tag(d.has_l, 'Lighter version')}</div><div class="miss">${d.misses} ${d.misses === 1 ? 'person misses' : 'people miss'} this</div></a>`;
};

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const kind = Object.hasOwn(KINDS, req.query.by) ? req.query.by : 'state', { slug } = req.query;
  try {
    const sql = await db(), all = await groups(sql, kind);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    if (slug === undefined) {
      const title = kind === 'state' ? 'Lost dishes by state' : 'Lost dishes by restaurant';
      const list = all.map((g) => `<li><a href="/${kind}/${encodeURIComponent(g.slug)}"><b>${esc(g.name)}</b><span>${kind === 'restaurant' && g.places.length ? `${esc(g.places[0])}${g.places.length > 1 ? ` and ${g.places.length - 1} more` : ''} · ` : ''}${dishes(g.n)}</span></a></li>`).join('');
      return res.send(fill({ title, path: KINDS[kind].index, body: wrap(kind, title, list ? `<ul class="places">${list}</ul>` : '<div class="empty">Nothing here yet. <a href="/#/add">Add the first dish</a>.</div>'),
        desc: `Find dishes people miss from closed restaurants, listed by ${kind}.` }));
    }
    let want = String(slug);
    try { want = decodeURIComponent(want); } catch { /* use it as typed */ }
    const p = KINDS[kind].of(want), g = p && all.find((x) => x.slug === p.slug);
    if (!g) return res.status(404).send(noindex(page(wrap(kind, 'Nothing here yet', `<p>No dishes are listed for this ${kind}. <a href="/#/add">Add one you miss</a>, or look through <a href="${KINDS[kind].index}">every ${kind}</a>.</p>`))));
    if (want !== g.slug) { // /state/NY goes to /state/new-york
      res.setHeader('Location', `/${kind}/${encodeURIComponent(g.slug)}`);
      return res.status(308).send('');
    }
    const rows = kind === 'state'
      ? await sql`select d.id, name, restaurant, town, state, misses, verified, (original is not null) has_o, (lighter is not null) has_l, extract(epoch from p.created_at)::int photo
          from dishes d left join photos p on p.dish_id = d.id and p.approved where not hidden and state = any(${g.raw}) order by misses desc, d.created_at desc limit ${LIMIT}`
      : await sql`select d.id, name, restaurant, town, state, misses, verified, (original is not null) has_o, (lighter is not null) has_l, extract(epoch from p.created_at)::int photo
          from dishes d left join photos p on p.dish_id = d.id and p.approved where not hidden and restaurant = any(${g.raw}) order by misses desc, d.created_at desc limit ${LIMIT}`;
    const title = kind === 'state' ? `Lost dishes from ${g.name}` : `Dishes people miss from ${g.name}`;
    const names = [...new Set(rows.map((d) => d.name))].slice(0, 3).join(', ');
    return res.send(fill({ title, path: link(kind, g.name), desc: `${dishes(g.n)} from ${kind === 'state' ? `closed restaurants in ${g.name}` : g.name}, including ${names}.`,
      body: wrap(kind, title, `<p>${g.n > LIMIT ? `The ${LIMIT} most missed of ${dishes(g.n)}` : dishes(g.n)}, most missed first. <a href="/#/add">Add one you miss</a>.</p><div class="list">${rows.map((d) => card(d, kind)).join('')}</div>`) }));
  } catch (e) {
    console.error(e);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).send(noindex(page(wrap(kind, "This page didn't load", '<p>Something went wrong on our side. Please try again in a minute.</p>'))));
  }
}
