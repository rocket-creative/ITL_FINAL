import { describe, it, expect } from 'vitest';
import { geneNameFromAbbreviation as g } from '../geneNameFromAbbreviation';

describe('geneNameFromAbbreviation', () => {
  it('keeps a hyphen that belongs to the name', () => {
    expect(g('hPD-1')).toBe('hPD-1');
    expect(g('hPD-L1')).toBe('hPD-L1');
    expect(g('4-1BB-KO')).toBe('4-1BB');
    expect(g('Nkx3-1-IRES-Cre')).toBe('Nkx3-1');
    expect(g('H2-Oa-Flox')).toBe('H2-Oa');
    expect(g('Hbb-bs-Linker-HA-2A-DreERT2')).toBe('Hbb-bs');
    expect(g('Mir211-5p-KO')).toBe('Mir211-5p');
    expect(g('hAPOE4(E1-E4)')).toBe('hAPOE4(E1-E4)');
    expect(g('hCD40/hPD-1')).toBe('hCD40/hPD-1');
  });
  it('still stops where the allele description starts', () => {
    expect(g('Apoe-KO')).toBe('Apoe');
    expect(g('Trex1-D18N')).toBe('Trex1');
    expect(g('Cdk3-561DM')).toBe('Cdk3');
    expect(g('Igh-loxp-CAG-tdtomato-loxp2272')).toBe('Igh');
    expect(g('huHSC-(M-NSG)')).toBe('huHSC');
    expect(g('Gypa-2A-tdTomato')).toBe('Gypa');
    expect(g('R26-attB')).toBe('R26');
  });
});
