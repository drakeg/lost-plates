import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { pg, serve } from './harness.js';
import { cleanJpeg } from '../lib/jpeg.js';

// 16x16 JPEG with a fake EXIF block added.
const plain = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAQABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCCiiiuY+gP/9k=', 'base64');
const exif = Buffer.from('Exif\0\0GPS-SECRET');
const seg = Buffer.from([0xff, 0xe1, 0, exif.length + 2]);
const jpg = Buffer.concat([plain.subarray(0, 2), seg, exif, plain.subarray(2)]);

let server, smtp, base, cookie = '';
const mails = [];
const call = async (path, body, ip = '1.1.1.1') => {
  const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': ip, cookie }, body: JSON.stringify(body) } : { headers: { cookie, 'x-real-ip': ip } });
  const type = r.headers.get('content-type') || '';
  return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
};
const post = (b, ip) => call('/api/dishes', b, ip);
const create = async (x, ip) => (await post({ action: 'create', name: 'Pie', restaurant: 'Diner', ...x }, ip)).body.id;

before(async () => {
  smtp = net.createServer((s) => {
    let data = false, buf = '';
    s.write('220 test\r\n');
    s.on('data', (c) => {
      buf += c;
      if (data) { if (!buf.endsWith('\r\n.\r\n')) return; mails.push(buf); buf = ''; data = false; return s.write('250 ok\r\n'); }
      if (!buf.endsWith('\r\n')) return;
      const cmd = buf.toUpperCase(); buf = '';
      if (cmd.startsWith('EHLO')) s.write('250-test\r\n250 AUTH PLAIN\r\n');
      else if (cmd.startsWith('AUTH')) s.write('235 ok\r\n');
      else if (cmd.startsWith('DATA')) { data = true; s.write('354 go\r\n'); } else s.write('250 ok\r\n');
    });
    s.on('error', () => {});
  });
  await new Promise((ok) => smtp.listen(0, '127.0.0.1', ok));
  Object.assign(process.env, { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_USER: 'site@example.com', SMTP_PASS: 'x' });
  server = await serve();
  base = `http://localhost:${server.address().port}`;
});
after(() => { server.close(); server.closeAllConnections(); smtp.close(); return pg.close(); });

test('seeds, dish page, sitemap', async () => {
  assert.equal((await call('/api/dishes')).body.length, 14);
  assert.match((await call('/dish/1')).body.toString(), /<h1>Fried clam strips<\/h1>/);
  assert.equal((await call('/dish/999')).status, 404);
  assert.match((await call('/sitemap.xml')).body.toString(), /\/dish\/1</);
  assert.equal((await post({ action: 'miss', id: 'abc' })).status, 404);
});

test('create is limited per IP, and IPv6 counts per /64', async () => {
  for (let i = 0; i < 10; i++) assert.ok(await create({}, '2.2.2.2'));
  const r = await post({ action: 'create', name: 'x', restaurant: 'y' }, '2.2.2.2');
  assert.equal(r.status, 429);
  assert.ok(await create({}, '2.2.2.3'));
  for (let i = 0; i < 10; i++) await create({}, `2001:db8:0:1::${i}`);
  assert.equal(await create({}, '2001:db8::1:0:0:0:ffff'), undefined);
  assert.ok(await create({}, '2001:db8:0:2::1'));
  await pg.query("update limits set expires = now() - interval '1 second'");
  assert.ok(await create({}, '2.2.2.2'));
  assert.equal((await pg.query("select 1 from limits where key like '%2.2.2%'")).rows.length, 0);
});

test('one visitor cannot hide a dish or pump its count', async () => {
  const id = await create({}, '3.0.0.1');
  for (let i = 0; i < 5; i++) assert.equal((await post({ action: 'report', id }, '3.0.0.1')).status, 200);
  assert.equal((await call(`/api/dishes?id=${id}`)).status, 200);
  await post({ action: 'report', id }, '3.0.0.2'); await post({ action: 'report', id }, '3.0.0.3');
  assert.equal((await call(`/api/dishes?id=${id}`)).status, 404);
  const id2 = await create({}, '3.0.0.1'), codes = [];
  for (let i = 0; i < 4; i++) codes.push((await post({ action: 'miss', id: id2 }, '3.0.0.1')).status);
  assert.deepEqual(codes, [200, 200, 200, 429]);
});

