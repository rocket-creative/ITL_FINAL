import { describe, it, expect } from 'vitest';
import { engraftedFamilyFor } from '../engraftedModels';
import { buildTierGeneModFaqs } from '@/lib/seo/faqBuilders';
import { buildGeneModDirectAnswer } from '@/components/gene-expansion/GeneModAiAnswerLead';

// Kristen Coughlin, 2026-12-16: huHSC and huPBMC lines are immune system humanized by engraftment,
// and must never be described as gene replacements or as carrying germline transmission.
describe('engrafted lines', () => {
  it('recognises the two families and nothing else', () => {
    expect(engraftedFamilyFor('huHSC')?.name).toBe('huHSC');
    expect(engraftedFamilyFor('huPBMC')?.name).toBe('huPBMC');
    expect(engraftedFamilyFor('Trex1')).toBeNull();
    expect(engraftedFamilyFor('hPD')).toBeNull();
  });

  for (const gene of ['huHSC', 'huPBMC']) {
    it(`${gene} copy makes no gene or germline claim`, () => {
      const text = [
        ...buildTierGeneModFaqs({ gene, modLabel: 'Humanized' }).flatMap((f) => [f.question, f.answer]),
        buildGeneModDirectAnswer({ geneSymbol: gene, modLabel: 'Humanized', catalogCount: 3 }),
        engraftedFamilyFor(gene)!.description,
      ].join(' ');
      expect(text).toContain('immune system humanized');
      expect(text).not.toMatch(/germline transmission (documented|guarantee)|documented germline/i);
      expect(text).not.toMatch(/human ortholog|cryopreserved sperm|Cre driver/i);
    });
  }
});
