import { z } from 'zod';
import { supabase } from '@/lib/catalog/supabaseClient';
import type { QuoteCatalogRow } from '@/lib/catalog/quoteRouting';
import { quoteRoutingMode, quoteRoutingPolicy } from '@/lib/catalog/quoteRoutingPolicy';
import {
  handleCatalogInquiry,
  memoryInquiryStore,
  type HubSpotHandoff,
  type InquirySink,
} from '@/lib/catalog/catalogInquiry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const respond = (body: object, status = 200) => Response.json(body, { status, headers });

const text = (max: number) => z.string().trim().max(max);

/**
 * The order form's own fields, nothing else. .strict() rejects any extra key,
 * so a browser cannot supply a route, policy, price or "approved" flag.
 */
const fieldsSchema = z.object({
  firstname: text(100).min(1),
  lastname: text(100).min(1),
  email: z.string().trim().email().max(254),
  phone: text(40).optional(),
  institution: text(200).optional(),
  strain_name: text(200).min(1),
  catalog_number: text(80).min(1),
  model_type: text(60).min(1),
  how_did_you_hear_about_us: text(100).min(1),
  quantity: text(60).optional(),
  message: text(5000).optional(),
}).strict();

const bodySchema = z.object({
  inquiryId: z.string().uuid(),
  fields: fieldsSchema,
}).strict();

const store = memoryInquiryStore();

/** Server-side, read-only, exact catalog lookup. Credentials never leave the server. */
async function lookupCatalog(canonical: string): Promise<QuoteCatalogRow[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error('catalog not configured');
  }
  const { data, error } = await supabase
    .from('catalog_models')
    .select('itl_catalog_number,model_type,category,availability')
    .eq('itl_catalog_number', canonical)
    .limit(2)
    .abortSignal(AbortSignal.timeout(2500));
  if (error || !Array.isArray(data)) throw new Error('catalog read failed');
  return data as QuoteCatalogRow[];
}

/**
 * STAGING sink: stands in for HubSpot. It records the hand-off in the server
 * log (no contact details) and sends nothing anywhere. ITL_QUOTE_ROUTING_FAKE_SINK=fail
 * simulates a HubSpot outage so the failure path can be tested.
 */
const stagingSink: InquirySink = async (handoff: HubSpotHandoff, inquiryId: string) => {
  if (process.env.ITL_QUOTE_ROUTING_FAKE_SINK === 'fail') throw new Error('simulated HubSpot failure');
  console.info('[quote-routing:staging] handoff', JSON.stringify({
    inquiryId,
    destination: handoff.destination,
    catalog_number: handoff.fields.catalog_number,
    model_type: handoff.fields.model_type,
    visitor_model_type: handoff.fields.visitor_model_type,
    quote_route: handoff.fields.quote_route,
    quote_route_reason: handoff.fields.quote_route_reason,
  }));
};

export async function POST(request: Request) {
  const mode = quoteRoutingMode();
  if (mode === 'off') return respond({ error: 'Not found' }, 404);

  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return respond({ error: 'Expected JSON' }, 415);
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return respond({ recorded: false, error: 'Invalid inquiry' }, 400);

  const fields = Object.fromEntries(
    Object.entries(parsed.data.fields).filter(([, v]) => typeof v === 'string' && v !== ''),
  ) as Record<string, string>;

  const result = await handleCatalogInquiry(
    { inquiryId: parsed.data.inquiryId, fields },
    { lookup: lookupCatalog, policy: quoteRoutingPolicy(mode), sink: stagingSink, store },
  );

  const { handoff, ...publicResult } = result;
  return respond(
    {
      ...publicResult,
      mode,
      emailSent: false,
      // Staging only: show testers exactly what HubSpot would have received.
      ...(handoff ? { stagingHandoff: handoff } : {}),
    },
    result.recorded ? 200 : result.pending ? 409 : 503,
  );
}
