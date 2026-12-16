import { describe, expect, it, vi } from 'vitest';
import { handleCatalogInquiry, memoryInquiryStore, type InquirySink } from '../catalogInquiry';
import type { QuoteCatalogRow } from '../quoteRouting';
import { STAGING_EXAMPLE_POLICY } from '../quoteRoutingPolicy';

const HU_254159: QuoteCatalogRow = {
  itl_catalog_number: 'HU 254159', model_type: 'Humanized', category: 'Target-Humanized', availability: 'In Development',
};
const KI_242813: QuoteCatalogRow = {
  itl_catalog_number: 'KI 242813', model_type: 'Knockin', category: 'Point Mutation, Immunodeficient', availability: 'Live',
};
const catalog = vi.fn(async (n: string) => [HU_254159, KI_242813].filter((r) => r.itl_catalog_number === n));

// Fictional contact.
const contact = {
  firstname: 'Test', lastname: 'Person', email: 'test.person@example.invalid',
  strain_name: 'Example strain', how_did_you_hear_about_us: 'Google / Web Search',
};

function setup(sink: InquirySink = vi.fn(async () => {})) {
  return { sink, deps: { lookup: catalog, policy: STAGING_EXAMPLE_POLICY, sink, store: memoryInquiryStore() } };
}

describe('handleCatalogInquiry', () => {
  it('HU 254159 goes to manual review even when the visitor selected Knockin', async () => {
    const { sink, deps } = setup();
    const result = await handleCatalogInquiry(
      { inquiryId: 'a', fields: { ...contact, catalog_number: 'hu-254159', model_type: 'Knockin' } }, deps);
    expect(result).toMatchObject({ recorded: true, route: 'manual_review', reason: 'humanized', destination: 'catalog_manual_review' });
    expect(sink).toHaveBeenCalledOnce();
    const [handoff] = vi.mocked(sink).mock.calls[0];
    expect(handoff.destination).toBe('catalog_manual_review');
    // The field HubSpot workflows read carries the catalog classification, not the visitor's pick.
    expect(handoff.fields).toMatchObject({
      catalog_number: 'HU 254159', catalog_number_submitted: 'hu-254159',
      model_type: 'Humanized', visitor_model_type: 'Knockin', quote_route: 'manual_review',
    });
  });

  it('an eligible regular knock-in uses the standard destination', async () => {
    const { sink, deps } = setup();
    const result = await handleCatalogInquiry(
      { inquiryId: 'b', fields: { ...contact, catalog_number: 'KI242813', model_type: 'Not sure' } }, deps);
    expect(result).toMatchObject({ recorded: true, route: 'standard', destination: 'catalog_standard_quote' });
    expect(vi.mocked(sink).mock.calls[0][0].fields).toMatchObject({ model_type: 'Knockin', visitor_model_type: 'Not sure' });
  });

  it('a mismatched form value cannot move an eligible item off the catalog decision', async () => {
    const { deps } = setup();
    const result = await handleCatalogInquiry(
      { inquiryId: 'c', fields: { ...contact, catalog_number: 'KI 242813', model_type: 'Humanized' } }, deps);
    expect(result.route).toBe('standard');
  });

  it('a failed lookup is recorded for manual review and never goes standard', async () => {
    const { sink, deps } = setup();
    const failing = { ...deps, lookup: vi.fn(async () => { throw new Error('down'); }) };
    const result = await handleCatalogInquiry(
      { inquiryId: 'd', fields: { ...contact, catalog_number: 'KI 242813', model_type: 'Knockin' } }, failing);
    expect(result).toMatchObject({ recorded: true, route: 'manual_review', reason: 'lookup_unavailable', destination: 'catalog_manual_review' });
    expect(vi.mocked(sink).mock.calls[0][0].fields.model_type).toBe('');
  });

  it('a missing or unknown catalog number is recorded for manual review', async () => {
    const { deps } = setup();
    expect(await handleCatalogInquiry({ inquiryId: 'e1', fields: { ...contact, model_type: 'Knockin' } }, deps))
      .toMatchObject({ recorded: true, route: 'manual_review', reason: 'invalid_number' });
    expect(await handleCatalogInquiry({ inquiryId: 'e2', fields: { ...contact, catalog_number: 'KI 999999', model_type: 'Knockin' } }, deps))
      .toMatchObject({ recorded: true, route: 'manual_review', reason: 'not_found' });
  });

  it('a duplicate request with the same inquiryId hands off only once', async () => {
    const { sink, deps } = setup();
    const input = { inquiryId: 'f', fields: { ...contact, catalog_number: 'KI 242813', model_type: 'Knockin' } };
    const first = await handleCatalogInquiry(input, deps);
    const second = await handleCatalogInquiry(input, deps);
    expect(first).toMatchObject({ recorded: true, duplicate: false });
    expect(second).toMatchObject({ recorded: true, duplicate: true, route: first.route });
    expect(second.handoff).toBeUndefined();
    expect(sink).toHaveBeenCalledOnce();
  });

  it('concurrent duplicates do not hand off twice', async () => {
    let release!: () => void;
    const sink = vi.fn(() => new Promise<void>((r) => { release = r; }));
    const { deps } = setup(sink);
    const input = { inquiryId: 'g', fields: { ...contact, catalog_number: 'KI 242813', model_type: 'Knockin' } };
    const first = handleCatalogInquiry(input, deps);
    await vi.waitFor(() => expect(sink).toHaveBeenCalledOnce());
    const second = await handleCatalogInquiry(input, deps);
    expect(second).toMatchObject({ recorded: false, duplicate: true, pending: true });
    release();
    expect(await first).toMatchObject({ recorded: true });
    expect(sink).toHaveBeenCalledOnce();
  });

  it('a HubSpot failure is not shown as recorded, and a retry with the same id can succeed once', async () => {
    const sink = vi.fn().mockRejectedValueOnce(new Error('HubSpot 500')).mockResolvedValue(undefined);
    const { deps } = setup(sink);
    const input = { inquiryId: 'h', fields: { ...contact, catalog_number: 'HU 254159', model_type: 'Knockin' } };
    expect(await handleCatalogInquiry(input, deps)).toMatchObject({ recorded: false, route: 'manual_review' });
    expect(await handleCatalogInquiry(input, deps)).toMatchObject({ recorded: true, duplicate: false, route: 'manual_review' });
    expect(await handleCatalogInquiry(input, deps)).toMatchObject({ recorded: true, duplicate: true });
    expect(sink).toHaveBeenCalledTimes(2);
    // Every attempt targeted manual review; none fell back to the standard path.
    for (const [handoff] of sink.mock.calls) expect(handoff.destination).toBe('catalog_manual_review');
  });
});
