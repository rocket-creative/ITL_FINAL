import { describe, it, expect } from 'vitest';
import { buildPageCopy } from '../content';
import { lintBuildInquiryCopy } from '../copyLint';
import { buildGeneModDirectAnswer } from '@/components/gene-expansion/GeneModAiAnswerLead';
import { buildHumanizedBuildInquiryFaqs, buildTierGeneModFaqs } from '@/lib/seo/faqBuilders';
import type { GeneRow, ModelTypeRow } from '../db';

// Kristen Coughlin's 2026-12-16 edits to the Trex1 humanized page, applied to every humanized
// build_inquiry page. These pin her wording and, above all, that the copy still passes the lint,
// because a failing lint marks the page noindex at render time.
const gene = {
  symbol: 'Trex1', name: null, synonyms: [], human_ortholog_symbol: 'TREX1',
  existing_allele_count: 3, existing_conditional_count: 1, existing_knockout_count: 1,
  clinvar_pathogenic_count: 0, omim_ids: [],
} as unknown as GeneRow;
const humanized = { slug: 'humanized', display_name: 'Humanized' } as ModelTypeRow;
const knockout = { slug: 'knockout', display_name: 'Knockout' } as ModelTypeRow;
const tally = { total: 3, byType: { 'Conditional Knockout': 1, Knockout: 1, Knockin: 1 } };
const title = 'Trex1 Humanized Mouse | ingenious targeting laboratory';

describe('humanized build_inquiry copy', () => {
  for (const characterized of [true, false]) {
    it(`passes the copy lint (characterized=${characterized})`, () => {
      const c = buildPageCopy(gene, humanized, tally, characterized);
      expect(lintBuildInquiryCopy({ title, h1: c.h1, headings: c.headings, bodyParagraphs: c.bodyParagraphs }).pass).toBe(true);
    });
  }

  it('carries her wording and drops the quote contents sentence', () => {
    const c = buildPageCopy(gene, humanized, tally, true);
    const all = c.bodyParagraphs.join(' ');
    expect(c.heroIntro).toContain('2,800+ custom mouse model projects');
    expect(c.heroIntro).toContain('catalog of over 18,000 ready-made or in-production');
    expect(c.geneFraming).toContain('what we already have in the catalog, or what we could custom-make');
    expect(c.viabilityNote).toMatch(/^Trex1 has been extensively characterized in murine models\./);
    expect(c.alleleGap).toContain('If you have a design in mind that is not in the catalog, we can custom-make the line.');
    expect(c.modificationRationale).toContain('genomic replacement at the endogenous murine locus');
    expect(c.modificationRationale).toContain('reach out to us to discuss strategy options for your gene of interest.');
    expect(c.modificationRationale).not.toContain('document the junctions');
    expect(c.timeline).toBe('');
    expect(all).not.toContain('Every quote includes milestones');
  });

  it('makes the characterization claim only with evidence', () => {
    expect(buildPageCopy(gene, humanized, tally, false).viabilityNote).not.toContain('extensively characterized');
  });

  it('updates the generic catalog statement without changing other modification timelines', () => {
    const c = buildPageCopy(gene, knockout, tally, true);
    expect(c.timeline).toContain('Every quote includes milestones');
    expect(c.heroIntro).toContain('18,000 ready-made or in-production');
  });

  it.each(['hPD-1', 'hPD-L1', 'h4-1BB', 'hCTLA-4', 'H2-K1', 'Nkx3-1', 'HLA'])('uses the revised availability FAQ for the %s catalog hub', (symbol) => {
    const [first] = buildTierGeneModFaqs({ gene: symbol, modLabel: 'mouse model', catalogCopy: true });
    expect(first.question).toBe(`What ${symbol} mouse models are available?`);
    expect(first.answer).toContain(`off-the-shelf ${symbol} lines`);
    expect(first.answer).toContain('Please inquire to discuss your specific project goals.');
    expect(first.answer).not.toContain('we ship from what we have');
  });

  it('does not replace the engrafted FAQ', () => {
    const [approved] = buildTierGeneModFaqs({ gene: 'huHSC', modLabel: 'Humanized' });
    const [catalog] = buildTierGeneModFaqs({ gene: 'huHSC', modLabel: 'Humanized', catalogCopy: true });
    expect(catalog).toEqual(approved);
  });

  it('answer lead and questions', () => {
    const lead = buildGeneModDirectAnswer({ geneSymbol: 'Trex1', modLabel: 'Humanized', catalogCount: 0, isBuildInquiry: true, isHumanized: true });
    expect(lead).toBe('We currently have no Trex1 humanized mouse lines in the catalog. However, we can make a new line built to your specifications. Quotes come back within one business day. Models we custom-make include a germline transmission guarantee and go through United States QC.');
    const faqs = buildHumanizedBuildInquiryFaqs({ gene: 'Trex1', modLabel: 'Humanized' });
    expect(faqs[0].answer).toContain('Please inquire to discuss your specific project goals.');
    expect(faqs.map((f) => f.question)).toEqual([
      'What Trex1 humanized mouse models are available?',
      'Which Cre driver line is best for my conditional experiments?',
      'Do you ship live Trex1 animals?',
      'How do I request a quote for a Trex1 model?',
    ]);
    expect(buildTierGeneModFaqs({ gene: 'Trex1', modLabel: 'Knockout' })[0].question).toBe('What Trex1 Knockout mouse models are available?');
  });
});
