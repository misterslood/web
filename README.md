# Slade Schneiter portfolio

Three static pages and a Cloudflare Worker with a private SQLite-backed Durable Object inbox. The two existing Three.js demos remain at their original paths. The Rōnin image is generated concept artwork. Replace public/ronin.jpg with a wide still to change it.

## Preview and test
Use Node 22 or newer. Run `node build.mjs`, `node test.mjs`, then `npx wrangler dev`. Local messages stay local. Test /, /work, /contact and the two demo links. A production deploy is not needed for local testing.

## Cloudflare Workers Builds
Change the existing web Worker's commands before merging this branch.

- Build command — `node build.mjs`
- Deploy command — `npx wrangler deploy`
- Root — repository root
- Production branch — main

The checked-in wrangler.jsonc supplies the name, compatibility date, Worker entry point, asset directory and SQLite migration. Keep the existing custom domains. The previous cp command only copied HTML and will break this site.

## Reading messages
After submitting a test inquiry on the deployed site, open Cloudflare Durable Objects, the Inbox namespace for web, then Data Studio for the object named portfolio. Open the inquiries table or run:

```sql
SELECT received, name, email, message FROM inquiries ORDER BY id DESC LIMIT 50;
```

No email notification or public read endpoint. Delete messages in Data Studio when no longer needed. The endpoint accepts three submissions per ten minutes per hashed client IP. Limits expire separately from messages. See [Data Studio](https://developers.cloudflare.com/durable-objects/observability/data-studio/).
