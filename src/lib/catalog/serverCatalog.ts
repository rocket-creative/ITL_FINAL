/**
 * Server-side catalog utilities
 * Used by Server Components (page.tsx, gene-index/page.tsx).
 * Queries Supabase directly, never expose in 'use client' files.
 */

import { cache } from 'react';
import { catalogNumberCanonical, normalizeCatalogQuery } from './catalogQuery';
import { findRosa26CatalogRows, findExplicitOverexpressionCatalogRows } from './catalogIntentRows';
import { publicCatalogDescription } from './publicCatalogDescription';
import { supabase, type CatalogRow } from './supabaseClient';
import { canonicalGeneFor, catalogGeneNamesFor, isAliasedGeneName } from './geneAliases';
import { tier4GenerateStaticParams } from '@/data/seoKeywords';
import { modCanonicalToSlug } from '@/lib/seo/slugs';
import { isLive } from './availability';

export interface ServerCatalogModel {
  id: string;
  geneName: string;
  modelAbbrev: string;
  modelType: string;
  category: string;
  availability: string;
  catalogNumber: string;
  description: string;
}

/**
 * A gene name must resolve to a single URL path segment. A slash (or
 * backslash) cannot survive path routing even when percent-encoded (`%2F`
 * is normalized back to `/` and splits the segment), so any such value is
 * unroutable as a gene page and must never be turned into a URL. Malformed
 * catalog values such as "hOX40(BALB/c)" fall into this bucket.
 */
export function isUrlSafeGeneName(name: string): boolean {
  return name.length > 0 && !/[/\\]/.test(name);
}

/** Map DB row → component shape */
function toModel(row: CatalogRow): ServerCatalogModel {
  return {
    id:            String(row.id),
    geneName:      row.gene_name,
    modelAbbrev:   row.model_abbreviation,
    modelType:     row.model_type,
    category:      row.category,
    availability:  row.availability,
    catalogNumber: row.itl_catalog_number,
    description:   publicCatalogDescription(row.gene_name, row.description),
  };
}

/** Fields for pages and search. The A–Z index omits description so it does not ship every paragraph. */
const MODEL_FIELDS =
  'id,gene_name,model_abbreviation,model_type,category,availability,itl_catalog_number,description';
const INDEX_FIELDS =
  'id,gene_name,model_abbreviation,model_type,category,availability,itl_catalog_number';

/**
 * Server-side search, used by page.tsx SSR preload.
 * Tiered strategy: gene prefix → full-text → contains.
 * Returns up to `limit` results.
 */
export async function serverSearch(
  query: string,
  limit = 25
): Promise<ServerCatalogModel[]> {
  const canonical = catalogNumberCanonical(query);
  if (canonical) {
    const { data } = await supabase
      .from('catalog_models')
      .select(MODEL_FIELDS)
      .ilike('itl_catalog_number', canonical)
      .limit(limit);
    if (data && data.length > 0) return data.map(toModel);
  }

  const intentRows = await findRosa26CatalogRows(query, limit)
    ?? await findExplicitOverexpressionCatalogRows(query, limit);
  if (intentRows !== null) return intentRows.map(toModel);

  const q = normalizeCatalogQuery(query);
  if (!q) return [];

  const seen = new Set<number>();
  const results: CatalogRow[] = [];

  // Tier 1: gene_name starts with query (most relevant for "Flt4")
  const { data: prefixData } = await supabase
    .from('catalog_models')
    .select(MODEL_FIELDS)
    .ilike('gene_name', `${q}%`)
    .order('gene_name')
    .limit(limit);

  for (const row of prefixData ?? []) {
    seen.add(row.id);
    results.push(row);
  }

  if (results.length >= limit) return results.slice(0, limit).map(toModel);

  // Tier 2: full-text search (handles multi-word, weighted by field)
  const ftQuery = q.split(/\s+/).filter(Boolean).join(' & ');
  const { data: ftData } = await supabase
    .from('catalog_models')
    .select(MODEL_FIELDS)
    .textSearch('search_vector', ftQuery, { type: 'plain', config: 'simple' })
    .limit(limit);

  for (const row of ftData ?? []) {
    if (!seen.has(row.id)) { seen.add(row.id); results.push(row); }
  }

  if (results.length >= limit) return results.slice(0, limit).map(toModel);

  // Tier 3: broad contains on abbreviation or catalog number
  const { data: broadData } = await supabase
    .from('catalog_models')
    .select(MODEL_FIELDS)
    .or(`model_abbreviation.ilike.%${q}%,itl_catalog_number.ilike.%${q}%,description.ilike.%${q}%`)
    .order('gene_name')
    .limit(limit);

  for (const row of broadData ?? []) {
    if (!seen.has(row.id)) { seen.add(row.id); results.push(row); }
  }

  return results.slice(0, limit).map(toModel);
}

/**
 * All unique gene names sorted A, Z (for gene-index page).
 * Paginates in 1 000-row pages to work around Supabase's default row cap.
 */
