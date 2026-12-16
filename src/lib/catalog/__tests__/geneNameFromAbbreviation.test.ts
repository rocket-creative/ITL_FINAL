import { describe, it, expect } from 'vitest';
import { geneNameFromAbbreviation as g } from '../geneNameFromAbbreviation';

describe('geneNameFromAbbreviation', () => {
  it('keeps a hyphen that belongs to the name', () => {
    expect(g('hPD-1')).toBe('hPD-1');
    expect(g('hPD-L1')).toBe('hPD-L1');
    expect(g('4-1BB-KO')).toBe('4-1BB');
    expect(g('h4-1BBL')).toBe('h4-1BBL');
    expect(g('h4-1BB(2)/h4-1BBL')).toBe('h4-1BB/h4-1BBL');
    expect(g('Nkx3-1-IRES-Cre')).toBe('Nkx3-1');
    expect(g('H2-Oa-Flox')).toBe('H2-Oa');
    expect(g('Hbb-bs-Linker-HA-2A-DreERT2')).toBe('Hbb-bs');
    expect(g('Mir211-5p-KO')).toBe('Mir211-5p');
    expect(g('hCD40/hPD-1')).toBe('hCD40/hPD-1');
  });
  it('drops copy, strain and exon notes but keeps brackets inside a name', () => {
    expect(g('hPD-1(3)')).toBe('hPD-1');
    expect(g('hCTLA-4(BALB/c)')).toBe('hCTLA-4');
    expect(g('hIL6(M-NSG)')).toBe('hIL6');
    expect(g('h4-1BB(2)/hPD-1')).toBe('h4-1BB/hPD-1');
    expect(g('hAPOE4(E1-E4)')).toBe('hAPOE4');
    expect(g('Gt(ROSA)26Sor-LSL-Cas9')).toBe('Gt(ROSA)26Sor');
    expect(g('HLA-A24.2/B2M(M-NSG)')).toBe('HLA-A24.2/B2M');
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

import { canonicalGeneFor, catalogGeneNamesFor } from '../geneAliases';
import { RETIRED_GENE_NAMES } from '../correctedGeneNames';

describe('retired gene names after the 2026-12-16 correction', () => {
  it('301 to the corrected page, following its alias', () => {
    expect(canonicalGeneFor('hPD')).toBe('hPD-1');
    expect(canonicalGeneFor('h4')).toBe('h4-1BB');
    expect(canonicalGeneFor('hCTLA')).toBe('hCTLA-4');
    expect(canonicalGeneFor('Nkx3')).toBe('Nkx3-1');
    expect(canonicalGeneFor('hAPOE4(E1')).toBe('Apoe');
  });
  it('never point at another retired name or at themselves', () => {
    for (const [oldName, target] of Object.entries(RETIRED_GENE_NAMES)) {
      expect(target).not.toBe(oldName);
      expect(RETIRED_GENE_NAMES[target]).toBeUndefined();
      expect(target).not.toContain('/');
    }
  });
  it('keep crosses on the page of their first gene, and HLA lines on HLA', () => {
    expect(catalogGeneNamesFor('hPD-1')).toContain('hPD-1/hTL1A');
    expect(catalogGeneNamesFor('HLA')).toContain('HLA-DQ8');
    expect(canonicalGeneFor('HLA')).toBeUndefined();
  });
});
