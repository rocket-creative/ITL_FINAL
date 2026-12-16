import { catalogNumberCanonical } from './catalogQuery';

export type QuoteCatalogRow = {
  itl_catalog_number: string;
  model_type: string | null;
  category: string | null;
  availability: string | null;
};

export type QuoteDecision = {
  route: 'standard_candidate' | 'manual_review';
  reason: 'eligible' | 'invalid_number' | 'not_found' | 'ambiguous' | 'lookup_unavailable' |
    'humanized' | 'not_ready' | 'pricing_policy_unapproved';
};

const review = (reason: QuoteDecision['reason']): QuoteDecision => ({ route: 'manual_review', reason });
const normalized = (value: string | null | undefined) => (value ?? '').trim().toLowerCase();

// The public form's model_type and past contact properties are deliberately not inputs.
// A candidate is not a quote or authorization to send one.
export async function assessCatalogQuote(
  catalogNumber: string,
  lookup: (canonicalNumber: string) => Promise<readonly QuoteCatalogRow[]>,
  approvedStandardTypes: ReadonlySet<string>,
): Promise<QuoteDecision> {
  const canonical = catalogNumber.length <= 80 ? catalogNumberCanonical(catalogNumber) : null;
  if (!canonical) return review('invalid_number');

  let rows: readonly QuoteCatalogRow[];
  try {
    rows = await lookup(canonical);
  } catch {
    return review('lookup_unavailable');
  }
  if (rows.length === 0) return review('not_found');
  if (rows.length !== 1 || catalogNumberCanonical(rows[0].itl_catalog_number) !== canonical) {
    return review('ambiguous');
  }

  const row = rows[0];
  const type = normalized(row.model_type);
  const category = normalized(row.category);
  if (/humaniz/.test(type) || /humaniz/.test(category)) return review('humanized');
  // Match the verified stock status exactly. Founder-only, developing, cryo,
  // mixed and future status strings need their own approved business policy.
  if (normalized(row.availability) !== 'live') return review('not_ready');
  if (!type || !category || !approvedStandardTypes.has(type)) return review('pricing_policy_unapproved');

  return { route: 'standard_candidate', reason: 'eligible' };
}
