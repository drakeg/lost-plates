# Agent notes
- Static HTML + Vercel functions, no build step. Keep it that way unless there is a clear reason.
- All SQL goes through the `neon` tagged template (parameterized). Never build SQL strings.
- Schema changes go in `lib/db.js` as idempotent `create ... if not exists` / `alter ... add column if not exists`.
- Escape all user text with `esc()` before putting it in HTML.
- Every public write goes through `allow()` in `lib/limit.js`.
- Run `npm test` before pushing. `npm run dev` serves the site on an in-memory database.
- Update SPRINTS.md, BACKLOG.md and RELEASES.md with each PR.
