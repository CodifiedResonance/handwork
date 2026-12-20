# Handwork

## Parked

Handwork is parked (December 2026). Every address on handwork.uk returns 404, the scheduled refresh is off, and the Listing review and Source health workflows are disabled. The code, D1 data and Formspree forms are untouched.

To bring it back:

1. In wrangler.jsonc, set `PAUSED` to `"false"`, put the cron back to `["17 */2 * * *"]`, and restore the `run_worker_first` list noted there.
2. Re-enable the two workflows: `gh workflow enable listing-review.yml` and `gh workflow enable source-health.yml`.
3. Merge to main and check `/health` after the next refresh. Hand-picked listings past their review date will be hidden until re-checked (`npm run review`).

Practical learning in West Yorkshire. The course board, project paths, Saturday planner and local course requests run on Cloudflare Workers with static assets and D1.

## Deployment

Connect this repository in Workers Builds. Use the repository root, production branch main, build command `npm run build` and deploy command `npx wrangler deploy`. The Wrangler build hook also builds the app if the build field is blank. Use Node 22.14+ and Wrangler 4.45 or newer. No application API keys are required.

Wrangler provisions the DB binding. The request handler sets up the tables and indexes on first use. Keep the same Worker and binding for future releases. Run `npm test` before release (GitHub Actions also runs it on every push and pull request). Verify /health, the two feeds, a create / edit / withdraw cycle and one course address such as /courses/joint after deployment.

## Learner data

Course requests are scoped to a browser using a secure HTTP-only cookie. Clearing it or changing domains loses access to existing requests. The database stores a hash of the random token, course preferences and expiry. No email or name is collected. Counts represent requests, not verified individuals. Requests expire after 90 days. No provider is contacted automatically.

## Catalogue

Edit src/data.js and src/tickets.json for reviewed courses. Directory and ticket checks run on visits. Keep photos in assets. The generated dist directory and Worker entry point are build outputs.

Each hand-picked course has its own review date in `reviewedOn` in src/data.js. Local and dated listings are hidden 45 days after that date; self-paced online guides are flagged after 180 days. When you re-check a listing with the provider, update its date. `checkedAt` in src/journey.js now only covers the saved directory fallback in src/initial.json and the default ticket records.

Run `npm run review` to see what is hidden, due in the next 14 days, or running out of ticket dates. The Listing review workflow runs the same report every Monday and keeps one GitHub issue labelled `listing-review` up to date.

## Pages and addresses

Courses, skill paths, requests, How it works and Privacy each have their own address (`/courses/<id>`, `/paths/<id>`, `/course-requests`, `/about`, `/privacy`). The build writes a page for each with its own title, description, preview image and structured data, plus sitemap.xml and robots.txt. Directory courses that appear after the build fall back to the main page, and the app opens the right panel from the address.

Who runs Handwork, an optional contact email and the two Formspree forms live in src/site.js. The provider form takes enquiries from colleges and tutors (local demand, filling places, running a requested class). The learner form takes suggestions, corrections and optional "email me if this class runs" sign-ups, which are kept apart from the anonymous request counts. The Content-Security-Policy in src/_headers allows formspree.io for these.

## Scheduled refresh and source alerts

A Cron Trigger (`triggers` in wrangler.jsonc) runs every two hours. It reads the Leeds Adult Learning and Shipley College directories and the Eventbrite ticket pages, and saves each result in the `source_cache` table (migration 0002). Visitors get that saved copy, so they never wait on other sites; the Worker only fetches live if the saved copy is more than six hours old (three for tickets). A refresh that fails, finds no matching courses, or can't read any ticket page records the error and keeps the last good copy.

`/health` reports each source: when it last updated, how many courses it found and the latest error. The Source health workflow checks it every morning and keeps one GitHub issue labelled `source-alert` open while a source has gone more than a day without a good update or a directory returns no courses. You can run the same check with `node scripts/health-check.mjs`.

Directory courses that run more than once (same title, provider, place and timetable) show as one card with every start date.

## Could I learn for free?

`/free` asks five questions (lives in West Yorkshire, age, work situation, kind of course, highest qualification) and gives a likely answer from the West Yorkshire Combined Authority's Adult Skills Fund rules. The logic is `fundingAnswer` in src/eligibility.js and runs entirely in the browser; nothing is sent. `fundingYear` in src/data.js records which year's rules it follows (currently August 2026 to July 2027), and `npm run review` reminds you 45 days before that year ends.

## Searches that find nothing

When a search matches no course at all, the browser sends the cleaned search words to `/searches` once per visit. The Worker counts them by day in the `search_misses` table and deletes counts after 12 months. Nothing about the searcher is stored. To see what people are looking for:

`npx wrangler d1 execute DB --remote --command "SELECT term, SUM(count) AS searches FROM search_misses GROUP BY term ORDER BY searches DESC LIMIT 50"`
