import type { QuoteRoutingPolicy } from './quoteRouting';

/**
 * Where catalog inquiry routing runs.
 *
 * - "off": the order form keeps its existing behaviour (browser posts to HubSpot,
 *   the HubSpot-side HU 254159 guard stays in charge). This is the ONLY mode a
 *   production deployment can be in. Turning routing on in production needs an
 *   approved policy below AND a reviewed code change to this function.
 * - "staging": Vercel preview deployments, or local development with
 *   ITL_QUOTE_ROUTING_STAGING=1. The form posts to /api/catalog/inquiry, which
 *   decides the route server-side and hands the inquiry to a FAKE HubSpot
 *   destination. Nothing reaches HubSpot, no email is sent, nothing is written
 *   to the database.
 */
export type QuoteRoutingMode = 'off' | 'staging';

export function quoteRoutingMode(env: NodeJS.ProcessEnv = process.env): QuoteRoutingMode {
  if (env.VERCEL_ENV === 'production') return 'off';
  if (env.VERCEL_ENV === 'preview') return 'staging';
  if (env.NODE_ENV === 'development' && env.ITL_QUOTE_ROUTING_STAGING === '1') return 'staging';
  return 'off';
}

/**
 * The ITL-approved policy. Empty until Greg confirms the rules, which sends
 * every inquiry to manual review. Do not fill this from the catalog or infer
 * prices: it lists which catalog classifications may use the existing standard
 * quote path, nothing more.
 */
export const APPROVED_QUOTE_POLICY: QuoteRoutingPolicy = {
  version: 'unapproved',
  modelTypes: [],
  categories: [],
  availability: [],
};

/**
 * STAGING ONLY. A fictional example so staging can exercise the standard path.
 * It is not an ITL decision and must never be used outside staging.
 */
export const STAGING_EXAMPLE_POLICY: QuoteRoutingPolicy = {
  version: 'staging-example-not-approved',
  modelTypes: ['Knockin'],
  categories: ['Point Mutation', 'Immunodeficient', 'Overexpression', 'Fluorescent Model', 'Other'],
  availability: ['Live'],
};

export function quoteRoutingPolicy(mode: QuoteRoutingMode): QuoteRoutingPolicy {
  return mode === 'staging' ? STAGING_EXAMPLE_POLICY : APPROVED_QUOTE_POLICY;
}
