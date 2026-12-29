// Stops all emails to the address behind this link. GET only shows a button, because mail scanners open links.
import { db, dishId } from '../lib/db.js';

const page = (body) => `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Lost Plates emails</title>
<style>:root{color-scheme:light dark}body{font:18px/1.5 system-ui,sans-serif;max-width:32em;margin:15vh auto;padding:0 20px}button{font:inherit;font-weight:700;background:#e63946;color:#fff;border:0;border-radius:99px;padding:14px 24px;cursor:pointer}</style>${body}</html>`;

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const id = dishId(req.query.id), t = String(req.query.t || '');
  if (!id || !/^[a-f0-9]{32}$/.test(t)) return res.status(400).send(page('<p>This link is incomplete. Copy the whole link from the email.</p>'));
  if (req.method !== 'POST') return res.send(page('<h1>Stop Lost Plates emails?</h1><form method="post"><button>Stop the emails</button></form>'));
  try {
    const sql = await db();
    await sql`update dishes set notify = false where email = (select email from dishes where id = ${id} and notify_token = ${t})`;
    return res.send(page("<h1>Done</h1><p>You won't get any more emails about the dishes you've added.</p><p><a href=\"/\">Back to Lost Plates</a></p>"));
  } catch (e) {
    console.error(e);
    return res.status(500).send(page('<p>Something went wrong. Please try again.</p>'));
  }
}
