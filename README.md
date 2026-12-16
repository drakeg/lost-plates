# Lost Plates
Landing-page test: a community archive of beloved dishes from closed restaurants, each with a lighter version side by side.

- `index.html` — static landing page
- `api/signup.js` — Vercel function that saves waitlist signups to Neon Postgres (`DATABASE_URL`)

Deploy: Vercel. Database: Neon (via the Vercel Marketplace integration). The `signups` table is created on first signup.
