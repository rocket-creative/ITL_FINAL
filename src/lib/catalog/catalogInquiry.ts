import { decideCatalogQuote, type CatalogLookup, type QuoteDecision, type QuoteRoutingPolicy } from './quoteRouting';

/**
 * Server-side intake for the catalog order inquiry form.
 *
 * One inquiry -> one routing decision -> one hand-off to exactly one HubSpot
 * destination. Retries with the same inquiryId return the first result and
 * never submit or notify again. A failed hand-off is reported as not recorded,
 * so the visitor is never shown success for an inquiry staff did not receive.
 */

export type InquiryFields = Record<string, string>;

/** Explicit, reviewable map of route -> HubSpot destination. */
export type HubSpotDestination = 'catalog_standard_quote' | 'catalog_manual_review';
export const DESTINATION_BY_ROUTE: Record<QuoteDecision['route'], HubSpotDestination> = {
  standard: 'catalog_standard_quote',
  manual_review: 'catalog_manual_review',
};

export type HubSpotHandoff = {
  destination: HubSpotDestination;
  fields: InquiryFields;
};

/** Delivers one inquiry to one destination. Must throw on failure. */
export type InquirySink = (handoff: HubSpotHandoff, inquiryId: string) => Promise<void>;

export type InquiryResult = {
  recorded: boolean;
  duplicate: boolean;
  route: QuoteDecision['route'];
  reason: QuoteDecision['reason'];
  destination: HubSpotDestination;
};

/** Remembers results by inquiryId so retries never hand off twice. */
export interface InquiryStore {
  get(inquiryId: string): InquiryResult | undefined;
  /** Returns false if the id is already claimed (in flight or done). */
  claim(inquiryId: string): boolean;
  complete(inquiryId: string, result: InquiryResult): void;
  release(inquiryId: string): void;
}

/**
 * In-memory store, per server instance. Good enough for staging; production
 * needs a durable store shared across instances (rollout gate).
 */
export function memoryInquiryStore(ttlMs = 24 * 60 * 60 * 1000): InquiryStore {
  const done = new Map<string, { result: InquiryResult; at: number }>();
  const inFlight = new Set<string>();
  const sweep = () => {
    const cutoff = Date.now() - ttlMs;
    for (const [id, entry] of done) if (entry.at < cutoff) done.delete(id);
  };
  return {
    get: (id) => { sweep(); return done.get(id)?.result; },
    claim: (id) => {
      sweep();
      if (done.has(id) || inFlight.has(id)) return false;
      inFlight.add(id);
      return true;
    },
    complete: (id, result) => { inFlight.delete(id); done.set(id, { result, at: Date.now() }); },
    release: (id) => { inFlight.delete(id); },
  };
}

/**
 * Fields sent to HubSpot. The visitor's selection is kept separately as
 * visitor_model_type; model_type carries the catalog classification, so no
 * HubSpot workflow can be triggered by what the visitor picked.
 */
export function buildHandoff(fields: InquiryFields, decision: QuoteDecision, policyVersion: string): HubSpotHandoff {
  const { model_type: visitorModelType, catalog_number: submittedNumber, ...rest } = fields;
  return {
    destination: DESTINATION_BY_ROUTE[decision.route],
    fields: {
      ...rest,
      catalog_number: decision.catalogNumber ?? submittedNumber ?? '',
      catalog_number_submitted: submittedNumber ?? '',
      model_type: decision.catalog?.model_type ?? '',
      visitor_model_type: visitorModelType ?? '',
      catalog_category: decision.catalog?.category ?? '',
      catalog_availability: decision.catalog?.availability ?? '',
      quote_route: decision.route,
      quote_route_reason: decision.reason,
      quote_policy_version: policyVersion,
    },
  };
}

export async function handleCatalogInquiry(
  input: { inquiryId: string; fields: InquiryFields },
  deps: { lookup: CatalogLookup; policy: QuoteRoutingPolicy; sink: InquirySink; store: InquiryStore },
): Promise<InquiryResult & { handoff?: HubSpotHandoff; pending?: true }> {
  const previous = deps.store.get(input.inquiryId);
  if (previous) return { ...previous, duplicate: true };
  if (!deps.store.claim(input.inquiryId)) {
    // Same inquiry is being handled right now: do not hand off a second time.
    // The client retries with the same id and then gets the stored result.
    return { recorded: false, duplicate: true, pending: true, route: 'manual_review', reason: 'lookup_unavailable', destination: 'catalog_manual_review' };
  }

  const decision = await decideCatalogQuote(input.fields.catalog_number ?? '', deps.lookup, deps.policy);
  const handoff = buildHandoff(input.fields, decision, deps.policy.version);
  try {
    await deps.sink(handoff, input.inquiryId);
  } catch {
    // Not recorded: let the visitor retry with the same id. Never fall back to
    // the standard path or any pricing email.
    deps.store.release(input.inquiryId);
    return { recorded: false, duplicate: false, route: decision.route, reason: decision.reason, destination: handoff.destination };
  }
  const result: InquiryResult = {
    recorded: true, duplicate: false, route: decision.route, reason: decision.reason, destination: handoff.destination,
  };
  deps.store.complete(input.inquiryId, result);
  return { ...result, handoff };
}
