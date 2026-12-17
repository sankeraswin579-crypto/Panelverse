# PanelVerse architecture

## Runtime

PanelVerse uses a dependency-light Node.js HTTP server (`backend/server.js`), a static vanilla JavaScript frontend (`frontend/`), PostgreSQL for accounts and user data, and a JSON catalog imported into the existing `catalog` table at first database initialization. The PWA service worker caches the application shell; the Android project is a Trusted Web Activity wrapper around the deployed web app.

## Discovery APIs

- `GET /api/search?q=...&type=...&universe=...&page=...&limit=...` searches the published catalog collections and returns bounded pages. It does not claim exhaustive universe coverage.
- `GET /api/content?id=...` returns a catalog entry with its recorded provenance and related entries derived from available catalog links and universe context.
- Public catalog arrays remain served by their existing `/api/*` endpoints.

## PostgreSQL content model

Database initialization applies additive, idempotent DDL for `content_sources`, `content_entities`, and `content_relationships`. Entity records use a typed JSONB payload so source specific fields can evolve while core identity, universe, continuity, citations, and relations remain queryable. The existing `catalog`, accounts, sessions, shelves, and reading data are preserved.

The current catalog is still loaded from bundled JSON and is not automatically mirrored into the normalized entity tables. Imports must explicitly provide authorized records and source citations before those tables are used as a canonical source. No provider credentials belong in frontend code.

## Data and continuity

Catalog records retain their supplied publisher/source references. The application labels continuity as unspecified where the source catalog does not establish one. External discovery providers must retain attribution and must not be treated as proof of fictional canon.

## Version 4.1 scope

This release adds universal catalog discovery, detail/related-content presentation, and an additive normalized schema foundation. Comprehensive licensed coverage, full issue/episode chronology, and an AI assistant remain future work. The Windows shell and update packaging are documented under desktop/; a public release still requires a tagged release and signing configuration.

## Content rights and access

A new `content_access` table records the declared access model, owner, evidence, permitted use, geography, platforms, expiry, attribution, official URL, and verification state. `GET /api/content-access?id=...&platform=...&region=...` returns an authorized URL only for a verified, current grant that matches the requested platform and region. The region parameter is a user-selected value, not verified geolocation.

Reviewers can import access records from a private JSON file with `npm run import:content-access -- path/to/records.json`. The importer requires HTTPS license evidence for licensed/public-domain claims, validates item IDs against the current catalog, and never adds media bytes. Keep rights evidence and database credentials private as appropriate. No rights records are seeded by this change; unlisted content remains information-only.

## PanelVerse 5.0 implementation status

This milestone adds the rights-aware content access foundation, a validation/import pipeline, and retains current discovery, PWA, Android, and Electron work. The repository does not include a full comic page archive, licensed playback embeds, a complete issue/episode catalog, a semantic vector index, or an AI provider-backed assistant. Those features require actual source data, licenses, and provider credentials before they can be enabled.
