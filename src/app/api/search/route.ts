/**
 * Unified Search API — catalog + site content
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { searchSiteIndex } from '@/lib/search/siteIndex';
import { searchHumanizedPages } from '@/lib/search/humanizedPages';
import { catalogTargetIntent, catalogTargetScore, hasCatalogCategory } from '@/lib/search/catalogTargetMatch';
import { checkRateLimit } from '@/lib/search/rateLimit';
import { findRosa26CatalogRows } from '@/lib/catalog/catalogIntentRows';
import { catalogNumberCanonical, normalizeCatalogQuery, rosa26CatalogIntent } from '@/lib/catalog/catalogQuery';
import { supabase } from '@/lib/catalog/supabaseClient';
import { getCachedCatalogGeneNames } from '@/lib/search/catalogGeneCache';
import { parseQuery } from '@/lib/search/parseQuery';
import { buildSeoUrl } from '@/lib/seo/searchUrl';

const searchQuerySchema = z.object({
  q: z
    .string()
    .max(100)
    .transform((s) => s.trim())
    .refine((s) => s.length >= 1, 'Query cannot be empty')
    .refine((s) => /^[\w\s\-.,():;/'"]+$/i.test(s), 'Invalid characters in search query'),
  limit: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined ? undefined : Number(v)))
    .refine((n) => n === undefined || (!Number.isNaN(n) && n >= 10 && n <= 100), 'Limit must be between 10 and 100'),
});

const SITE_MAX_RESULTS = 50;
const NAV_DEFAULT_LIMIT = 8;

const ROW_FIELDS =
  'id,gene_name,model_abbreviation,model_type,availability,itl_catalog_number';

interface CatalogPayload {
  id: string;
  title: string;
  url: string;
  subtitle?: string;
}

type DbCatalogRow = {
  id: number;
  gene_name: string | null;
  model_abbreviation: string | null;
  model_type: string | null;
  availability: string | null;
  itl_catalog_number: string | null;
  category?: string | null;
};

function rowToCatalogPayload(r: DbCatalogRow, showModel = false, showRosa26Locus = false): CatalogPayload {
  const gene = r.gene_name || r.model_abbreviation || '';
  return {
    id: String(r.id),
    title: showModel ? r.model_abbreviation?.trim() || gene : gene,
    url: `/all-catalog-mouse-models/gene/${encodeURIComponent(gene)}`,
    subtitle: [
      showModel ? r.itl_catalog_number : null,
      showRosa26Locus ? 'Rosa26 locus (R26)' : null,
      r.model_type,
      showModel && hasCatalogCategory(r, 'overexpression') ? 'Overexpression' : null,
      showModel && r.model_type?.toLowerCase() !== 'humanized' && hasCatalogCategory(r, 'target-humanized')
        ? 'Target-Humanized' : null,
      r.availability,
    ].filter(Boolean).join(' · ') || undefined,
  };
}

/** Returns the digit run if the query looks like a catalog number ("KI 253470", "KI253470", "253470"). */
function catalogNumberDigits(raw: string): string | null {
  const m = raw.match(/\d{4,}/);
  return m ? m[0] : null;
}

/** Strip characters that break PostgREST .or() syntax; keep letters, digits, spaces, hyphens. */
function sanitizeForOr(s: string): string {
  return s.replace(/[(),%*]/g, ' ').replace(/\s+/g, ' ').trim();
}

function readableMod(mt: string): string {
  if (mt === 'Conditional Knockout') return 'Conditional knockout';
  if (mt === 'Knockout') return 'Knockout';
  if (mt === 'Knockin') return 'Knockin';
  if (mt === 'Humanized') return 'Humanized';
  if (mt === 'Transgenic') return 'Transgenic';
  const low = mt.toLowerCase();
  return low.charAt(0).toUpperCase() + low.slice(1);
}

function composeBestBet(
  parsed: ReturnType<typeof parseQuery>,
  catalogGeneSet: Set<string>
): CatalogPayload | null {
  const gene = parsed.geneCandidates[0];
  const mt = parsed.modificationTypes[0];
  if (!gene || !mt) return null;

  const subtitle = `Generated ${readableMod(mt).toLowerCase()} — request a quote in 24 hours`;
  const modLabel = readableMod(mt);
  const url = buildSeoUrl(parsed, catalogGeneSet);

  return {
    id: 'bestbet',
    title: `${gene} ${modLabel} mouse model`,
    url,
    subtitle,
  };
}

async function fetchGeneModBoost(
  gene: string,
  modelTypeSubstring: string,
  cap: number
): Promise<DbCatalogRow[]> {
  const { data, error } = await supabase
    .from('catalog_models')
    .select(ROW_FIELDS)
    .eq('gene_name', gene)
    .ilike('model_type', `%${modelTypeSubstring}%`)
    .order('gene_name')
    .limit(cap);

  if (error || !data) return [];
  return data as DbCatalogRow[];
}

