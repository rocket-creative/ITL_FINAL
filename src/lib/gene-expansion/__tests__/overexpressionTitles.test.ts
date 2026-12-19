import { describe, expect, it } from 'vitest';
import { titleParts } from '../catalogTypeMap';
import { buildBuildInquiryMetadata, effectiveIndexable } from '../metadata';
import { buildPageCopy } from '../content';
import type { GeneRow, ModelTypeRow } from '../db';

const gene = {
  symbol: 'Trp53',
  name: 'transformation related protein 53',
  impc_viability: 'viable',
  expression_profile: {},
  has_human_ortholog: true,
  existing_allele_count: 4,
  disease_associated: true,
  existing_conditional_count: 2,
  expression_specificity: 'broad',
  clinvar_pathogenic_count: 3,
  omim_ids: ['191170'],
} as unknown as GeneRow;

const overexpression = {
  slug: 'overexpression',
  display_name: 'Overexpression / Safe Harbor',
} as ModelTypeRow;

const knockout = { slug: 'knockout', display_name: 'Knockout' } as ModelTypeRow;

describe('overexpression page titles', () => {
  it('drops the slash from the title phrase and names the noun in full', () => {
    expect(titleParts(overexpression.slug, overexpression.display_name)).toEqual({
      phrase: 'Overexpression',
      noun: 'Mouse Model',
    });
  });

  it('leaves every other model type on its existing wording', () => {
    expect(titleParts(knockout.slug, knockout.display_name)).toEqual({
      phrase: 'Knockout',
      noun: 'Mouse',
    });
  });

  it('puts the searched phrase in the title', () => {
    const meta = buildBuildInquiryMetadata(gene, overexpression, true);
    expect(meta.title).toBe('Trp53 Overexpression Mouse Model');
    // The phrase people type, intact and in order.
    expect(String(meta.title).toLowerCase()).toContain('overexpression mouse model');
  });

  it('puts the same phrase in the H1', () => {
    expect(buildPageCopy(gene, overexpression).h1).toBe('Trp53 Overexpression Mouse Model');
  });

  it('keeps the slash out of the description', () => {
    const meta = buildBuildInquiryMetadata(gene, overexpression, true);
    expect(meta.description).toContain('Trp53 overexpression mice');
    expect(meta.description).not.toContain('safe harbor');
  });

  it('does not change a knockout title', () => {
    expect(buildBuildInquiryMetadata(gene, knockout, true).title).toBe('Trp53 Knockout mouse');
    expect(buildPageCopy(gene, knockout).h1).toBe('Trp53 Knockout Mouse');
  });

  it('still passes the copy lint, so the retitle does not force noindex', () => {
    const meta = buildBuildInquiryMetadata(gene, overexpression, true);
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(effectiveIndexable(gene, overexpression, true)).toBe(true);
  });

  it('agrees with the robots tag it emits', () => {
    // effectiveIndexable rebuilds the branded title itself; if the two drift,
    // the sitemap and the page disagree about whether a URL is indexable.
    for (const type of [overexpression, knockout]) {
      const meta = buildBuildInquiryMetadata(gene, type, true);
      const emitted = (meta.robots as { index: boolean }).index;
      expect(effectiveIndexable(gene, type, true)).toBe(emitted);
    }
  });
});
