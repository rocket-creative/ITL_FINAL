import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => {
  const state = { rows: [] as object[] | null, error: null as object | null };
  const abortSignal = vi.fn(async () => ({ data: state.rows, error: state.error }));
  const limit = vi.fn(() => ({ abortSignal }));
  const eq = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { state, from, select, eq, limit };
});
vi.mock('@/lib/catalog/supabaseClient', () => ({ supabase: { from: db.from } }));

const fictional = {
  firstname: 'Test', lastname: 'Person', email: 'test.person@example.invalid',
  strain_name: 'Example strain', how_did_you_hear_about_us: 'Google / Web Search',
};

function post(body: unknown) {
  return new Request('http://localhost/api/catalog/inquiry/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

async function load() {
  vi.resetModules();
  return (await import('./route')).POST;
}

beforeEach(() => {
  vi.stubEnv('VERCEL_ENV', 'preview');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://catalog.example.invalid');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'fictional-anon-key');
  db.state.rows = [{ itl_catalog_number: 'HU 254159', model_type: 'Humanized', category: 'Target-Humanized', availability: 'In Development' }];
  db.state.error = null;
  vi.spyOn(console, 'info').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); vi.restoreAllMocks(); });

describe('POST /api/catalog/inquiry', () => {
  it('is not reachable in production and touches no service', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const POST = await load();
    const res = await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'HU 254159', model_type: 'Knockin' } }));
    expect(res.status).toBe(404);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('routes HU 254159 to review with an exact server-side lookup, no email, no credentials in the response', async () => {
    const POST = await load();
    const res = await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'hu254159', model_type: 'Knockin' } }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(body).toMatchObject({ recorded: true, route: 'manual_review', reason: 'humanized', emailSent: false, mode: 'staging' });
    expect(db.from).toHaveBeenCalledWith('catalog_models');
    expect(db.select).toHaveBeenCalledWith('itl_catalog_number,model_type,category,availability');
    expect(db.eq).toHaveBeenCalledWith('itl_catalog_number', 'HU 254159');
    expect(db.limit).toHaveBeenCalledWith(2);
    expect(JSON.stringify(body)).not.toContain('fictional-anon-key');
    expect(JSON.stringify(body)).not.toContain('catalog.example.invalid');
  });

  it('rejects a browser-supplied route, policy or price flag', async () => {
    const POST = await load();
    for (const extra of [{ quote_route: 'standard' }, { route: 'standard' }, { approved: true }]) {
      const res = await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'KI 242813', model_type: 'Knockin', ...extra } }));
      expect(res.status).toBe(400);
      const top = await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'KI 242813', model_type: 'Knockin' }, ...extra }));
      expect(top.status).toBe(400);
    }
    expect(db.from).not.toHaveBeenCalled();
  });

  it('a database error goes to manual review without leaking the error', async () => {
    db.state.rows = null;
    db.state.error = { message: 'private detail' };
    const POST = await load();
    const body = await (await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'KI 242813', model_type: 'Knockin' } }))).json();
    expect(body).toMatchObject({ recorded: true, route: 'manual_review', reason: 'lookup_unavailable' });
    expect(JSON.stringify(body)).not.toContain('private detail');
  });

  it('reports not recorded (503) when the HubSpot hand-off fails', async () => {
    vi.stubEnv('ITL_QUOTE_ROUTING_FAKE_SINK', 'fail');
    const POST = await load();
    const res = await POST(post({ inquiryId: crypto.randomUUID(), fields: { ...fictional, catalog_number: 'HU 254159', model_type: 'Knockin' } }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ recorded: false, emailSent: false });
  });

  it('a retried request is answered from the first result', async () => {
    const POST = await load();
    const inquiryId = crypto.randomUUID();
    const body = { inquiryId, fields: { ...fictional, catalog_number: 'HU 254159', model_type: 'Knockin' } };
    const first = await (await POST(post(body))).json();
    const second = await (await POST(post(body))).json();
    expect(first).toMatchObject({ recorded: true, duplicate: false });
    expect(second).toMatchObject({ recorded: true, duplicate: true, route: first.route });
    expect(second.stagingHandoff).toBeUndefined();
    expect(db.from).toHaveBeenCalledOnce();
  });
});
