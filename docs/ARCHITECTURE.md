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

This release adds universal catalog discovery, detail/related-content presentation, and an additive normalized schema foundation. A comprehensive licensed global encyclopedia, full issue/episode chronology, AI assistant, and Windows desktop release require additional source integrations and are not represented as completed here.
