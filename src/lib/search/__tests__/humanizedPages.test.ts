import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchHumanizedPages } from '../humanizedPages';
import { parseQuery } from '../parseQuery';

const db = vi.hoisted(() => ({
  page: vi.fn(),
  catalog: vi.fn(),
  symbols: vi.fn(),
}));

vi.mock('@/lib/gene-expansion/db', () => ({ getBuildInquiryPage: db.page }));
vi.mock('@/lib/catalog/supabaseClient', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => table === 'gene'
        ? { ilike: (_key: string, value: string) => ({ limit: () => db.symbols(value) }) }
        : { in: (_key: string, values: string[]) => ({ order: () => db.catalog(values) }) },
    }),
  },
}));

const published = { page: { is_indexable: true } };

beforeEach(() => {
  vi.resetAllMocks();
  db.catalog.mockResolvedValue({ data: [], error: null });
  db.symbols.mockResolvedValue({ data: [], error: null });
  db.page.mockResolvedValue(null);
});

describe('direct Humanized site search results', () => {
  it.each(['Trex1', 'trex1 humanized', 'Humanized Trex1 mouse model', '  TREX1  '])(
    'finds a published custom page for %s without advertising inventory',
    async (q) => {
      db.page.mockResolvedValue(published);
      const result = await searchHumanizedPages(parseQuery(q, ['Trex1']));
      expect(result[0]).toMatchObject({
        title: 'Trex1 Humanized',
        url: '/all-catalog-mouse-models/gene/Trex1/humanized/',
        category: 'Humanized model options',
        description: 'Check availability, explore custom options, and request a quote.',
      });
    },
  );

  it('supports a gene missing from the catalog index', async () => {
    db.symbols.mockResolvedValue({ data: [{ symbol: 'Qk' }], error: null });
    db.page.mockResolvedValue(published);
    const [hit] = await searchHumanizedPages(parseQuery('humanized qk'));
    expect(hit?.url).toBe('/all-catalog-mouse-models/gene/Qk/humanized/');
    expect(db.symbols).toHaveBeenCalledWith('qk');
  });

  it('lets catalog rows win over a custom-page record', async () => {
    db.page.mockResolvedValue(published);
    db.catalog.mockResolvedValue({ data: [{ model_type: 'Humanized' }], error: null });
    const [hit] = await searchHumanizedPages(parseQuery('Trex1', ['Trex1']));
    expect(hit?.category).toBe('Humanized catalog pages');
  });

  it('does not surface noindex pages, missing pages, or other modification searches', async () => {
    db.page.mockResolvedValue({ page: { is_indexable: false } });
    expect(await searchHumanizedPages(parseQuery('Trex1 humanized', ['Trex1']))).toEqual([]);
    db.page.mockResolvedValue(null);
    expect(await searchHumanizedPages(parseQuery('Trex1 humanized', ['Trex1']))).toEqual([]);
    db.page.mockResolvedValue(published);
    expect(await searchHumanizedPages(parseQuery('Trex1 knockout', ['Trex1']))).toEqual([]);
  });

  it('does not imply there is no stock when the catalog is unavailable', async () => {
    db.page.mockResolvedValue(published);
    db.catalog.mockResolvedValue({ data: null, error: { message: 'unavailable' } });
    expect(await searchHumanizedPages(parseQuery('Trex1', ['Trex1']))).toEqual([]);
  });
});
