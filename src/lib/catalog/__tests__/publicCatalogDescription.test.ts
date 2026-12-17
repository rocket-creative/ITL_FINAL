import { describe, expect, it } from 'vitest';
import { publicCatalogDescription } from '../publicCatalogDescription';

describe('public catalog attribution correction', () => {
  it('hides the affected huHSC paragraph but keeps separate descriptions', () => {
    const bad = 'iTL constructed the listed model. This sentence depends on the claim.';
    expect(publicCatalogDescription('huHSC', bad)).toBe('');
    expect(publicCatalogDescription(' huhsc ', `Approved note.\n\n${bad}`)).toBe('Approved note.');
  });

  it('does not alter clean huHSC rows, huPBMC or unrelated rows', () => {
    expect(publicCatalogDescription('huHSC', 'Approved text.')).toBe('Approved text.');
    for (const symbol of ['huPBMC', 'Trex1']) {
      expect(publicCatalogDescription(symbol, 'ITL constructed this model.')).toBe('ITL constructed this model.');
    }
  });
});
