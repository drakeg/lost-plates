// Fills index.html for pages rendered on the server, so link previews and search engines see real content.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc, SITE } from './db.js';

export const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');

// `body` must already be escaped. Function replacers, so "$" in user text is never treated as a pattern.
export function fill({ title, desc, path, type = 'website', image = '/api/og', body }) {
  const url = SITE + path, head = `<title>${esc(title)} | Lost Plates</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="Lost Plates">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(SITE + image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">`;
  return page(body).replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head);
}
export const page = (body) => html.replace('<!--app-->', () => body).replace('id="hero"', 'id="hero" hidden').replace('id="how"', 'id="how" hidden');
export const noindex = (h) => h.replace('<title>', '<meta name="robots" content="noindex">\n<title>');
