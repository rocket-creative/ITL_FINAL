import { catalogNumberCanonical } from './catalogQuery';

/**
 * Catalog inquiry routing.
 *
 * The routing decision comes only from the catalog row we look up on the server
 * for the submitted catalog number. The visitor's "Model Type" selection is kept
 * for staff review but is never an input to the decision.
 *
 * The catalog classifies items. It is not a price list: "standard" means
 * "eligible for the existing standard quote path under an approved policy",
 * never a price, stock guarantee or quote approval.
 */

export type QuoteCatalogRow = {
  itl_catalog_number: string;
  model_type: string | null;
  category: string | null;
  availability: string | null;
};

/** An ITL-approved allowlist. Everything not listed goes to manual review. */
export type QuoteRoutingPolicy = {
  /** Identifies the approved policy version in every routed inquiry. */
  version: string;
  /** Catalog model_type values eligible for the standard path (case-insensitive, exact). */
  modelTypes: readonly string[];
  /** Every category item on the row must be listed (category is a comma-separated list). */
  categories: readonly string[];
  /** Catalog availability values eligible for the standard path (case-insensitive, exact). */
  availability: readonly string[];
};

export type QuoteRoute = 'standard' | 'manual_review';

export type QuoteReason =
  | 'eligible'
  | 'invalid_number'
  | 'not_found'
  | 'ambiguous'
  | 'lookup_unavailable'
  | 'humanized'
  | 'not_ready'
  | 'category_not_approved'
  | 'pricing_policy_unapproved';

export type QuoteDecision = {
  route: QuoteRoute;
  reason: QuoteReason;
  /** Canonical catalog number, when the input could be normalized. */
  catalogNumber: string | null;
  /** The catalog row that drove the decision, when exactly one matched. */
  catalog: Pick<QuoteCatalogRow, 'model_type' | 'category' | 'availability'> | null;
};

export type CatalogLookup = (canonicalNumber: string) => Promise<readonly QuoteCatalogRow[]>;

const norm = (value: string | null | undefined) => (value ?? '').trim().toLowerCase();
const categoryItems = (value: string | null | undefined) =>
  norm(value).split(',').map((item) => item.trim()).filter(Boolean);

export function normalizeCatalogNumber(input: string): string | null {
  if (typeof input !== 'string' || input.length > 80) return null;
  return catalogNumberCanonical(input);
}

export async function decideCatalogQuote(
  rawCatalogNumber: string,
  lookup: CatalogLookup,
  policy: QuoteRoutingPolicy,
): Promise<QuoteDecision> {
  const catalogNumber = normalizeCatalogNumber(rawCatalogNumber);
  const review = (reason: QuoteReason, catalog: QuoteDecision['catalog'] = null): QuoteDecision =>
    ({ route: 'manual_review', reason, catalogNumber, catalog });

  if (!catalogNumber) return review('invalid_number');

  let rows: readonly QuoteCatalogRow[];
  try {
    rows = await lookup(catalogNumber);
  } catch {
    return review('lookup_unavailable');
  }
  if (!Array.isArray(rows) || rows.length === 0) return review('not_found');
  if (rows.length !== 1 || catalogNumberCanonical(rows[0].itl_catalog_number ?? '') !== catalogNumber) {
    return review('ambiguous');
  }

  const row = rows[0];
  const catalog = { model_type: row.model_type, category: row.category, availability: row.availability };
  const type = norm(row.model_type);
  const categories = categoryItems(row.category);

  // Humanized anywhere (type or any category item) is always manual review,
  // whatever the policy says.
  if (/humaniz/.test(type) || categories.some((c) => /humaniz/.test(c))) return review('humanized', catalog);

  const allowedTypes = new Set(policy.modelTypes.map(norm).filter(Boolean));
  const allowedCategories = new Set(policy.categories.map(norm).filter(Boolean));
  const allowedAvailability = new Set(policy.availability.map(norm).filter(Boolean));
  if (allowedTypes.size === 0 || allowedCategories.size === 0 || allowedAvailability.size === 0) {
    return review('pricing_policy_unapproved', catalog);
  }

  if (!allowedAvailability.has(norm(row.availability))) return review('not_ready', catalog);
  if (!type || !allowedTypes.has(type)) return review('pricing_policy_unapproved', catalog);
  if (categories.length === 0 || !categories.every((c) => allowedCategories.has(c))) {
    return review('category_not_approved', catalog);
  }

  return { route: 'standard', reason: 'eligible', catalogNumber, catalog };
}
