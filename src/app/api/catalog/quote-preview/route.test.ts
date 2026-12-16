import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { POST } from './route';

vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn() }));

function request(body: unknown) {
  return new Request('http://localhost/api/catalog/quote-preview/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('ITL_CATALOG_QUOTE_PREVIEW', '1');
  vi.stubEnv('ITL_CATALOG_QUOTE_PREVIEW_STANDARD_TYPES', 'knockin');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://catalog.example.invalid');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'fictional-key');
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

function mockCatalog(data: object[] | null, error: object | null = null) {
  const abortSignal = vi.fn().mockResolvedValue({ data, error });
  const limit = vi.fn().mockReturnValue({ abortSignal });
  const ilike = vi.fn().mockReturnValue({ limit });
  const select = vi.fn().mockReturnValue({ ilike });
  const from = vi.fn().mockReturnValue({ select });
  vi.mocked(createClient).mockReturnValue({ from } as unknown as ReturnType<typeof createClient>);
  return { from, select, ilike, limit, abortSignal };
}

describe('local quote preview HTTP handler', () => {
  it('uses an exact bounded catalog lookup and no other service', async () => {
    const db = mockCatalog([{ itl_catalog_number: 'KI 100001', model_type: 'Knockin', category: 'Example', availability: 'Live' }]);
    const response = await POST(request({ catalogNumber: 'ki-100001' }));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ mode: 'preview', route: 'standard_candidate', reason: 'eligible', emailSent: false });
    expect(db.from).toHaveBeenCalledWith('catalog_models');
    expect(db.select).toHaveBeenCalledWith('itl_catalog_number,model_type,category,availability');
    expect(db.ilike).toHaveBeenCalledWith('itl_catalog_number', 'KI 100001');
    expect(db.limit).toHaveBeenCalledWith(2);
  });

  it('rejects a payload containing identity fields or a client-supplied price route', async () => {
    const response = await POST(request({ catalogNumber: 'KI 100001', email: 'fake@example.test', route: 'standard_candidate' }));
    expect(response.status).toBe(400);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('routes catalog errors to manual review without leaking the error', async () => {
    mockCatalog(null, { message: 'private detail' });
    const response = await POST(request({ catalogNumber: 'KI 100001' }));
    expect(await response.json()).toEqual({ mode: 'preview', emailSent: false, route: 'manual_review', reason: 'lookup_unavailable' });
  });

  it('never performs even a catalog read in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await POST(request({ catalogNumber: 'KI 100001' }))).status).toBe(404);
    expect(createClient).not.toHaveBeenCalled();
  });
});
