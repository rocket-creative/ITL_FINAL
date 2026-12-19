import { describe, expect, it, vi } from 'vitest';
import { decideCatalogQuote, type QuoteCatalogRow, type QuoteRoutingPolicy } from '../quoteRouting';
import { APPROVED_QUOTE_POLICY, STAGING_EXAMPLE_POLICY, quoteRoutingMode, quoteRoutingPolicy } from '../quoteRoutingPolicy';

// Real catalog classifications (read from the public catalog API, 2026-12-16).
const HU_254159: QuoteCatalogRow = {
  itl_catalog_number: 'HU 254159', model_type: 'Humanized', category: 'Target-Humanized', availability: 'In Development',
};
const KI_242813: QuoteCatalogRow = {
  itl_catalog_number: 'KI 242813', model_type: 'Knockin', category: 'Point Mutation, Immunodeficient', availability: 'Live',
};

const policy: QuoteRoutingPolicy = STAGING_EXAMPLE_POLICY;
const lookup = (...rows: QuoteCatalogRow[]) => vi.fn(async (_n: string) => rows);
const byNumber = (...rows: QuoteCatalogRow[]) =>
  vi.fn(async (n: string) => rows.filter((r) => r.itl_catalog_number === n));

describe('decideCatalogQuote', () => {
  it('sends an eligible, live regular knock-in to the standard path', async () => {
    const find = lookup(KI_242813);
    expect(await decideCatalogQuote('KI 242813', find, policy)).toMatchObject({
      route: 'standard', reason: 'eligible', catalogNumber: 'KI 242813',
      catalog: { model_type: 'Knockin', availability: 'Live' },
    });
    expect(find).toHaveBeenCalledExactlyOnceWith('KI 242813');
  });

  it('sends HU 254159 to manual review even if the policy approved humanized', async () => {
    const anyPolicy = { ...policy, modelTypes: ['Humanized', 'Knockin'], categories: ['Target-Humanized'], availability: ['In Development', 'Live'] };
    expect(await decideCatalogQuote('HU 254159', lookup(HU_254159), anyPolicy)).toMatchObject({ route: 'manual_review', reason: 'humanized' });
  });

  it('treats a humanized category on a knock-in row as humanized', async () => {
    const row = { ...KI_242813, category: 'Point Mutation, Target-Humanized' };
    expect((await decideCatalogQuote('KI 242813', lookup(row), policy)).reason).toBe('humanized');
  });

  it.each([
    'HU 254159', 'hu254159', 'HU-254159', 'hu 254159', '  HU_254159  ', 'HU–254159', 'Hu.254159',
  ])('normalizes catalog number formatting: %j', async (input) => {
    const find = byNumber(HU_254159);
    expect(await decideCatalogQuote(input, find, policy)).toMatchObject({ reason: 'humanized', catalogNumber: 'HU 254159' });
    expect(find).toHaveBeenCalledWith('HU 254159');
  });

  it.each(['In Development', 'Sperm Cryopreserved', 'Embryo Cryopreserved', 'F0 Live', 'F1 Live', 'F0 Embryo Cryopreserved', null])(
    'sends unavailable or not-approved stock (%s) to manual review', async (availability) => {
      expect(await decideCatalogQuote('KI 242813', lookup({ ...KI_242813, availability }), policy))
        .toMatchObject({ route: 'manual_review', reason: 'not_ready' });
    });

  it('requires every category item to be approved', async () => {
    const row = { ...KI_242813, category: 'Point Mutation, Disease Model' };
    expect((await decideCatalogQuote('KI 242813', lookup(row), policy)).reason).toBe('category_not_approved');
    expect((await decideCatalogQuote('KI 242813', lookup({ ...KI_242813, category: null }), policy)).reason).toBe('category_not_approved');
  });

  it('sends model types outside the allowlist to manual review', async () => {
    const ko = { ...KI_242813, itl_catalog_number: 'KO 100001', model_type: 'Knockout' };
    expect((await decideCatalogQuote('KO 100001', lookup(ko), policy)).reason).toBe('pricing_policy_unapproved');
  });

  it('with the approved production policy still empty, nothing is standard', async () => {
    expect(await decideCatalogQuote('KI 242813', lookup(KI_242813), APPROVED_QUOTE_POLICY))
      .toMatchObject({ route: 'manual_review', reason: 'pricing_policy_unapproved' });
  });

  it('never quotes on a failed, missing or unclear lookup', async () => {
    const failed = vi.fn(async () => { throw new Error('timeout'); });
    expect((await decideCatalogQuote('KI 242813', failed, policy)).reason).toBe('lookup_unavailable');
    expect((await decideCatalogQuote('KI 999999', lookup(), policy)).reason).toBe('not_found');
    expect((await decideCatalogQuote('KI 242813', lookup(KI_242813, KI_242813), policy)).reason).toBe('ambiguous');
    expect((await decideCatalogQuote('KI 242814', lookup(KI_242813), policy)).reason).toBe('ambiguous');
    expect((await decideCatalogQuote('KI 242813', vi.fn(async () => null as never), policy)).reason).toBe('not_found');
  });

  it('never looks up blank, malformed, wildcard or overlong numbers', async () => {
    const find = lookup(KI_242813);
    for (const input of ['', 'Knockin', 'KI%242813', 'KI 24*', 'KI' + '0'.repeat(100), 'ZZ 242813']) {
      expect(await decideCatalogQuote(input, find, policy)).toMatchObject({ route: 'manual_review', reason: 'invalid_number' });
    }
    expect(find).not.toHaveBeenCalled();
  });
});

describe('quoteRoutingMode', () => {
  it('is always off in production, whatever flags are set', () => {
    expect(quoteRoutingMode({ VERCEL_ENV: 'production', NODE_ENV: 'production', ITL_QUOTE_ROUTING_STAGING: '1' } as NodeJS.ProcessEnv)).toBe('off');
    expect(quoteRoutingMode({ NODE_ENV: 'production', ITL_QUOTE_ROUTING_STAGING: '1' } as NodeJS.ProcessEnv)).toBe('off');
  });

  it('is staging on Vercel previews and opt-in for local development', () => {
    expect(quoteRoutingMode({ VERCEL_ENV: 'preview', NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBe('staging');
    expect(quoteRoutingMode({ NODE_ENV: 'development' } as NodeJS.ProcessEnv)).toBe('off');
    expect(quoteRoutingMode({ NODE_ENV: 'development', ITL_QUOTE_ROUTING_STAGING: '1' } as NodeJS.ProcessEnv)).toBe('staging');
  });

  it('only staging uses the example policy', () => {
    expect(quoteRoutingPolicy('staging')).toBe(STAGING_EXAMPLE_POLICY);
    expect(quoteRoutingPolicy('off')).toBe(APPROVED_QUOTE_POLICY);
    expect(APPROVED_QUOTE_POLICY).toMatchObject({ modelTypes: [], categories: [], availability: [] });
  });
});
