import { describe, expect, it } from 'vitest';
import models from '@/data/humanizedValidatedModels.json';
import { strainDisplayName } from '@/lib/strainDisplayName';

describe('strainDisplayName', () => {
  it.each([
    ['Il4ra tm1(hIL4R)Smoc', 'Il4ra tm1(hIL4R)'],
    ['Fgfr3 tm1(hFGFR3-G380R) Smoc', 'Fgfr3 tm1(hFGFR3-G380R)'],
    ['C57BL/6JSmo-C3 tm1(hC3)/Smoc', 'C57BL/6JSmo-C3 tm1(hC3)'],
    ['Masp2 tm1(hMASP2) /Smoc', 'Masp2 tm1(hMASP2)'],
    ['Il4 tm3(hIL4) OtherLab', 'Il4 tm3(hIL4) OtherLab'],
    ['Smoc1 tm1(hSMOC1)', 'Smoc1 tm1(hSMOC1)'],
    ['Lab Smoc notes', 'Lab Smoc notes'],
  ])('formats %s only where the suffix matches', (input, expected) => {
    expect(strainDisplayName(input)).toBe(expected);
  });

  it('shortens every current validated strain without altering any source record', () => {
    expect(models).toHaveLength(340);
    for (const model of models) {
      const original = model.nomenclature;
      const displayed = strainDisplayName(original);
      expect(original).toMatch(/Smoc$/i);
      expect(displayed).not.toMatch(/Smoc$/i);
      expect(displayed).toBe(original.slice(0, -4).replace(/\s*\/?\s*$/, ''));
      expect(model.nomenclature).toBe(original);
    }
  });
});
