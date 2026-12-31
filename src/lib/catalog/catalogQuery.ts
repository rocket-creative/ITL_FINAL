/**
 * Catalog numbers are stored as "PREFIX DIGITS" (for example "CKO 254074").
 * Searches also arrive as "CKO-254074" and "CKO254074". Those are the same
 * number; rewrite only when the whole query is a catalog number so gene and
 * phrase searches stay untouched.
 *
 * Prefixes are the ones on catalog_models.itl_catalog_number. Longer prefixes
 * are listed first so "CKO00001" stays CKO and does not collapse to KO.
 */

const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;

/** Stored letter prefixes, longest compact form first. */
const CATALOG_PREFIXES = ['GM NVG', 'DM KI', 'CKO', 'NSG', 'HU', 'KI', 'KO', 'SM', 'TG', 'XA'] as const;

export function catalogNumberCanonical(raw: string): string | null {
  const compact = raw
    .normalize('NFKC')
    .replace(DASHES, '')
    .replace(/[\s\-_.]+/g, '')
    .toUpperCase();

  for (const prefix of CATALOG_PREFIXES) {
    const prefixCompact = prefix.replace(/\s+/g, '');
    if (!compact.startsWith(prefixCompact)) continue;
    const digits = compact.slice(prefixCompact.length);
    if (!/^\d{3,}$/.test(digits)) continue;
    return `${prefix} ${digits}`;
  }

  return null;
}

export function normalizeCatalogQuery(raw: string): string {
  return catalogNumberCanonical(raw) ?? raw.trim();
}

/**
 * Explicit names for the same Rosa26 safe-harbor LOCUS, not transgenes
 * inserted there. These two exact stored gene_name values were verified in
 * the catalog; keep the original record/strain fields and existing URLs.
 */
export const ROSA26_CATALOG_GENE_NAMES = ['R26', 'Gt(ROSA)26Sor'] as const;

/**
 * Parse only unambiguous locus-name queries plus generic mouse-model words.
 * Do not swallow qualified strain names (R26-Cre), other genes (R260), or
 * multi-target requests. "Overexpression" is a catalog category, not a
 * gene_name, and is honored explicitly when requested for the locus.
 */
export function rosa26CatalogIntent(raw: string): 'locus' | 'overexpression' | null {
  const normalized = raw.normalize('NFKC').replace(DASHES, '-').trim();
  const match = normalized.match(/^(?:rosa(?:[\s-]?26)?|r26|gt\(rosa\)26sor)(?:\s+(over[\s-]?expression))?(?:\s+(?:mouse|mice|models?|strains?|lines?|gene|locus))*$/i);
  return match ? (match[1] ? 'overexpression' : 'locus') : null;
}

/**
 * Exact high-intent target query. Do not turn general educational phrases
 * into catalog queries. The subsequent DB lookup requires a literal target
 * match in the gene or model abbreviation AND the Overexpression category.
 */
export function explicitOverexpressionTarget(raw: string): string | null {
  const normalized = raw.normalize('NFKC').replace(DASHES, '-').trim();
  const match = normalized.match(/^([a-z][a-z0-9]{2,39})\s+over[\s-]?expression(?:\s+(?:mouse|mice|models?|strains?|lines?))*$/i);
  if (!match) return null;
  const gene = match[1]!;
  if (['gene', 'protein', 'target', 'conditional', 'constitutive', 'inducible', 'targeted', 'random', 'mouse', 'mice', 'human', 'transgenic', 'what', 'global'].includes(gene.toLowerCase())) return null;
  return gene;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Substring match, plus catalog-number separator variants. */
export function textMatchesQuery(haystack: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  const canonical = catalogNumberCanonical(query);
  if (canonical) {
    const parts = canonical.split(/\s+/).map(escapeRegExp);
    const pattern = parts.join('[\\s\\-_.]*');
    return new RegExp(`(^|[^A-Za-z])${pattern}([^0-9]|$)`, 'i').test(haystack);
  }

  return haystack.toLowerCase().includes(needle);
}
