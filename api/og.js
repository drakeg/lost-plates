// 1200x630 share image. /api/og is the site card, /api/og?id=N is a dish card.
import { ImageResponse } from '@vercel/og';
import { db, dishId } from '../lib/db.js';

const el = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

export async function GET(request) {
  let d;
  try {
    const id = dishId(new URL(request.url, 'http://localhost').searchParams.get('id'));
    if (id) [d] = await (await db())`select name, restaurant, town, state, years from dishes where id = ${id} and not hidden`;
  } catch (e) { console.error(e); } // fall back to the site card
  const big = cut(d ? d.name : 'The dishes you miss, saved.', 70);
  const sub = d ? cut(d.restaurant, 60) : 'An archive of favorites from closed restaurants';
  const meta = d ? cut([[d.town, d.state].filter(Boolean).join(', '), d.years].filter(Boolean).join(' · '), 70) : 'Original recipes and lighter versions, side by side';
  return new ImageResponse(
    el({ width: '100%', height: '100%', boxSizing: 'border-box', flexDirection: 'column', justifyContent: 'space-between', background: '#1f1f1f', color: '#fff', padding: '60px 70px', borderLeft: '28px solid #e63946' }, [
      el({ fontSize: 36, color: '#ff7a84' }, 'Lost Plates'),
      el({ flexDirection: 'column' }, [
        el({ fontSize: big.length > 32 ? 72 : 96, lineHeight: 1.05 }, big),
        el({ fontSize: 46, marginTop: 24 }, sub),
        el({ fontSize: 32, marginTop: 10, color: '#c9c9c9' }, meta),
      ]),
      el({ fontSize: 34, background: '#e63946', padding: '14px 30px', borderRadius: 999, alignSelf: 'flex-start' }, d ? 'Do you miss it too?' : 'Add a lost dish'),
    ]),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' } },
  );
}
