import { afterEach, describe, expect, it, vi } from 'vitest';
import { assessCatalogQuote, type QuoteCatalogRow } from '../quoteRouting';
import { isCatalogQuotePreviewEnabled } from '../quotePreviewMode';

const approved = new Set(['knockin']);
const standard: QuoteCatalogRow = {
  itl_catalog_number: 'KI 100001', model_type: 'Knockin', category: 'Example', availability: 'Live',
};
const humanized: QuoteCatalogRow = {
  itl_catalog_number: 'HU 100001', model_type: 'Humanized', category: 'Target-Humanized', availability: 'In Development',
};

const lookup = (...rows: QuoteCatalogRow[]) => vi.fn(async (_id: string) => rows);

afterEach(() => vi.unstubAllEnvs());

describe('catalog quote routing', () => {
  it('uses the canonical catalog number and catalog data for an eligible regular knock-in', async () => {
    const find = lookup(standard);
    expect(await assessCatalogQuote('ki-100001', find, approved)).toEqual({ route: 'standard_candidate', reason: 'eligible' });
    expect(find).toHaveBeenCalledExactlyOnceWith('KI 100001');
  });

  it('preserves manual review for humanized regardless of type approval', async () => {
    expect(await assessCatalogQuote('hu100001', lookup(humanized), new Set(['humanized']))).toEqual({ route: 'manual_review', reason: 'humanized' });
  });

  it('fails closed when model type and catalog category disagree', async () => {
    expect((await assessCatalogQuote('KI 100001', lookup({ ...standard, category: 'Target-Humanized' }), approved)).reason).toBe('humanized');
  });

  it.each(['In Development', 'F0 live', 'Cryopreserved', 'Not live', null])('does not quote from availability %s', async (availability) => {
    const result = await assessCatalogQuote('KI 100001', lookup({ ...standard, availability }), approved);
    expect(result).toEqual({ route: 'manual_review', reason: 'not_ready' });
  });

  it('does not classify an item as eligible with no approved policy', async () => {
    expect((await assessCatalogQuote('KI 100001', lookup(standard), new Set())).reason).toBe('pricing_policy_unapproved');
  });

  it('does not use history or similar descriptions if the catalog number is unknown', async () => {
    expect((await assessCatalogQuote('KI 100002', lookup(), approved)).reason).toBe('not_found');
    expect((await assessCatalogQuote('KI 100002', lookup(standard), approved)).reason).toBe('ambiguous');
  });

  it('fails closed for duplicate results or an unavailable catalog', async () => {
    expect((await assessCatalogQuote('KI 100001', lookup(standard, standard), approved)).reason).toBe('ambiguous');
    expect((await assessCatalogQuote('KI 100001', async () => { throw Error('unavailable'); }, approved)).reason).toBe('lookup_unavailable');
  });

  it('never calls Supabase for blank, malformed, wildcard or overlong numbers', async () => {
    const find = lookup(standard);
    for (const input of ['', 'not a catalog number', 'KI%100001', 'KI' + '0'.repeat(100)]) {
      expect((await assessCatalogQuote(input, find, approved)).reason).toBe('invalid_number');
    }
    expect(find).not.toHaveBeenCalled();
  });

  it('re-resolves a repeat requester by SKU every time, without contact properties', async () => {
    const find = vi.fn(async (id: string) => id === standard.itl_catalog_number ? [standard] : [humanized]);
    expect((await assessCatalogQuote('KI 100001', find, approved)).route).toBe('standard_candidate');
    expect((await assessCatalogQuote('HU 100001', find, approved)).route).toBe('manual_review');
  });
});

describe('preview isolation', () => {
  it('stays off by default and cannot be enabled in a production build', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ITL_CATALOG_QUOTE_PREVIEW', '0');
    expect(isCatalogQuotePreviewEnabled()).toBe(false);
    vi.stubEnv('ITL_CATALOG_QUOTE_PREVIEW', '1');
    expect(isCatalogQuotePreviewEnabled()).toBe(true);
    vi.stubEnv('NODE_ENV', 'production');
    expect(isCatalogQuotePreviewEnabled()).toBe(false);
  });
});
