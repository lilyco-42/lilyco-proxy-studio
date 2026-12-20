CREATE TABLE IF NOT EXISTS public_catalog (
  path TEXT PRIMARY KEY CHECK(path IN ('/api/v1/plans','/api/v1/nodes','/api/v1/announcements')),
  body TEXT NOT NULL CHECK(json_valid(body)),
  refreshed_ms INTEGER NOT NULL
) STRICT;
