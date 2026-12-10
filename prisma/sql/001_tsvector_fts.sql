-- DERBY PostgreSQL 18 Native Full-Text Search (tsvector + GIN)
-- Executed post-migrate and queried exclusively via parameterized pg.Pool ($1, $2).

-- 1. GIN Indexes across searchable knowledge entities
CREATE INDEX IF NOT EXISTS idx_playbook_search_gin
  ON "Playbook" USING GIN ("searchVector");

CREATE INDEX IF NOT EXISTS idx_project_lineage_search_gin
  ON "ProjectLineage" USING GIN ("searchVector");

CREATE INDEX IF NOT EXISTS idx_adr_search_gin
  ON "ArchitectureDecision" USING GIN ("searchVector");

CREATE INDEX IF NOT EXISTS idx_asset_template_search_gin
  ON "AssetTemplate" USING GIN ("searchVector");

-- 2. Trigger function for Playbook
CREATE OR REPLACE FUNCTION derby_playbook_fts_trigger() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW."summary", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."category"::text, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_playbook_fts ON "Playbook";
CREATE TRIGGER trg_playbook_fts
  BEFORE INSERT OR UPDATE OF "title", "summary", "category"
  ON "Playbook"
  FOR EACH ROW EXECUTE FUNCTION derby_playbook_fts_trigger();

-- 3. Trigger function for ProjectLineage (includes techStack & allocatedPorts)
CREATE OR REPLACE FUNCTION derby_project_fts_trigger() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW."name", '') || ' ' || coalesce(NEW."version", '')), 'A') ||
    setweight(to_tsvector('simple', array_to_string(NEW."techStack", ' ')), 'B') ||
    setweight(to_tsvector('simple', array_to_string(NEW."allocatedPorts"::text[], ' ')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."runbookMd", '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_project_fts ON "ProjectLineage";
CREATE TRIGGER trg_project_fts
  BEFORE INSERT OR UPDATE OF "name", "version", "techStack", "allocatedPorts", "runbookMd"
  ON "ProjectLineage"
  FOR EACH ROW EXECUTE FUNCTION derby_project_fts_trigger();

-- 4. Trigger function for ArchitectureDecision (ADR-NNN + context + decision)
CREATE OR REPLACE FUNCTION derby_adr_fts_trigger() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW."code", '') || ' ' || coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW."decisionMd", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."contextMd", '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_adr_fts ON "ArchitectureDecision";
CREATE TRIGGER trg_adr_fts
  BEFORE INSERT OR UPDATE OF "code", "title", "contextMd", "decisionMd"
  ON "ArchitectureDecision"
  FOR EACH ROW EXECUTE FUNCTION derby_adr_fts_trigger();

-- 5. Trigger function for AssetTemplate
CREATE OR REPLACE FUNCTION derby_asset_fts_trigger() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW."description", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."assetType"::text, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_asset_fts ON "AssetTemplate";
CREATE TRIGGER trg_asset_fts
  BEFORE INSERT OR UPDATE OF "title", "description", "assetType"
  ON "AssetTemplate"
  FOR EACH ROW EXECUTE FUNCTION derby_asset_fts_trigger();

-- 6. Reference Parameterized Unified Search Query (executed via pg.Pool with $1 = query, $2 = limit)
-- SELECT entity_type, id, code_or_slug, title, rank
-- FROM (
--   SELECT 'PLAYBOOK' AS entity_type, id, slug AS code_or_slug, title,
--          ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
--   FROM "Playbook"
--   WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
--   UNION ALL
--   SELECT 'PROJECT' AS entity_type, id, slug AS code_or_slug, name || ' ' || version AS title,
--          ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
--   FROM "ProjectLineage"
--   WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
--   UNION ALL
--   SELECT 'ADR' AS entity_type, id, code AS code_or_slug, title,
--          ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
--   FROM "ArchitectureDecision"
--   WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
--   UNION ALL
--   SELECT 'ASSET' AS entity_type, id, "assetType"::text AS code_or_slug, title,
--          ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
--   FROM "AssetTemplate"
--   WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
-- ) AS unified
-- ORDER BY rank DESC
-- LIMIT $2;
