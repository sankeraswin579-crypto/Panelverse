# PanelVerse 4.1.0 release notes

## Added

- Universal catalog search across existing character, comic, screen, team, event, and world catalogs.
- Category and DC/Marvel universe filters, bounded pagination, and local search history.
- Catalog content detail endpoint and related-content navigation.
- Additive PostgreSQL source, entity, and sourced relationship tables with constraints and indexes.
- Architecture notes covering catalog provenance and current data coverage limits.

## Compatibility

Existing routes, JSON catalog contents, PostgreSQL account data, PWA behavior, and Android TWA configuration remain in place. The 4.1 schema is installed by idempotent database initialization and does not rewrite existing user records.
