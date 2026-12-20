# Handwork

Practical learning in West Yorkshire. The course board, project paths, Saturday planner and local course requests run on Cloudflare Workers with static assets and D1.

## Deployment

Connect this repository in Workers Builds. Use the repository root, production branch main, build command `npm run build` and deploy command `npx wrangler deploy`. The Wrangler build hook also builds the app if the build field is blank. Use Node 22.14+ and Wrangler 4.45 or newer. No application API keys are required.

Wrangler provisions the DB binding. The request handler sets up the tables and indexes on first use. Keep the same Worker and binding for future releases. Run `npm test` before release. Verify /health, the two feeds and a create / edit / withdraw cycle after deployment.

## Learner data

Course requests are scoped to a browser using a secure HTTP-only cookie. Clearing it or changing domains loses access to existing requests. The database stores a hash of the random token, course preferences and expiry. No email or name is collected. Counts represent requests, not verified individuals. Requests expire after 90 days. No provider is contacted automatically.

## Catalogue

Edit src/data.js and src/tickets.json for reviewed courses. Directory and ticket checks run on visits. Review the fallback listings before updating checkedAt in src/journey.js. Keep photos in assets. The generated dist directory and Worker entry point are build outputs.