async function tieredFallback(
  qTier1Hint: string,
  rawMultiWord: string,
  limit: number,
  seenIds: Set<number>
): Promise<DbCatalogRow[]> {
  const cap = Math.max(limit, 0);
  const out: DbCatalogRow[] = [];

  const { data: t1 } = await supabase
    .from('catalog_models')
    .select(ROW_FIELDS)
    .ilike('gene_name', `${qTier1Hint}%`)
    .order('gene_name')
    .limit(cap);

  for (const r of t1 ?? []) {
    if (!seenIds.has(r.id)) {
      seenIds.add(r.id);
      out.push(r as DbCatalogRow);
      if (out.length >= cap) return out;
    }
  }

  const ftQuery = rawMultiWord.split(/\s+/).filter(Boolean).join(' & ');
  const { data: t2 } = await supabase
    .from('catalog_models')
    .select(ROW_FIELDS)
    .textSearch('search_vector', ftQuery, { type: 'plain', config: 'simple' })
    .limit(cap);

  for (const r of t2 ?? []) {
    if (!seenIds.has(r.id)) {
      seenIds.add(r.id);
      out.push(r as DbCatalogRow);
      if (out.length >= cap) return out;
    }
  }

  const rawTrim = rawMultiWord.trim();
  const compact = rawTrim.replace(/\s+/g, '').replace(/%/g, '');
  const q3 = compact.length > 2 ? compact.slice(0, 40) : rawTrim.slice(0, 20).replace(/%/g, '');
  if (q3.length > 2) {
    const conds = [
      `model_abbreviation.ilike.%${q3}%`,
      `itl_catalog_number.ilike.%${q3}%`,
      `description.ilike.%${q3}%`,
    ];
    // Preserve the spaced form so "KI 253470" still matches the stored value.
    const rawSafe = sanitizeForOr(rawTrim);
    if (rawSafe && rawSafe !== q3) {
      conds.push(`itl_catalog_number.ilike.%${rawSafe}%`);
      conds.push(`description.ilike.%${rawSafe}%`);
    }
    const { data: t3 } = await supabase
      .from('catalog_models')
      .select(ROW_FIELDS)
      .or(conds.join(','))
      .order('gene_name')
      .limit(cap);

    for (const r of t3 ?? []) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        out.push(r as DbCatalogRow);
        if (out.length >= cap) return out;
      }
    }
  }

  return out;
}

async function mergedCatalogResults(
  rawQuery: string,
  parsed: ReturnType<typeof parseQuery>,
  limit: number
): Promise<CatalogPayload[]> {
  const rosa26Rows = await findRosa26CatalogRows(rawQuery, limit);
  if (rosa26Rows !== null) return rosa26Rows.map(row => rowToCatalogPayload(row, true, true));

  const seen = new Set<number>();
  const rows: DbCatalogRow[] = [];
  const pushRows = (arr: DbCatalogRow[]) => {
    for (const r of arr) {
      if (rows.length >= limit) break;
      if (!seen.has(r.id)) {
        seen.add(r.id);
        rows.push(r);
      }
    }
  };

  // Catalog-number queries first, so the cap is not consumed by unrelated gene hits.
  // Exact prefix match keeps "KO00001" off "CKO 00001". Bare digit runs still
  // use the contains fallback below ("254074").
  const canonical = catalogNumberCanonical(rawQuery);
  if (canonical) {
    const { data } = await supabase
      .from('catalog_models')
      .select(ROW_FIELDS)
      .ilike('itl_catalog_number', canonical)
      .limit(limit);
    pushRows((data ?? []) as DbCatalogRow[]);
    if (rows.length > 0) return rows.slice(0, limit).map(row => rowToCatalogPayload(row));
  }

  const catNum = catalogNumberDigits(rawQuery);
  if (catNum) {
    const rawSafe = sanitizeForOr(rawQuery.trim());
    const conds = [`itl_catalog_number.ilike.%${catNum}%`];
    if (rawSafe && rawSafe !== catNum) conds.unshift(`itl_catalog_number.ilike.%${rawSafe}%`);
    const { data } = await supabase
      .from('catalog_models')
      .select(ROW_FIELDS)
      .or(conds.join(','))
      .order('gene_name')
      .limit(limit);
    pushRows((data ?? []) as DbCatalogRow[]);
  }

  const target = catalogTargetIntent(parsed);
  const targetedIds = new Set<number>();
  if (target && rows.length === 0) {
    // Validated single alphanumeric symbol only. Keep the wider lookup bounded.
    const { gene: symbol, intent } = target;
    let query = supabase.from('catalog_models').select(`${ROW_FIELDS},category`)
      .or(`gene_name.ilike.${symbol},gene_name.ilike.h${symbol},model_abbreviation.ilike.%${symbol}%`)
      .order('id').limit(150);
    if (intent === 'overexpression') query = query.ilike('category', '%Overexpression%');
    const { data, error } = await query;
    if (!error && data) {
      const matched = (data as DbCatalogRow[])
        .map(row => ({ row, score: catalogTargetScore(row, symbol, intent) }))
        .filter(hit => hit.score > 0)
        .sort((a, b) => b.score - a.score);
      for (const { row } of matched) targetedIds.add(row.id);
      pushRows(matched.map(hit => hit.row));
      // Explicit overexpression is a category, not a model type. Don't
      // substitute unrelated catalog rows if the tag-based lookup has no hit.
      if (intent === 'overexpression') return rows.map(row => rowToCatalogPayload(row, true));
    }
  }

  const gene = parsed.geneCandidates[0];
  const mod = parsed.modificationTypes[0];

  if (rows.length < limit && gene && mod) {
    const boost = await fetchGeneModBoost(gene, mod, limit);
    pushRows(boost);
  }

  if (rows.length < limit && gene) {
    const { data: pref } = await supabase
      .from('catalog_models')
      .select(ROW_FIELDS)
      .ilike('gene_name', `${gene}%`)
      .order('gene_name')
      .limit(limit);
    pushRows((pref ?? []) as DbCatalogRow[]);
  }

  if (rows.length < limit) {
    const hint = gene ?? rawQuery.trim();
    const more = await tieredFallback(hint, rawQuery.trim(), limit - rows.length, seen);
    pushRows(more);
  }

  return rows.slice(0, limit).map(row => rowToCatalogPayload(row, targetedIds.has(row.id)));
}

