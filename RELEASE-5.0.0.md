# PanelVerse 5.0.0 — rights-aware access foundation

## Delivered

- Added additive PostgreSQL rights records for ownership, evidence, permitted use, platform and region restrictions, expiry, attribution, official links, and verification state.
- Added a read-only access API that withholds URLs for unverified, expired, out-of-scope, or information-only records.
- Added a private JSON import CLI that validates HTTPS evidence and confirms item IDs exist in the current catalog before writing.
- Added tests for access-record validation.
- Updated web/PWA and Android version metadata to 5.0.0; advanced Android version code to 7.

## Not enabled without data or agreements

No licensed issue pages, full comic reader, video playback, partner availability feed, or geographic license dataset is bundled. No content is made downloadable by this release. AI answers, semantic search, and comprehensive catalog coverage also remain unimplemented. These require vetted data sources, rights evidence, provider access, and separate product work.

## Desktop

Electron Windows updater configuration and release workflow are maintained in `desktop/` and `.github/workflows/desktop-release.yml`. A Windows packaging helper could not be downloaded in the current build environment, so no installer artifact was validated here. Only signed off desktop releases should be published.
