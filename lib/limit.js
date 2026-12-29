import { createHmac } from 'node:crypto';

// action: [max per window, window in seconds]
const LIMITS = {
  create: [10, 3600], recipe: [10, 3600], photo: [10, 3600], suggest: [10, 3600], miss: [60, 3600], report: [10, 3600],
  'miss-dish': [3, 86400], // a few people can share one connection
  'report-dish': [1, 86400], // so one person can't reach the auto-hide limit alone
  login: [10, 900],
};

// Vercel sets these headers itself, so visitors can't fake them. IPv6 users own a whole /64.
function ip(req) {
  const v = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim().toLowerCase();
  if (!v.includes(':') || v.includes('.')) return v;
  const [head, tail = ''] = v.split('::'), h = head ? head.split(':') : [], t = tail ? tail.split(':') : [];
  if (v.includes('::')) while (h.length + t.length < 8) h.push('0');
  return [...h, ...t].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
}

// True if this visitor may do the action. Only a keyed hash of the IP is stored, and it is deleted after it expires.
export async function allow(sql, req, action, scope = '') {
  const [max, secs] = LIMITS[action];
  const key = createHmac('sha256', process.env.DATABASE_URL).update(`${action}|${scope}|${ip(req)}`).digest('hex');
  if (Math.random() < 0.05) await sql`delete from limits where expires < now()`;
  const [r] = await sql`insert into limits (key, n, expires) values (${key}, 1, now() + ${secs}::int * interval '1 second')
    on conflict (key) do update set
      n = case when limits.expires < now() then 1 else limits.n + 1 end,
      expires = case when limits.expires < now() then excluded.expires else limits.expires end
    returning n`;
  return r.n <= max;
}

export const tooMany = (res) => res.status(429).json({ error: "That's a lot in a short time. Please try again later." });