export async function getAllGeneNames(): Promise<string[]> {
  const seen = new Set<string>();
  const PAGE = 1000;
  let from = 0;

  for (;;) {
    const { data, error } = await supabase
      .from('catalog_models')
      .select('gene_name')
      .neq('gene_name', '')
      .order('gene_name')
      .range(from, from + PAGE - 1);

    if (error || !data || data.length === 0) break;

    for (const row of data) {
      const g = (row.gene_name ?? '').trim();
      // Aliased names (hAPOE2, hAPOE4, ...) redirect to their canonical gene,
      // so they must not be emitted as gene URLs of their own — otherwise the
      // sitemap advertises pages that 301 away.
      if (isUrlSafeGeneName(g) && !isAliasedGeneName(g)) seen.add(g);
    }

    if (data.length < PAGE) break; // last page
    from += PAGE;
  }

  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

/**
 * All catalog models with full data (including catalog numbers), sorted A, Z by gene name.
 * Paginates in 1 000-row pages to work around Supabase's default row cap.
 * Used by gene-index page to display catalog numbers alongside gene names.
 */
export async function getAllModels(): Promise<ServerCatalogModel[]> {
  const results: CatalogRow[] = [];
  const PAGE = 1000;
  let from = 0;

  for (;;) {
    const { data, error } = await supabase
      .from('catalog_models')
      .select(INDEX_FIELDS)
      .neq('gene_name', '')
      .order('gene_name')
      .range(from, from + PAGE - 1);

    if (error || !data || data.length === 0) break;

    results.push(...data);

    if (data.length < PAGE) break;
    from += PAGE;
  }

  return results
    .filter((row) => isUrlSafeGeneName((row.gene_name ?? '').trim()))
    .map(toModel);
}

/**
 * Humanized models whose availability is established Live.
 * F0/F1 founder colonies are excluded. Deduped per request.
 */
export const getLiveHumanizedModels = cache(async (): Promise<ServerCatalogModel[]> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return [];
  }

  const results: CatalogRow[] = [];
  const PAGE = 1000;
  let from = 0;

  for (;;) {
    const { data, error } = await supabase
      .from('catalog_models')
      .select(INDEX_FIELDS)
      .eq('model_type', 'Humanized')
      .eq('availability', 'Live')
      .order('model_abbreviation')
      .range(from, from + PAGE - 1);

    if (error) {
      throw new Error(`Live humanized catalog query failed: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    results.push(...data);
    if (data.length < PAGE) break;
    from += PAGE;
  }

  return results
    .filter((row) => isLive(row.availability))
    .map(toModel)
    .toSorted(
      (a, b) =>
        a.modelAbbrev.localeCompare(b.modelAbbrev, 'en', { sensitivity: 'base' }) ||
        a.catalogNumber.localeCompare(b.catalogNumber, 'en', { numeric: true }),
    );
});

/**
 * All models for a specific gene name.
 * Used by individual gene pages (on-demand ISR).
 */
/**
 * Models whose abbreviation starts with one of the prefixes.
 * Used by checkpoint marketing pages (hPD-1, hCTLA, hLAG3).
 */
export async function getModelsByAbbrevPrefixes(prefixes: string[]): Promise<ServerCatalogModel[]> {
  const lists = await Promise.all(
    prefixes.map(async (prefix) => {
      const { data, error } = await supabase
        .from('catalog_models')
        .select(MODEL_FIELDS)
        .ilike('model_abbreviation', `${prefix}%`)
        .order('model_abbreviation')
        .limit(60);
      if (error || !data) return [];
      return data.map(toModel);
    }),
  );

  const seen = new Set<string>();
  const models: ServerCatalogModel[] = [];
  for (const list of lists) {
    for (const model of list) {
      if (seen.has(model.id)) continue;
      seen.add(model.id);
      models.push(model);
    }
  }
  return models;
}

/**
 * Every catalog model for a gene, including rows stored under an aliased
 * `gene_name` (see `geneAliases.ts`). Aliasing is what makes the humanized
 * isoform lines — stored as hAPOE2 / hAPOE3 / hAPOE4 rather than Apoe —
 * visible on the Apoe hub and on `/gene/Apoe/humanized/`.
 */
export async function getModelsByGene(geneName: string): Promise<ServerCatalogModel[]> {
  const geneNames = catalogGeneNamesFor(geneName);
  const query = supabase.from('catalog_models').select(MODEL_FIELDS);

  const { data, error } = await (geneNames.length > 1
    ? query.in('gene_name', geneNames)
    : query.eq('gene_name', geneName)
  ).order('model_type');

  if (error || !data) return [];
  return data.map(toModel);
}

/**
 * Up to `limit` distinct gene names that share the same 3-character prefix.
 * Used for internal linking on individual gene pages.
 */
export async function getRelatedGenes(geneName: string, limit = 10): Promise<string[]> {
  const prefix = geneName.slice(0, 3);
  const { data } = await supabase
    .from('catalog_models')
    .select('gene_name')
    .ilike('gene_name', `${prefix}%`)
    .neq('gene_name', geneName)
    .order('gene_name')
    .limit(limit * 3);

  if (!data) return [];
  // Exclude this gene's own aliases — they redirect to this page, so offering
  // them as "related genes" would advertise self-redirects.
  const own = new Set(catalogGeneNamesFor(geneName).map((g) => g.toLowerCase()));
  return [
    ...new Set(
      data
        .map((r) => (r.gene_name ?? '').trim())
        .filter(isUrlSafeGeneName)
        .filter((g) => !own.has(g.toLowerCase()))
        .filter((g) => !isAliasedGeneName(g)),
    ),
  ].slice(0, limit);
}

// Legacy alias used by gene-index page
export async function getServerCatalog() { return []; } // no longer needed
export function uniqueGeneNames() { return []; }        // replaced by getAllGeneNames
export function filterCatalog() { return []; }          // replaced by serverSearch

/** Distinct gene_name × model_type pairs (sitemap Tier 1, ISR surfaces). */
export async function getDistinctGeneModelTypePairs(): Promise<
  { gene_name: string; model_type: string }[]
> {
  const keys = new Set<string>();
  const PAGE = 1000;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('catalog_models')
      .select('gene_name,model_type')
      .neq('gene_name', '')
      .order('gene_name')
      .range(from, from + PAGE - 1);

    if (error || !data || data.length === 0) break;

    for (const row of data) {
      const raw = (row.gene_name ?? '').trim();
      const t = (row.model_type ?? '').trim();
      if (!t) continue;
      // Re-parent aliased rows onto their canonical gene. This both drops the
      // alias-only URLs and surfaces the pair the alias contributes — e.g.
      // hAPOE2/hAPOE3/hAPOE4 "Humanized" rows become Apoe x Humanized, so
      // /gene/Apoe/humanized/ is a catalog-backed, sitemapped page.
      const g = canonicalGeneFor(raw) ?? raw;
      if (isUrlSafeGeneName(g)) keys.add(`${g}\u0001${t}`);
    }
    if (data.length < PAGE) break;
    from += PAGE;
  }
  return [...keys].map((k) => {
    const [gene_name, model_type] = k.split('\u0001');
    return { gene_name: gene_name!, model_type: model_type! };
  });
}

/** Genes with conditional style catalog rows, ranked by row count. */
export async function getTopConditionalGeneNames(limit = 8): Promise<string[]> {
  const counts = new Map<string, number>();
  const PAGE = 1000;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('catalog_models')
      .select('gene_name')
      .ilike('model_type', '%Conditional%')
      .range(from, from + PAGE - 1);

    if (error || !data || data.length === 0) break;

    for (const row of data) {
      const g = (row.gene_name ?? '').trim();
      if (!g) continue;
      counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    if (data.length < PAGE) break;
    from += PAGE;
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([g]) => g);
}

/** Tier 4 sitemap entries backed by at least one catalog row for gene × mod. */
export async function getIndexableTier4Params(): Promise<
  ReturnType<typeof tier4GenerateStaticParams>
> {
  const pairs = await getDistinctGeneModelTypePairs();
  const pairSet = new Set(
    pairs.map(({ gene_name, model_type }) => {
      const slug = modCanonicalToSlug(model_type);
      return slug ? `${gene_name.toLowerCase()}\u0001${slug}` : '';
    }).filter(Boolean),
  );

  return tier4GenerateStaticParams().filter((t) =>
    pairSet.has(`${t.geneName.toLowerCase()}\u0001${t.modSlug}`),
  );
}

/**
 * Per-gene indexable Tier 4 params (gene × mod × tissue/driver) that are backed
 * by at least one catalog row of the matching model type. Pure over
 * already-fetched models so callers can reuse getModelsByGene without a second
 * round trip. A combo in this list is guaranteed to render a live Tier 4 page.
 */
export function indexableTier4ParamsForModels(
  geneName: string,
  models: ServerCatalogModel[],
): ReturnType<typeof tier4GenerateStaticParams> {
  if (models.length === 0) return [];
  const typeSlugs = new Set(
    models.map((m) => modCanonicalToSlug(m.modelType)).filter(Boolean),
  );
  const lc = geneName.toLowerCase();
  return tier4GenerateStaticParams().filter(
    (t) => t.geneName.toLowerCase() === lc && typeSlugs.has(t.modSlug),
  );
}

/**
 * Prefix-sibling genes that also carry >=1 catalog row of `modelType`.
 * Guarantees cross-links to /gene/{sibling}/{modSlug}(/{tissue}) resolve 200
 * instead of 404-ing when a sibling happens to lack that model type.
 */
export async function getRelatedGenesWithModelType(
  geneName: string,
  modelType: string,
  limit = 8,
): Promise<string[]> {
  const prefix = geneName.slice(0, 3);
  const { data } = await supabase
    .from('catalog_models')
    .select('gene_name')
    .ilike('gene_name', `${prefix}%`)
    .neq('gene_name', geneName)
    .eq('model_type', modelType)
    .order('gene_name')
    .limit(limit * 4);

  if (!data) return [];
  return [...new Set(data.map((r) => r.gene_name).filter(Boolean))].slice(0, limit);
}
