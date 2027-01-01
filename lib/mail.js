// Email over SMTP (Gmail by default). Does nothing until SMTP_USER and SMTP_PASS are set, and never sends from previews.
import nodemailer from 'nodemailer';
import { LIVE, SITE } from './db.js';

let transport;
async function send(msg) {
  const { SMTP_USER: user, SMTP_PASS: pass, SMTP_HOST: host = 'smtp.gmail.com', SMTP_PORT: port = '465', MAIL_FROM } = process.env;
  if (!LIVE || !user || !pass) return false;
  transport ??= nodemailer.createTransport({ host, port: +port, secure: +port === 465, auth: { user, pass }, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 8000 });
  try {
    await transport.sendMail({ from: MAIL_FROM || `Lost Plates <${user}>`, ...msg });
    return true;
  } catch (e) { console.error('mail', e.message); return false; } // email trouble never breaks a request
}

// Visitors choose dish names, so don't let one carry a link or extra lines into someone's inbox.
const safe = (v) => { const s = v.replace(/\s+/g, ' '); return /:\/\/|www\.|\w\.[a-z]{2,}/i.test(s) ? null : s; };

export async function recipeAdded(d, kind) {
  if (!d.notify || !d.email || d.hidden) return;
  const name = safe(d.name) || 'a dish you added', place = safe(d.restaurant);
  const what = kind === 'lighter' ? 'a lighter version' : 'the original recipe';
  const stop = `${SITE}/api/unsubscribe?id=${d.id}&t=${d.notify_token}`;
  await send({
    to: d.email,
    subject: `Someone added ${what} for ${name}`,
    text: `Good news: someone added ${what} for ${name}${place ? ` from ${place}` : ''}, which you saved on Lost Plates.\n\nSee it here: ${SITE}/dish/${d.id}\n\nYou're getting this because this email address was left with that dish. Stop these emails: ${stop}\n`,
    headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  });
}

// Sent once, after an admin uses someone's suggestion. True if it went out.
export async function suggestionUsed(d) {
  if (d.hidden) return false; // the link wouldn't open
  const name = safe(d.name) || 'a dish', place = safe(d.restaurant);
  return send({
    to: d.email,
    subject: `Your recipe for ${name} is on Lost Plates`,
    text: `Thank you! We compared your ${d.kind === 'lighter' ? 'lighter version' : 'recipe'} for ${name}${place ? ` from ${place}` : ''} with the one we had, and yours is now on the page.\n\nSee it here: ${SITE}/dish/${d.id}\n\nYou're getting this because this email address was left with that suggestion. It's the only email we'll send about it, and we've removed the address from the suggestion.\n`,
  });
}

export async function suggestionWaiting(sql) {
  const [{ n }] = await sql`select count(*)::int n from suggestions where status = 'waiting'`;
  if (n !== 1) return;
  const admins = await sql`select email from admins`;
  if (admins.length) await send({ to: admins.map((a) => a.email), subject: 'Lost Plates: a recipe suggestion is waiting', text: `Compare it with the current recipe on the Suggestions tab: ${SITE}/admin.html\n` });
}

export async function photoWaiting(sql) {
  // One email when the queue goes from empty to not empty, not one per photo.
  const [{ n }] = await sql`select count(*)::int n from photos where not approved`;
  if (n !== 1) return;
  const admins = await sql`select email from admins`;
  if (admins.length) await send({ to: admins.map((a) => a.email), subject: 'Lost Plates: a photo is waiting for review', text: `Approve or remove it on the Photos tab: ${SITE}/admin.html\n` });
}
