// 1200x630 share image. /api/og is the site card, /api/og?id=N is a dish card.
import { ImageResponse } from '@vercel/og';
import { db, dishId } from '../lib/db.js';

const el = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

export async function GET(request) {
  let d;
  try {
    const id = dishId(new URL(request.url, 'http://localhost').searchParams.get('id'));
    if (id) [d] = await (await db())`select name, restaurant, town, state, years, encode(p.data, 'base64') photo
      from dishes d left join photos p on p.dish_id = d.id and p.approved where d.id = ${id} and not hidden`;
  } catch (e) { console.error(e); } // fall back to the site card
  const big = cut(d ? d.name : 'The dishes you miss, saved.', 70);
  const sub = d ? cut(d.restaurant, 60) : 'An archive of favorites from closed restaurants';
  const meta = d ? cut([[d.town, d.state].filter(Boolean).join(', '), d.years].filter(Boolean).join(' · '), 70) : 'Original recipes and lighter versions, side by side';
  const photo = d?.photo && `data:image/jpeg;base64,${d.photo.replace(/\s/g, '')}`;
  const text = el({ width: photo ? 700 : 1200, height: '100%', boxSizing: 'border-box', flexDirection: 'column', justifyContent: 'space-between', background: '#1f1f1f', color: '#fff', padding: photo ? '60px 40px 60px 50px' : '60px 70px', borderLeft: '28px solid #e63946' }, [
      el({ fontSize: 36, color: '#ff7a84' }, 'Lost Plates'),
      el({ flexDirection: 'column' }, [
        el({ fontSize: (big.length > 32 ? 72 : 96) * (photo ? 0.75 : 1), lineHeight: 1.05 }, big),
        el({ fontSize: photo ? 40 : 46, marginTop: 24 }, sub),
        el({ fontSize: photo ? 28 : 32, marginTop: 10, color: '#c9c9c9' }, meta),
      ]),
      el({ fontSize: 34, background: '#e63946', padding: '14px 30px', borderRadius: 999, alignSelf: 'flex-start' }, d ? 'Do you miss it too?' : 'Add a lost dish'),
    ]);
  return new ImageResponse(
    photo ? el({ width: '100%', height: '100%' }, [text, { type: 'img', props: { src: photo, width: 500, height: 630, style: { objectFit: 'cover' } } }]) : text,
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' } },
  );
}