export async function GET(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const { allowed, remaining: rateLimitedRemaining } = checkRateLimit(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests', message: 'Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }

  const sp = request.nextUrl.searchParams;
  const qRaw = sp.get('q') ?? '';
  const limitRaw = sp.get('limit');

  const parsedZ = searchQuerySchema.safeParse({
    q: qRaw,
    limit: limitRaw ?? undefined,
  });

  if (!parsedZ.success) {
    return NextResponse.json(
      { error: 'Invalid query', message: parsedZ.error.issues?.[0]?.message ?? 'Invalid search query' },
      { status: 400 }
    );
  }

  const query = parsedZ.data.q;
  if (!query) return NextResponse.json({ catalog: [], site: [] });
  const catalogQuery = normalizeCatalogQuery(query);

  const catalogCap = parsedZ.data.limit ?? NAV_DEFAULT_LIMIT;

  try {
    const catalogGenesArr = await getCachedCatalogGeneNames();
    const catalogGeneSet = new Set(catalogGenesArr);
    const rosa26Intent = rosa26CatalogIntent(query);
    const parsed = parseQuery(rosa26Intent ? 'Rosa26' : query, catalogGenesArr);

    const [catalogHits, humanizedPages] = await Promise.all([
      mergedCatalogResults(catalogQuery, parsed, catalogCap),
      searchHumanizedPages(parsed).catch(() => []),
    ]);

    const siteResults = [...humanizedPages, ...searchSiteIndex(rosa26Intent ? 'Rosa26' : query, SITE_MAX_RESULTS, { parsed })]
      .slice(0, SITE_MAX_RESULTS);
    // Keep verified Humanized pages in site results instead of duplicating
    // them as synthetic recommendations under Catalog Models.
    const bestBet = rosa26Intent || parsed.modifiers.includes('overexpression') ||
      (parsed.modificationTypes[0] === 'Humanized' && humanizedPages.length)
      ? null
      : composeBestBet(parsed, catalogGeneSet);

    const catalogFinal: CatalogPayload[] = [];
    if (bestBet) catalogFinal.push(bestBet);

    /** Total rows including synthetic best bet */
    let remaining = catalogCap - catalogFinal.length;
    let i = 0;
    while (remaining > 0 && i < catalogHits.length) {
      catalogFinal.push(catalogHits[i]!);
      i++;
      remaining -= 1;
    }

    return NextResponse.json(
      {
        catalog: catalogFinal.slice(0, catalogCap),
        site: siteResults.map((item) => ({
          id: item.url,
          title: item.title,
          url: item.url,
          subtitle: item.category,
          description: item.description,
        })),
      },
      {
        headers: {
          'Cache-Control': 'private, max-age=60',
          'X-RateLimit-Remaining': String(rateLimitedRemaining),
        },
      }
    );
  } catch (e) {
    console.error('[api/search] Error:', e);
    return NextResponse.json(
      { error: 'Search failed', message: 'Please try again.' },
      { status: 500 }
    );
  }
}
