import { queryParameterized } from '@/lib/pg';

export interface SearchHit {
  entityType: 'PLAYBOOK' | 'PROJECT' | 'ADR' | 'ASSET' | 'KNOWLEDGE_TRANSFER';
  id: string;
  codeOrSlug: string;
  title: string;
  rank: number;
}

const UNIFIED_FTS_SQL = `
SELECT entity_type AS "entityType", id, code_or_slug AS "codeOrSlug", title, rank
FROM (
  SELECT 'PLAYBOOK' AS entity_type, id, slug AS code_or_slug, title,
         ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
  FROM "Playbook"
  WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
  UNION ALL
  SELECT 'PROJECT' AS entity_type, id, slug AS code_or_slug, name || ' ' || version AS title,
         ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
  FROM "ProjectLineage"
  WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
  UNION ALL
  SELECT 'ADR' AS entity_type, id, code AS code_or_slug, title,
         ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
  FROM "ArchitectureDecision"
  WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
  UNION ALL
  SELECT 'ASSET' AS entity_type, id, "assetType"::text AS code_or_slug, title,
         ts_rank_cd("searchVector", websearch_to_tsquery('simple', $1)) AS rank
  FROM "AssetTemplate"
  WHERE "searchVector" @@ websearch_to_tsquery('simple', $1)
  UNION ALL
  SELECT 'KNOWLEDGE_TRANSFER' AS entity_type, id, code AS code_or_slug, title,
         ts_rank_cd(to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(summary, '')), websearch_to_tsquery('simple', $1)) AS rank
  FROM "KnowledgeTransfer"
  WHERE to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(summary, '')) @@ websearch_to_tsquery('simple', $1)
) AS unified
ORDER BY rank DESC
LIMIT $2;
`;

export async function searchKnowledgeBase(query: string, limit = 20): Promise<SearchHit[]> {
  const sanitized = query.trim();
  if (!sanitized) return [];
  const boundedLimit = Math.min(Math.max(1, limit), 50);
  const result = await queryParameterized<SearchHit>(UNIFIED_FTS_SQL, [sanitized, boundedLimit]);
  return result.rows;
}
