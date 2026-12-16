/**
 * Biology driven copy for build_inquiry pages, spec §6.
 */

import type { GeneRow, ModelTypeRow } from './db';
import { REPORTER_FLUOROPHORES } from './synonymRedirects';

export interface PageCopy {
  h1: string;
  heroIntro: string;
  geneFraming: string;
  /** No longer a viability claim: see designNote. Kept in the shape so callers do not change. */
  viabilityNote: string;
  alleleGap: string;
  modificationRationale: string;
  typeSpecificNote: string;
  timeline: string;
  headings: string[];
  bodyParagraphs: string[];
  reporterSections?: Array<{ title: string; body: string }>;
}

/**
 * George Stoff, 2026-12-10: no claims about viability, ever.
 *
 * This used to turn gene.impc_viability into a sentence on the page, so a database value became a
 * scientific claim about a specific gene on thousands of pages at once, with nobody checking any of
 * them. Whether a given knockout survives depends on the allele, the strain background and the
 * study, it is the kind of claim a researcher will hold us to, and no automated copy should make it.
 *
 * The slot is kept and filled with a design sentence that makes no claim about the animals, so the
 * paragraph flow of the page does not change. gene.impc_viability still feeds the internal gates in
 * gates.ts, which decide whether a page is worth building. It no longer reaches the page.
 */
function designNote(gene: GeneRow, modelType: ModelTypeRow, characterized: boolean): string {
  if (modelType.slug === 'humanized') {
    // Kristen Coughlin, 2026-12-16, Trex1 humanized page item 4, her wording. She also asked that
    // nothing be carried to another gene unless it is accurate for that gene, and "extensively
    // characterized in murine models" is not true of every gene this template renders. So that
    // sentence appears only where the page has evidence of mouse work on the gene (see
    // `characterized` in buildPageCopy); everywhere else the note is the design sentence alone.
    const design =
      'We tailor the allele design to align with both your specific experimental readouts and the existing literature, reviewing the strategy with you in detail prior to initiating model generation.';
    return characterized ? `${gene.symbol} has been extensively characterized in murine models. ${design}` : design;
  }
  return `${gene.symbol} has been studied in mice for years. We design the allele around your readout and around what the published work already shows, and we go through that with you before anything is built.`;
}

/** Catalog model types, in the order a reader expects them, with no hyphens for the copy lint. */
const TYPE_WORDS: Array<[string, string]> = [
  ['Conditional Knockout', 'conditional knockout'],
  ['Knockout', 'knockout'],
  ['Knockin', 'knockin'],
  ['Humanized', 'humanized'],
  ['Transgenic', 'transgenic'],
  ['Xenograft-Applicable', 'xenograft applicable'],
  ['Immunodeficient', 'immunodeficient'],
  ['Other', 'other'],
];

/** A live tally of the gene's catalog models, counted on the page from the catalog itself. */
export type CatalogTally = { total: number; byType: Record<string, number> };

