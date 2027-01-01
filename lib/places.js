// Groups dishes by state and by restaurant. People type both by hand, so "NY", "N.Y." and "New York" are one state,
// and "The Brown Derby" and "Brown Derby" are one restaurant. Grouping happens when reading; nobody's text is changed.
const US = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'Washington, DC', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };

export const slug = (v) => String(v ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’‘`.]/g, '').replace(/&/g, ' and ')
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

const STATES = new Map(Object.entries(US).flatMap(([k, name]) => [[k.toLowerCase(), name], [slug(name), name]]));
STATES.set('district-of-columbia', US.DC);

// Both return { slug, name }, or null when there is nothing to group by.
export function stateOf(v) {
  const s = slug(v), name = STATES.get(s);
  return name ? { slug: slug(name), name } : s ? { slug: s, name: String(v).trim() } : null;
}
export function restaurantOf(v) {
  const s = slug(v).replace(/^the-(?=.)/, '');
  return s ? { slug: s, name: String(v).trim() } : null;
}
export function placeOf(town, state) {
  const s = state && stateOf(state)?.name;
  return [s === US.DC && /^washington/i.test(town || '') ? '' : town, s].filter(Boolean).join(', ');
}
export const KINDS = { state: { of: stateOf, index: '/states' }, restaurant: { of: restaurantOf, index: '/restaurants' } };
export const link = (kind, v) => { const p = KINDS[kind].of(v); return p && `/${kind}/${encodeURIComponent(p.slug)}`; };

// Every state or restaurant with a dish showing: { slug, name, n, raw: the spellings used, places }.
export async function groups(sql, kind) {
  const rows = await sql`select restaurant, state, town, count(*)::int n from dishes where not hidden group by restaurant, state, town order by n desc, restaurant, state, town`;
  const out = new Map();
  for (const r of rows) {
    const p = KINDS[kind].of(r[kind]);
    if (!p) continue;
    // The most used spelling comes first, so it names the group.
    const g = out.get(p.slug) || { ...p, n: 0, raw: new Set(), places: new Set() };
    g.n += r.n; g.raw.add(r[kind]);
    const place = placeOf(r.town, r.state);
    if (place) g.places.add(place);
    out.set(p.slug, g);
  }
  return [...out.values()].map((g) => ({ ...g, raw: [...g.raw], places: [...g.places] }))
    .sort((a, b) => a.slug.localeCompare(b.slug, 'en', { numeric: true }));
}
