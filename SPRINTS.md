# Sprints

## Sprint 7: Gentle swaps (Jan 2027)
- Up to three optional ingredient swaps under an original recipe, closed until opened, each with a cooking tip and the real difference per serving from the same USDA estimate; no number when it can't be worked out, and no swap when the saving is trivial or the ingredient is already light

## Sprint 6: Browse pages, suggestion emails, more foods (Jan 2027)
- Browse by state (`/states`, `/state/:slug`) and by restaurant (`/restaurants`, `/restaurant/:slug`), rendered on the server, linked from the home and dish pages and listed in the sitemap; "NY" and "New York" are one state, "The Brown Derby" and "Brown Derby" one restaurant
- Optional email on the suggestion form: one email when an admin uses the recipe, then the address is cleared
- Nutrition list up from 226 to 492 foods, and fewer misreadings (butter beans as butter, spaghetti squash as pasta, chopped peppers as the spice)

## Sprint 5: Nutrition, suggestions, card photos (Dec 2026)
- Estimated calories, fat, sodium and protein per serving, worked out from each recipe's own ingredient list with built-in USDA SR28 values; a side-by-side comparison when a dish has both recipes; no number when a sizeable ingredient can't be read
- Visitors can suggest a better recipe; an admin compares it with the live one, uses or declines it, and can put the earlier recipe back
- Approved photos on the home page cards, resized on the server and cached by the CDN

## Sprint 4: Limits, emails, photos (Dec 2026)
- Per-IP rate limits on adding dishes, recipes, photos, misses, reports and admin sign-in; one visitor's repeat reports of a dish count once a day, so nobody can hide a dish alone
- Submitters get an email when a recipe is added to their dish, with a one-click stop link (needs `SMTP_USER` and `SMTP_PASS`)
- One photo per dish, shrunk in the browser, stripped of metadata, shown after admin approval, used on the page and in the share image
- Test suite and local dev server on in-memory Postgres; GitHub Actions runs the tests on each PR

## Sprint 3: Seeds, sharing, analytics (Dec 2026)
- 14 starter dishes from documented closed restaurants, 8 with an untested lighter idea; seeded once, start at 0 misses
- `/dish/:id` pages rendered on the server with title, Open Graph and Twitter tags; old `#/dish/:id` links redirect
- Share image per dish (`/api/og`), Share button, sitemap and robots.txt
- Vercel Web Analytics script, plus cookie-free daily totals shown in the admin page

## Sprint 2: Moderation (Dec 2026)
- First-run admin setup at `/admin.html` (email + password, no token), sign-in, sign-out
- Admin: reported / hidden / all lists; verify, hide, edit, delete
- Public "Report" button; auto-hide at 3 reports; hidden dishes excluded from the public API
- Project docs: README, BACKLOG, SPRINTS, RELEASES, AGENTS, CONTRIBUTING

## Sprint 1: Working archive (Dec 2026)
- Browse, search and sort dishes; add a dish; add original or lighter recipe; "I miss this too"
- Neon on Vercel