test('the submitter is emailed, can unsubscribe, and their address stays private', async () => {
  const id = await create({ email: 'Fan@Example.com' }, '4.0.0.1');
  assert.equal((await call(`/api/dishes?id=${id}`)).body.email, undefined);
  assert.equal((await post({ action: 'recipe', id, kind: 'original', text: 'SECRET-TEXT' }, '4.0.0.2')).status, 200);
  assert.equal(mails.length, 1);
  assert.match(mails[0], /To: fan@example\.com/);
  assert.doesNotMatch(mails[0], /SECRET-TEXT/);
  const { notify_token: t } = (await pg.query('select notify_token from dishes where id=$1', [id])).rows[0];
  const link = `/api/unsubscribe?id=${id}&t=${t}`;
  assert.match((await call(link)).body.toString(), /Stop the emails/);
  assert.equal((await pg.query('select notify from dishes where id=$1', [id])).rows[0].notify, true);
  await call(link, {});
  await post({ action: 'recipe', id, kind: 'lighter', text: 'x' }, '4.0.0.2');
  assert.equal(mails.length, 1);
  const bad = await create({ email: 'v@example.com', name: 'Win at evil.com' }, '4.0.0.1');
  await post({ action: 'recipe', id: bad, kind: 'lighter', text: 'x' }, '4.0.0.2');
  assert.equal(mails.length, 2);
  assert.doesNotMatch(mails[1], /evil\.com/);
});

test('jpeg checks', () => {
  assert.ok(cleanJpeg(jpg).equals(plain));
  assert.equal(cleanJpeg(Buffer.from('<svg onload=alert(1)>'.repeat(20))), null);
  assert.equal(cleanJpeg(jpg.subarray(0, 120)), null);
  const huge = Buffer.from(plain), i = huge.indexOf(Buffer.from([0xff, 0xc0]));
  huge.writeUInt16BE(9000, i + 5);
  assert.equal(cleanJpeg(huge), null);
});

test('photos wait for an admin, then show on the page and share image', async () => {
  const id = await create({}, '5.0.0.1'), up = (d = jpg) => call('/api/photo', { id, data: d.toString('base64') }, '5.0.0.1');
  assert.equal((await up(Buffer.from('nope'))).status, 400);
  const before = (await call(`/api/og?id=${id}`)).body;
  assert.equal((await call('/api/admin', { action: 'setup', email: 'a@example.com', password: 'longenough1' })).status, 200);
  assert.equal((await up()).status, 200);
  assert.match(mails.at(-1), /waiting for review/);
  assert.equal((await up()).status, 409);
  assert.equal((await call(`/api/photo?id=${id}`)).status, 404);
  assert.equal((await call(`/api/admin?photo=${id}`)).body.toString().includes('GPS-SECRET'), false);
  assert.equal((await call('/api/admin', { action: 'photo', id, approve: true })).status, 401);
  const r = await call('/api/admin', { action: 'login', email: 'a@example.com', password: 'longenough1' });
  cookie = r.headers.get('set-cookie').split(';')[0];
  const list = (await call('/api/admin?filter=photos')).body;
  assert.deepEqual([list.waiting, list.dishes.length, list.dishes[0].photo], [1, 1, false]);
  await call('/api/admin', { action: 'photo', id, approve: true });
  assert.ok((await call(`/api/photo?id=${id}`)).body.equals(plain));
  assert.match((await call(`/dish/${id}`)).body.toString(), /class="photo"[\s\S]*Diner/);
  assert.match((await call(`/dish/${id}`)).body.toString(), /og\?id=\d+&amp;v=\d+/);
  const og = await call(`/api/og?id=${id}`);
  assert.equal(og.headers.get('content-type'), 'image/png');
  assert.ok(!og.body.equals(before));
  await call('/api/admin', { action: 'set', id, hidden: true });
  assert.equal((await call(`/api/photo?id=${id}`)).status, 404);
  assert.equal((await call('/api/admin', { action: 'delete', id })).status, 200);
  assert.equal((await pg.query('select 1 from photos')).rows.length, 0);
});

test('sign-in attempts are limited', async () => {
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await call('/api/admin', { action: 'login', email: 'a@example.com', password: 'wrong' }, '6.0.0.1')).status);
  assert.deepEqual([codes[9], codes[10]], [401, 429]);
});
