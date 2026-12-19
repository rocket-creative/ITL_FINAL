import { describe, expect, it } from 'vitest';
import {
  getHumanizedStrainsForGene,
  getLinkableGeneTokens,
  isIndexable,
} from '../humanizedModels';

describe('gene to validated strain links', () => {
  it('resolves a mouse symbol stored on the record', () => {
    // hFGFR3-G380R stores geneSymbol "Fgfr3": the variant suffix is stripped.
    expect(getHumanizedStrainsForGene('Fgfr3').map((m) => m.slug)).toContain(
      'hfgfr3-g380r-mouse-model',
    );
  });

  it('resolves a symbol that is only in the strain name', () => {
    // hIL6/hIL6R stores geneSymbol "hIL6/hIL6R" and no ortholog, so the token
    // has to come from splitting the name and dropping the h prefix.
    expect(getHumanizedStrainsForGene('Il6').map((m) => m.slug)).toContain(
      'hil6-hil6r-mouse-model',
    );
  });

  it('resolves a strain whose page name differs from its gene', () => {
    // The strain is hCD98HC; the gene is Slc3a2.
    expect(getHumanizedStrainsForGene('Slc3a2').map((m) => m.slug)).toContain(
      'hcd98hc-mouse-model',
    );
  });

  it('is case insensitive', () => {
    const a = getHumanizedStrainsForGene('TLR8').map((m) => m.slug);
    const b = getHumanizedStrainsForGene('tlr8').map((m) => m.slug);
    expect(a).toEqual(b);
    expect(a).toContain('htlr8-mouse-model');
  });

  it('returns nothing for a gene with no validated strain', () => {
    expect(getHumanizedStrainsForGene('Htt')).toEqual([]);
    expect(getHumanizedStrainsForGene('')).toEqual([]);
  });

  it('never links to a page that is itself noindex', () => {
    for (const token of getLinkableGeneTokens().slice(0, 50)) {
      for (const model of getHumanizedStrainsForGene(token)) {
        expect(isIndexable(model)).toBe(true);
      }
    }
  });

  it('puts live colonies first', () => {
    for (const token of getLinkableGeneTokens()) {
      const live = getHumanizedStrainsForGene(token, 20).map((m) => m.availability.live);
      const firstFalse = live.indexOf(false);
      if (firstFalse !== -1) {
        expect(live.slice(firstFalse).every((v) => v === false)).toBe(true);
      }
    }
  });

  it('matches exactly, so a near miss draws no link', () => {
    // "Il4ra" is not the strain token "IL4R". A missed link costs a click; a
    // wrong one sends a buyer to another strain's data.
    const il4r = getHumanizedStrainsForGene('Il4r').map((m) => m.slug);
    const il4ra = getHumanizedStrainsForGene('Il4ra').map((m) => m.slug);
    expect(il4r).not.toEqual(il4ra);
  });

  it('covers a usable share of the catalog', () => {
    expect(getLinkableGeneTokens().length).toBeGreaterThan(200);
  });
});
