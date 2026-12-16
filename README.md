# Lost Plates

[![Last commit](https://img.shields.io/github/last-commit/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/commits)
[![Open issues](https://img.shields.io/github/issues/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/drakeg/lost-plates)](https://github.com/drakeg/lost-plates/pulls)

A community archive of beloved dishes from closed restaurants, each with the original recipe and a lighter version side by side.

## Layout
- `index.html`: the public site (browse, search, add a dish, add recipes, "I miss this too", report)
- `admin.html`: moderation (first-run admin setup, verify, hide, edit, delete)
- `api/dishes.js`: public API
- `api/admin.js`: admin API (scrypt passwords, HttpOnly session cookie)
- `lib/db.js`: Neon connection and schema (tables are created and migrated on first request)

## Deploy
Vercel, with Neon Postgres through the Vercel Marketplace integration (`DATABASE_URL`).
After the first deploy, open `/admin.html` and create the admin account. That page only offers setup while no admin exists.

## Moderation
Visitors can report a dish. At 3 reports it is hidden automatically until an admin reviews it. Unhiding clears its reports.
