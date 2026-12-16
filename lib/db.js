import { neon } from '@neondatabase/serverless';

export const T = (v, n = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
export const REPORT_LIMIT = 3; // reports from the public before a dish is auto-hidden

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
  })();
  try { await ready; } catch (e) { ready = undefined; throw e; }
  return sql;
}
