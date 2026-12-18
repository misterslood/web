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

## Posting a project

Add a cover under `public/` and one file such as `projects/night-shift.json`. Use lowercase letters, digits and hyphens for the filename. Commit both together to the production branch when ready. The build regenerates Work and the Home highlights automatically.

```json
{
  "title": "Night Shift",
  "category": "animation",
  "date": "2026-12-19",
  "image": "/night-shift.webp",
  "alt": "A railway platform lit by a single lamp",
  "caption": "Lighting and animation",
  "description": "A short study of light passing through fog."
}
```

Use `animation` or `games`. Set the date to the day of posting. Higher numeric `order` wins ties on the same day. Undated entries come last. Add `"link": "https://…"` for a film or playable demo. Without a link the card opens the large artwork and description. A true `draft` flag hides the entry from the gallery, though source and images remain public. Future dates sort first immediately. Home cycles through published Work covers, newest first. A still gets 6.5 seconds and a muted video gets 10 seconds. Set "video" to a local path such as "/clips/scene.mp4" or an HTTPS MP4/WebM URL to replace a slide with a clip. The cover remains its fallback. Direct MP4/WebM links also work. YouTube and Vimeo page links keep their cover. Use "media": ["/extra.webp", "/detail.webm"] for additional slides or "slideshow": false to keep a project on Work only. Store local media in public/.
