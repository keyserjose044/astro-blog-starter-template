# Public archive Worker

This is dormant until the Worker is deployed and the client is enabled. Keep the GitHub Pages site static. No credentials, database bindings, handlers or imported records from the Vault belong here.

## Before activation

1. Run `node --test public-api/test.mjs` on Node 24. Run `node public-api/check-feed.mjs` with network access to both existing public feeds. This checks all public years without writing data. Inspect the deployed public normalizer and compare category, title, chapter, timestamp and flag values against the intended publication policy. Optional public prose and clock fields are intentionally dropped. Check the homepage detail panel before accepting that change. Treat unexpected fields or types as a review item.
2. The public D1 database and both empty tables were provisioned through the Cloudflare dashboard. The Worker configuration targets this separate database. Wrangler can record the initial migration on first use because its table creation statements are idempotent. Check the database name before applying migrations. Keep the root Wrangler config unchanged.
3. After deployment approval deploy this Worker independently with no public route initially. The next hourly trigger starts the backfill. Check counts, last successful refresh and errors in Cloudflare before attaching api.lifeloggerz.com as a Worker custom domain. No HTTP endpoint can trigger imports.
4. Test /v1/archive with view=meta, view=year&year=2024, view=day&date=2024-02-29, view=same-date&month=2&day=29 and view=lifetime. Compare every approved field, dates, counts, partial days, zeroes, and diary total to the source. Test the dictionary/piano transition on November 14, 2026. Compare cold and warm request timings and transferred bytes on mobile. Confirm the Books calendar, Stats, homepage, monthly and yearly explorers and Pursuits.
5. Enable PUBLIC_USE_D1=true in the GitHub Pages build environment only after checks pass. To roll back remove the flag and rebuild. Both daily and lifetime reads switch together. An incident involving sensitive data requires removing affected data from the source first, disabling the affected public routes, purging caches and rebuilding static homepage content. Previous browser copies cannot be recalled.

## Scheduling and failure handling

The hourly trigger checks a daily refresh window around 4 AM Central (one hour variation at DST changes). This assumes the scrubbed source is ready then. Verify its actual schedule. Failed runs retry hourly. Each refresh fetches metadata, each public year, the aggregate diary total, then metadata again. The archive is small enough to recheck old corrections and removals every night. Monthly chunks and state are replaced together in one D1 batch. The prior snapshot remains available for up to 36 hours from its last successful import. Monitor source freshness separately since a valid unchanged source can still be stale. Successful API responses allow 60 seconds of HTTP caching. Edge caching is not configured here.

The Astro homepage includes a build-time snapshot. For a withdrawal also rebuild GitHub Pages. The new client keeps its in-memory cache short and skips persistent storage. Existing Google URLs remain public until separately retired. The API intentionally exposes approved records to anyone.
