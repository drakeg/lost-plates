import { neon } from '@neondatabase/serverless';
import { SEEDS } from './seeds.js';

export const T = (v, n = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
export const REPORT_LIMIT = 3; // reports from the public before a dish is auto-hidden

// Previews may share the production database, so they never seed it or count visits.
export const LIVE = process.env.VERCEL_ENV !== 'preview';

async function seed(sql) {
  const done = new Set((await sql`select key from seeds`).map((r) => r.key));
  for (const d of SEEDS) {
    if (done.has(d.key)) continue;
    // Claim the key and insert in one statement, so parallel cold starts can't add a dish twice.
    await sql`with claim as (insert into seeds (key) values (${d.key}) on conflict do nothing returning key)
      insert into dishes (name, restaurant, town, state, years, memory, lighter, misses, seeded)
      select ${d.name}::text, ${d.restaurant}::text, ${d.town}::text, ${d.state}::text, ${d.years}::text, ${d.about}::text, ${d.lighter ?? null}::text, 0, true from claim`;
  }
}

// Daily totals only: no cookies, IPs or per-visitor data. Never lets a stats error break a request.
export async function count(sql, name) {
  if (!LIVE) return;
  try { await sql`insert into stats (name, n) values (${name}, 1) on conflict (day, name) do update set n = stats.n + 1`; } catch (e) { console.error(e); }
}

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'lost-plates.vercel.app'}`;
export const mailAddr = (v) => { const s = T(v, 200); return s && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(s) ? s.toLowerCase() : null; };
export const dishId = (v) => (/^\d{1,9}$/.test(v ?? '') ? +v : null);

let ready;
export async function db() {
  const sql = neon(process.env.DATABASE_URL);
  ready ??= (async () => {
    await sql`create table if not exists dishes (
      id serial primary key, name text not null, restaurant text not null, town text, state text, years text,
      memory text, original text, lighter text, misses int not null default 1, verified boolean not null default false,
      email text, created_at timestamptz not null default now())`;
    await sql`alter table dishes add column if not exists hidden boolean not null default false`;
    await sql`alter table dishes add column if not exists reports int not null default 0`;
    await sql`create table if not exists admins (id serial primary key, email text unique not null, pass text not null)`;
    await sql`create table if not exists sessions (token text primary key, admin_id int not null references admins(id) on delete cascade, expires timestamptz not null)`;
    await sql`alter table dishes add column if not exists seeded boolean not null default false`;
    await sql`create table if not exists seeds (key text primary key)`;
    await sql`create table if not exists stats (day date not null default current_date, name text not null, n int not null default 0, primary key (day, name))`;
    await sql`create table if not exists limits (key text primary key, n int not null, expires timestamptz not null)`;
    // notify is only true for dishes added since the form said what the email is for.
    await sql`alter table dishes add column if not exists notify boolean not null default false`;
    await sql`alter table dishes add column if not exists notify_token text`;
    await sql`create table if not exists photos (dish_id int primary key references dishes(id) on delete cascade, data bytea not null, approved boolean not null default false, created_at timestamptz not null default now())`;
    // waiting: an admin hasn't decided. replaced: the recipe a suggestion took over from, kept so it can be put back.
    await sql`create table if not exists suggestions (id serial primary key, dish_id int not null references dishes(id) on delete cascade,
      kind text not null check (kind in ('original', 'lighter')), text text not null, why text, status text not null default 'waiting', created_at timestamptz not null default now())`;
    await sql`create index if not exists suggestions_dish on suggestions (dish_id)`;
    // Used once, to say the recipe is live, then cleared.
    await sql`alter table suggestions add column if not exists email text`;
    if (LIVE) await seed(sql);
  })();
  try { await ready; } catch (e) { ready = undefined; throw e; }
  return sql;
}
