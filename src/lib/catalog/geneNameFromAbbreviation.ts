/**
 * The gene name a catalog model is filed under, taken from its model abbreviation.
 *
 * The catalog import used to take everything before the first hyphen. That is right for
 * `Apoe-KO` and `Trex1-D18N`, where the hyphen separates the gene from the allele, and wrong
 * wherever the hyphen belongs to the name: `hPD-1` and `hPD-L1` were both stored as `hPD`,
 * `h4-1BB` as `h4`, `hCTLA-4` as `hCTLA`, `Nkx3-1` as `Nkx3`, `H2-Oa` as `H2`, `hIL6(M-NSG)`
 * as `hIL6(M`.
 *
 * Kristen Coughlin, 2026-12-16: "Make it a rule to include what is after the hyphen", so that
 * hPD-1 is stored as hPD-1 and h4-1BB as h4-1BB. The rule below keeps a hyphenated part when it is
 * part of the name, and still stops at the hyphen that starts the allele description:
 *
 *   - a part that is a number, or a number with letters (hPD-1, Nkx3-1, h4-1BB, Mir211-5p),
 *     except peptide and tag notation such as 2A or 3xFlag;
 *   - a ligand style part, L and a number (hPD-L1);
 *   - a Roman numeral (OT-I, OT-II);
 *   - any part after a family whose members are hyphenated by convention (H2-Oa, Hbb-bs,
 *     Hba-a2, HLA-DR4, hHLA-A2.1), unless that part is an allele word;
 *   - a bracket opened before a hyphen is read to its close (hIL6(M-NSG), hAPOE4(E1-E4)), and then
 *     dropped with every other bracketed note (see dropNotes).
 *
 * A promoter or targeting locus (pAlb-hPCSK9, R26-attB, H11-...) is left as it was: the part after
 * the hyphen there is the payload, not the rest of a name, and moving those is a separate decision.
 */

/** Families whose gene symbols contain a hyphen by convention. */
const HYPHENATED_FAMILIES = new Set(['H2', 'Hbb', 'Hba', 'HLA', 'hHLA', 'Igh']);

/** Parts that describe the allele, never the name. Compared case-insensitively. */
const ALLELE_WORDS = new Set(
  [
    'KO', 'cKO', 'Flox', 'KI', 'Tg', 'TG', 'Cre', 'CreERT2', 'CreER', 'Dre', 'DreERT2', 'Flp', 'FlpO',
    'IRES', 'LSL', 'Luc', 'Luc2', 'EGFP', 'GFP', 'tdTomato', 'mCherry', 'HA', 'Flag', 'Myc', 'V5',
    'Linker', 'pA', 'polyA', 'attB', 'Cas9', 'rtTA', 'tTA', 'Venus', 'YFP', 'CFP', 'RFP', 'DTR',
    'LacZ', 'Neo', 'loxp', 'loxP', 'lox2272', 'FRT', 'WT', 'Het', 'Hom', 'null', 'del', 'dup', 'ins', 'fs', 'C', 'N',
  ].map((w) => w.toLowerCase()),
);

/** Peptide, tag and copy notation that starts with a digit but is not a name. */
const DIGIT_NOTATION = /^(\d+[x×*]|[PTEF]?2A$|2A[-(]|\d+xHA|\d+xFlag)/i;

function openBrackets(text: string): number {
  let depth = 0;
  for (const ch of text) {
    if (ch === '(' || ch === '（') depth += 1;
    else if (ch === ')' || ch === '）') depth -= 1;
  }
  return depth;
}

function continuesName(name: string, part: string): boolean {
  // Judge only the part up to a bracket or the next member of a cross: in "1/hPD" the name part is
  // "1", and the cross member after the slash is judged on the next hyphen.
  const word = part.replace(/[()（）/].*$/, '');
  if (!word) return false;
  if (ALLELE_WORDS.has(word.toLowerCase())) return false;
  if (DIGIT_NOTATION.test(part)) return false;
  // The family test reads the last symbol of a cross, so hCD40/hPD-1 is judged on "hPD".
  const last = (name.split('/').pop() ?? name).replace(/\(.*$/, '');
  if (HYPHENATED_FAMILIES.has(last)) return /^[A-Za-z]{1,3}\d*[a-z]?\d*(\.\d+)?(\*[\d:]+)?$/.test(word);
  // One or two digits, optionally a short suffix: Nkx3-1, Krtap2-20, Mir211-5p, h4-1BB, h4-1BBL. Three or
  // more digits with letters is a mutation (Cdk3-561DM), not a name.
  if (/^\d{1,2}[A-Za-z]{0,3}$/.test(word)) return true;
  if (/^L\d+$/.test(word)) return true;
  if (/^(I|II|III|IV)$/.test(word)) return true;
  return false;
}

export function geneNameFromAbbreviation(abbreviation: string | null | undefined): string {
  if (!abbreviation) return '';
  const parts = abbreviation.split('-');
  let name = parts[0];
  let i = 1;
  // A bracket opened in the name is read to its close, hyphens and all.
  while (i < parts.length && openBrackets(name) > 0) {
    name += `-${parts[i]}`;
    i += 1;
  }
  // A bracket opened further on (HLA-A24.2/B2M(M-NSG)) is also read to its close before notes drop.
  while (i < parts.length && (openBrackets(name) > 0 || continuesName(name, parts[i]))) {
    name += `-${parts[i]}`;
    i += 1;
  }
  return dropNotes(name);
}

/**
 * Copy, strain and exon notes in brackets are not part of the gene name: hPD-1(3), hCTLA-4(BALB/c),
 * hIL6(M-NSG), h4-1BB(BALB/c,2) and hAPOE4(E1-E4) are filed as hPD-1, hCTLA-4, hIL6, h4-1BB and
 * hAPOE4. The full designation stays in model_abbreviation. Decided 2026-12-16.
 */
export function dropNotes(name: string): string {
  let out = name;
  let prev = '';
  while (out !== prev) {
    prev = out;
    // Only a bracket that ends a name or a cross member is a note; Gt(ROSA)26Sor keeps its own.
    out = out.replace(/\s*[(（][^()（）]*[)）](?=\s*$|\s*\/|[(（])/g, '');
  }
  return out.replace(/\s*\/\s*/g, '/').trim();
}
