# Slade Schneiter Studio

For the Windows editor, read START-HERE.txt. Only run one local instance in each project folder. The launcher binds to loopback and opens a private session. Do not share the session link.

## Cloudflare setup for the existing web Worker

1. Back up your current Worker configuration and existing content. Use the included project files on a development branch. Keep your current custom domains. Do not upload private local data, messages or secrets.
2. The INBOX Durable Object namespace uses separate SQLite objects for individual uploads. No R2 subscription is required.
3. Set ADMIN_PASSWORD as a Worker secret using a password manager to generate at least 32 random ASCII characters. Never put it in the repository. The dashboard stays locked if the secret is missing or under 24 characters. Use HTTPS only and enable Always Use HTTPS on your domains. Restrict access to the admin path on every enabled hostname where practical. Avoid caching admin or media routes. Basic sign-in uses the browser credential prompt. Use a private browser window and close all private windows to end that session.
4. Use Node 22 or newer. Set the build command to node build.mjs and deployment command to npx wrangler deploy. Run node test.mjs and node studio-test.mjs after the build. The build creates src/generated.mjs and dist. The Worker renders Home, Work and Contact and delegates static files to ASSETS. A static-only upload cannot run the dashboard.
5. Test on an isolated Worker with separate storage before deploying to production. Visit /admin/ and use the username slade with the secret. Confirm anonymous access is denied. Save a draft, check Preview and verify an incognito visitor still sees the previous version. Publish a sample, check video seeking, hide the sample and publish again. Verify the contact form and Inbox.
6. When ready, deploy to the production Worker. From that point edit at /admin/ on your live domain. Public changes are made by the Publish button without Git commits or rebuilds.

## Storage and privacy

The initial project list comes from projects/*.json. The first dashboard save creates a draft in Durable Object storage. The first publication establishes the hosted content snapshot. Once this exists, project JSON edits do not replace it. Back up storage separately from the source repository. A code rollback alone will not roll back content.

Uploaded files are stored in individual SQLite-backed Durable Objects and served through the Worker. Public media URLs are checked against the current published projects. Files bundled under public/ are always accessible by URL even when removed from the grid. Never put confidential files there. Previously published files may have been downloaded. Unused uploads are retained. Changing visibility does not delete data. Durable Object and Worker usage can incur charges.

The Windows launcher uses .studio-local instead of Cloudflare. For cloud testing use npx wrangler dev after building with a local .dev.vars secret. Cloudflare emulation uses its own storage. The admin page is served from the Worker. Do not open admin.html directly.

