# Lost Plates

[![Tests](https://github.com/drakeg/lost-plates/actions/workflows/test.yml/badge.svg)](https://github.com/drakeg/lost-plates/actions/workflows/test.yml)
[![Last commit](https://img.shields.io/github/last-commit/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/commits)
[![Open issues](https://img.shields.io/github/issues/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/pulls)

A community archive of beloved dishes from closed restaurants, each with the original recipe and a lighter version side by side.

## Layout
- `index.html`: the public site (browse, search, add a dish, add recipes, "I miss this too", report)
- `admin.html`: moderation (first-run admin setup, verify, hide, edit, delete)
- `api/dishes.js`: public API
- `api/admin.js`: admin API (scrypt passwords, HttpOnly session cookie)
- `api/page.js`: server-rendered `/dish/:id` pages with share tags
- `api/og.js`: share images; `api/sitemap.js`: sitemap
- `api/photo.js`: dish photos (upload, and serving approved ones); `api/unsubscribe.js`: stops emails
- `lib/limit.js`: rate limits; `lib/mail.js`: email; `lib/jpeg.js`: photo checks
- `test/`: tests and the local dev server
- `lib/seeds.js`: starter dishes, each inserted once in production (never in previews)
- `lib/db.js`: Neon connection and schema (tables are created and migrated on first request)

## Deploy
Vercel, with Neon Postgres through the Vercel Marketplace integration (`DATABASE_URL`).
After the first deploy, open `/admin.html` and create the admin account. That page only offers setup while no admin exists.

## Email (optional)
Set these in Vercel for Production, then redeploy. Without them the site works and sends nothing.
- `SMTP_USER`: the sending address, such as a Gmail account
- `SMTP_PASS`: its password; for Gmail, an app password
- `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`: only for a provider other than Gmail

The person who added a dish hears when someone adds a recipe to it. Admins hear when a photo starts waiting for review.

## Rate limits
Limits per visitor are in `lib/limit.js`. They store a keyed hash of the IP address, never the address, and expired rows are cleared out.

## Analytics
Turn on Web Analytics for the project in Vercel to get visits and referrers. Daily totals (views, shares, dishes added, misses, recipes) are also kept in the `stats` table and shown in `/admin.html`. They use no cookies and store nothing about visitors.

## Moderation
Visitors can report a dish. At 3 reports it is hidden automatically until an admin reviews it. Unhiding clears its reports. Repeat reports of a dish from one connection count once a day.

Photos stay private until an admin approves them on the Photos tab. They are stored in Postgres, so there is no storage service to set up.
