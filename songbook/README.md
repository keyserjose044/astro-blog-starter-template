# Public Guitar songbook

The public Astro site keeps its existing repertoire as a baseline. A dedicated Worker serves revisions by stable song ID. New records need only a title in the UI. The first edit stores a full snapshot. Archive hides an entry from public results and retains it for owner restoration. Existing static songs and previously published data remain in Git history and can appear in fallback mode during outages. Never put confidential material in public fields.

1. Create a dedicated Cloudflare D1 database and execute schema.sql. Bind it as SONGBOOK to a standalone module Worker running worker.mjs, with no Static Assets or service binding. Set OWNER_EMAIL as a secret containing the exact owner address. Disable workers.dev and preview URLs.
2. Protect lifeloggerz.com/api/songbook/owner using Cloudflare Access with an exact owner email policy. Keep /api/songbook/songs open for GET. Attach the Worker route lifeloggerz.com/api/songbook/* to the proxied site. No Vault or archive access is needed.
3. Verify the public response, unauthorized writes and Access login. Open /pursuits/#guitar/song-grid and choose Owner sign-in. The editor URL includes ?editSongs=1. Exit editor returns to public view without revoking the Access session. Use Cloudflare Access logout on shared devices.
4. Test a title-only entry, multiple links, private notes, reload, second-device conflict and archive/restore. Verify private text is absent from the public response. Owner JSON export includes private notes and archived entries. Keep it outside Git.
5. Run node songbook/test.mjs on Node 24. Tests use in-memory SQLite and simulated Access identities.
