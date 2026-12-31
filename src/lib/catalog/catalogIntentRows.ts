/** Server-only catalog intent lookup; preserve raw gene_name and model IDs. */
import { supabase, type CatalogRow } from './supabaseClient';
import { ROSA26_CATALOG_GENE_NAMES, rosa26CatalogIntent, explicitOverexpressionTarget } from './catalogQuery';
import { catalogTargetScore, hasCatalogCategory } from '@/lib/search/catalogTargetMatch';

const FIELDS = 'id,gene_name,model_abbreviation,model_type,category,availability,itl_catalog_number,description';

/** null = not an alias request. [] = recognized alias, no matching records. */
export async function findRosa26CatalogRows(raw: string, limit: number): Promise<CatalogRow[] | null> {
  const intent = rosa26CatalogIntent(raw);
  if (!intent) return null;
  // An exact field lookup deliberately excludes unrelated loci mentioned in
  // descriptions. It also preserves cross/target names as stored.
  let query = supabase.from('catalog_models').select(FIELDS)
    .in('gene_name', [...ROSA26_CATALOG_GENE_NAMES]);
  if (intent === 'overexpression') query = query.ilike('category', '%Overexpression%');
  const { data, error } = await query.order('gene_name').order('id').limit(limit);
  if (error) throw new Error(`Rosa26 catalog lookup failed: ${error.message}`);
  const rows = (data ?? []) as CatalogRow[];
  return intent === 'overexpression'
    ? rows.filter(row => hasCatalogCategory(row, 'overexpression'))
    : rows;
}

/** Match explicitly requested overexpression target using the unified search's existing scorer. */
export async function findExplicitOverexpressionCatalogRows(raw: string, limit: number): Promise<CatalogRow[] | null> {
  const symbol = explicitOverexpressionTarget(raw);
  if (!symbol) return null;
  const { data, error } = await supabase.from('catalog_models').select(FIELDS)
    .or(`gene_name.ilike.${symbol},gene_name.ilike.h${symbol},model_abbreviation.ilike.%${symbol}%`)
    .ilike('category', '%Overexpression%')
    .order('id').limit(150);
  if (error) throw new Error(`Overexpression catalog lookup failed: ${error.message}`);
  return ((data ?? []) as CatalogRow[])
    .map(row => ({ row, score: catalogTargetScore(row, symbol, 'overexpression') }))
    .filter(hit => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(hit => hit.row);
}
