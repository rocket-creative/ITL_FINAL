import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { isCatalogQuotePreviewEnabled } from '@/lib/catalog/quotePreviewMode';
import { assessCatalogQuote, type QuoteCatalogRow } from '@/lib/catalog/quoteRouting';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const input = z.object({ catalogNumber: z.string().max(80) }).strict();
const responseHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const respond = (body: object, status = 200) => Response.json(body, { status, headers: responseHeaders });

// Local preview only, including on Vercel: builds run with NODE_ENV=production.
// This endpoint cannot submit or alter a CRM record and accepts no contact data.
export async function POST(request: Request) {
  if (!isCatalogQuotePreviewEnabled()) {
    return respond({ error: 'Not found' }, 404);
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return respond({ error: 'Expected JSON' }, 415);
  }
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return respond({ error: 'Invalid catalog number input' }, 400);

  const approvedTypes = new Set((process.env.ITL_CATALOG_QUOTE_PREVIEW_STANDARD_TYPES ?? '')
    .split(',').map((value) => value.trim().toLowerCase()).filter(Boolean));
  const decision = await assessCatalogQuote(parsed.data.catalogNumber, async (canonical) => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Catalog not configured');
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.from('catalog_models')
      .select('itl_catalog_number,model_type,category,availability')
      .ilike('itl_catalog_number', canonical)
      .limit(2)
      .abortSignal(AbortSignal.timeout(2500));
    if (error || !data) throw new Error('Catalog read failed');
    return data as QuoteCatalogRow[];
  }, approvedTypes);

  return respond({ mode: 'preview', emailSent: false, ...decision });
}