function phrase(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/**
 * 2026-12-10: this sentence used to be built from gene.existing_allele_count, which the ingest
 * sets and which was wrong for eight genes, five of them because the ingest added a hardcoded
 * guess. It is now built from the catalog rows the page has already fetched, so it cannot drift
 * from what the catalog holds and it names every model class instead of leaving a remainder as
 * "1 other". Kristen Coughlin's question on 2026-12-02 was what the unnamed third Trex1 allele
 * was, and a reader assuming it was humanized is exactly the risk. Now nothing is unnamed.
 *
 * The gene row counts stay as the fallback for callers that have no catalog data, such as the
 * metadata and schema builders.
 */
function alleleGap(gene: GeneRow, tally?: CatalogTally, humanized = false): string {
  const total = tally ? tally.total : gene.existing_allele_count;
  const cond = tally ? (tally.byType['Conditional Knockout'] ?? 0) : gene.existing_conditional_count;
  const ko = tally ? (tally.byType['Knockout'] ?? 0) : gene.existing_knockout_count;

  if (total === 0) {
    return `We have no ${gene.symbol} model in the catalog. We can make one. It would be the first ${gene.symbol} line we have built, designed to your specification by homologous recombination targeting and characterized before germline transmission.`;
  }

  // What this count is, because the copy got it wrong twice. `existing_allele_count` is set by
  // scripts/gene-expansion/ingest/ingest-existing-alleles.js, which counts rows in catalog_models
  // for the gene. It is our own catalog, not the published literature.
  //
  // Kristen Coughlin, 2026-12-02: the old sentence read "3 existing alleles are indexed for Trex1,
  // including 1 conditional, including 1 knockout", which left the third allele unnamed and
  // invited a reader to assume it was humanized.
  //
  // 2026-12-10, George Stoff: "3 published alleles are indexed for" is AI speak, and it should say
  // we have 3 catalog models. He is right on both counts, and the sourcing claim was false as
  // well: calling our own catalog the published literature overstated where the number came from.
  const named: string[] = [];
  if (tally) {
    for (const [key, word] of TYPE_WORDS) {
      const n = tally.byType[key] ?? 0;
      if (n > 0) named.push(`${n} ${word}`);
    }
    const counted = named.length ? Object.values(tally.byType).reduce((a, b) => a + b, 0) : 0;
    const unclassified = Math.max(0, total - counted);
    if (unclassified > 0) named.push(`${unclassified} of another kind`);
  } else {
    if (cond > 0) named.push(`${cond} conditional knockout`);
    if (ko > 0) named.push(`${ko} knockout`);
    const other = Math.max(0, total - cond - ko);
    if (other > 0) named.push(`${other} of another kind`);
  }
  const breakdown = named.length ? `: ${phrase(named)}.` : '.';
  if (humanized) {
    // Kristen Coughlin, 2026-12-16, item 5. "custom make" is unhyphenated only because the copy
    // lint marks a page noindex for a hyphen in body prose.
    return `We have ${total} ${gene.symbol} catalog model${total === 1 ? '' : 's'}${breakdown} The ${gene.symbol} catalog page lists each one with its catalog number and status, whether that is live animals, cryopreserved sperm or still in development. If you have a design in mind that is not in the catalog, we can custom make the line.`;
  }
  return `We have ${total} ${gene.symbol} catalog model${total === 1 ? '' : 's'}${breakdown} The ${gene.symbol} catalog page lists each one with its catalog number and where it stands today, whether that is live animals, cryopreserved sperm or still in development. Anything else, we make.`;
}

function modificationRationale(modelType: ModelTypeRow): string {
  const slug = modelType.slug;
  if (slug === 'conditional-knockout' || slug === 'inducible-knockout') {
    return `A conditional allele puts loxP sites either side of the exons that matter and leaves the gene working until you cross in Cre. FRT flanked versions (tm1a to tm1c to tm1d) let you convert the allele before you breed to your driver. We agree the exon choice with you and check that the regulatory elements are intact before germline transmission.`;
  }
  if (slug === 'knockout') {
    return `A knockout removes or breaks the coding sequence by gene targeting. We settle which exons to take and what that does to the reading frame before microinjection, so the founders carry the allele you asked for rather than something we have to explain afterwards.`;
  }
  if (slug === 'knockin' || slug === 'cdna-knockin' || slug === 'tag-knockin') {
    return `A knockin puts your sequence at the gene's own location, so it is read under the gene's own controls. We target by homologous recombination and check the junctions before germline transmission. That is the difference from dropping the sequence in at random, where you inherit whatever the landing site does to it.`;
  }
  if (slug === 'point-mutation') {
    return `A point mutation knockin reproduces the exact base change seen in patients, at the gene's own location. We build the homology arms and add silent restriction sites so the variant reads from the gene's own promoter, and we sequence it before germline transmission.`;
  }
  if (slug === 'humanized') {
    // Kristen Coughlin, 2026-12-02: humanization can take more than one route, so the claim is now
    // conditional and the cDNA alternative is named. "Documents junctions and expression before
    // germline transmission" was factually wrong, in her words, because expression is not
    // documented before germline transmission. That claim is removed here and everywhere else.
    //
    // Kristen Coughlin, 2026-12-16, item 6, her wording with three changes: her draft read "In
    // either approach." with the rest of that sentence missing, so it keeps the junction sentence it
    // replaced; "knock-in" loses its hyphen and "best" becomes "right", because the copy lint
    // noindexes a page for a prose hyphen or for "best".
    return `Humanization can be achieved through genomic replacement at the endogenous murine locus, placing the human sequence under the control of native mouse regulatory elements. Alternatively, we can utilize a targeted cDNA knockin strategy. In either approach, we document the junctions before germline transmission. Because the optimal design is highly dependent on the specific locus, reach out to discuss the right targeting strategy for your gene of interest.`;
  }
  if (slug === 'reporter') {
    return `A reporter allele attaches a marker you can see to the gene's own controls, so the signal follows the real gene rather than an approximation of it. We document the junctions before germline transmission.`;
  }
  if (slug === 'overexpression') {
    return `Targeted overexpression puts your transgene at a known safe place in the genome, usually Rosa26, at a copy number you choose. Dropping it in at random instead means the landing site can silence it or run it too hot, and you find out late.`;
  }
  if (slug === 'cre-driver') {
    return `A Cre driver line expresses Cre from ${modelType.display_name.toLowerCase()} regulatory elements. We pick the promoter off published expression data, so the recombination happens where your experiment needs it to.`;
  }
  return `We design the allele around what is published about this gene, target it by homologous recombination, and characterize it before germline transmission.`;
}

/**
 * Whether `human_ortholog_symbol` actually names a human ortholog.
 *
 * In the catalog it is the mouse symbol uppercased for 8,072 of the 8,073 rows
 * that have it, so it asserts an ortholog that may not exist: the gene rows
 * "R26" and "Pd" carry "R26" and "PD", and both rendered as "Human ortholog
 * R26 guides humanization design" on a site selling to geneticists. Naming a
 * human gene is a scientific claim, so make it only where the value is
 * genuinely different from the mouse symbol rather than derived from it.
 */
export function hasRealHumanOrtholog(gene: GeneRow): boolean {
  const human = gene.human_ortholog_symbol?.trim();
  if (!human) return false;
  return human.toUpperCase() !== gene.symbol.trim().toUpperCase();
}

function typeSpecificNote(gene: GeneRow, modelType: ModelTypeRow): string {
  const slug = modelType.slug;
  if (slug === 'humanized' && hasRealHumanOrtholog(gene)) {
    // Kristen Coughlin, 2026-12-02 and 2026-12-04: naming the ortholog is fine where the value is
    // verified, but the old sentence asserted which part of the locus was replaced.
    //
    // 2026-12-10: the replacement claim belongs in modificationRationale, which also runs on a
    // humanized page. Saying it here too put the same claim twice on one page, hedged in one
    // place and asserted in the other, which is the redundancy she asked to have removed.
    return `Human ortholog ${gene.human_ortholog_symbol} guides the design.`;
  }
  if (slug === 'humanized') {
    return '';
  }
  if (slug === 'point-mutation' && (gene.clinvar_pathogenic_count > 0 || gene.omim_ids.length > 0)) {
    const omim = gene.omim_ids.length ? ` OMIM entries ${gene.omim_ids.slice(0, 3).join(', ')} inform variant choice.` : '';
    return `ClinVar lists ${gene.clinvar_pathogenic_count} pathogenic or likely pathogenic variant${gene.clinvar_pathogenic_count === 1 ? '' : 's'} for the human ortholog.${omim}`;
  }
  if (slug === 'cre-driver' && gene.expression_profile) {
    const profile = gene.expression_profile as { top_tissues?: string[] };
    const tissues = profile.top_tissues?.slice(0, 4).join(', ') ?? 'restricted tissues';
    return `Expression data support ${gene.symbol} activity in ${tissues}, which fits a promoter driven Cre driver for tissue restricted recombination.`;
  }
  if (slug === 'inducible-knockout') {
    return `Inducible systems (CreERT2, tamoxifen, or Tet regulated) pair with a floxed ${gene.symbol} allele so loss of function can be timed after development.`;
  }
  return '';
}

/**
 * `characterized`: the page holds evidence of mouse work on this gene, either publications that
 * used our models for it or at least two catalog lines. Callers without that data leave it false,
 * which only drops one sentence from the humanized design note.
 */
export function buildPageCopy(
  gene: GeneRow,
  modelType: ModelTypeRow,
  tally?: CatalogTally,
  characterized = false,
): PageCopy {
  const h1 = `${gene.symbol} ${modelType.display_name} Mouse`;
  const humanized = modelType.slug === 'humanized';
  // Kristen Coughlin, 2026-12-16, items 1, 2 and 7 apply to the humanized pages only, at her
  // request. "ready made", "in production" and "custom make" lose their hyphens for the copy lint.
  const heroIntro = humanized
    ? 'Since 1998, ingenious targeting laboratory has delivered 2,800+ custom mouse model projects with 100% germline transmission guarantee and 800+ peer reviewed publications. In addition, we have a catalog of over 18,000 ready made or in production lines for you to peruse.'
    : 'Since 1998, ingenious targeting laboratory has delivered 2,800+ projects with 100% germline transmission guarantee and 800+ peer reviewed publications.';
  // 2026-12-10, George Stoff: the catalog is the thing worth selling, because we know exactly what
  // is in it. So the page opens by saying what we have and what we would make, in that order.
  const geneFraming = humanized
    ? `This page is about ${gene.symbol}${gene.name ? ` (${gene.name})` : ''} ${modelType.display_name.toLowerCase()} mice. It tells you what we already have in the catalog, or what we could custom make for you if the line you need is not available.`
    : `This page is about ${gene.symbol}${gene.name ? ` (${gene.name})` : ''} ${modelType.display_name.toLowerCase()} mice. It tells you what we already hold in the catalog, and what we would make for you if the line you need is not there.`;
  const viab = designNote(gene, modelType, characterized);
  const gap = alleleGap(gene, tally, humanized);
  const rationale = modificationRationale(modelType);
  const typeNote = typeSpecificNote(gene, modelType);
  // The lead above this already says quotes return in about 24 hours, so repeating it here read as
  // filler. The quote contents are the new information, so that is all this sentence carries.
  // Kristen Coughlin, 2026-12-16, item 7: removed from the humanized pages.
  const timeline = humanized
    ? ''
    : 'Every quote includes milestones, pricing, and the choice of cryo or live dispatch.';

  const headings = [
    'Scientific design',
    'Why this approach',
    'Pricing and quote',
    'FAQ',
    'Related modifications',
  ];

  const bodyParagraphs = [heroIntro, geneFraming, viab, gap, rationale, typeNote, timeline].filter(Boolean);

  const reporterSections =
    modelType.slug === 'reporter'
      ? REPORTER_FLUOROPHORES.map((f) => ({
          title: `${gene.symbol} ${f.name} reporter`,
          body: `${f.label} attached to ${gene.symbol}'s own regulatory elements, so the signal follows the real gene. We build the knockin and document the junctions before germline transmission.`,
        }))
      : undefined;

  if (reporterSections) {
    for (const s of reporterSections) {
      headings.push(s.title);
      bodyParagraphs.push(s.body);
    }
  }

  return {
    h1,
    heroIntro,
    geneFraming,
    viabilityNote: viab,
    alleleGap: gap,
    modificationRationale: rationale,
    typeSpecificNote: typeNote,
    timeline,
    headings,
    bodyParagraphs,
    reporterSections,
  };
}
