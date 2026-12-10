/**
 * Biology driven copy for build_inquiry pages, spec §6.
 */

import type { GeneRow, ModelTypeRow } from './db';
import { REPORTER_FLUOROPHORES } from './synonymRedirects';

export interface PageCopy {
  h1: string;
  heroIntro: string;
  geneFraming: string;
  viabilityNote: string;
  alleleGap: string;
  modificationRationale: string;
  typeSpecificNote: string;
  timeline: string;
  headings: string[];
  bodyParagraphs: string[];
  reporterSections?: Array<{ title: string; body: string }>;
}

function viabilityNote(gene: GeneRow): string {
  switch (gene.impc_viability) {
    case 'lethal':
      return `Published IMPC data show constitutive null alleles of ${gene.symbol} are embryonic lethal. A floxed conditional allele lets you delete later in a chosen tissue without losing the line to global loss.`;
    case 'subviable':
      return `Homozygous ${gene.symbol} null animals show reduced viability in IMPC summaries. Conditional or inducible designs help you remove function after development finishes.`;
    case 'viable':
      return `Published viability data support viable ${gene.symbol} null or hypomorphic alleles. Constitutive and conditional routes are both on the table depending on your readout.`;
    default:
      return `${gene.symbol} is a well studied locus in mouse genetics. Allele design follows your phenotype goals and what the published landscape already shows for this gene.`;
  }
}

function alleleGap(gene: GeneRow): string {
  const total = gene.existing_allele_count;
  const cond = gene.existing_conditional_count;
  const ko = gene.existing_knockout_count;

  if (total === 0) {
    return `There is no ${gene.symbol} model in our catalog yet. Ingenious targeting laboratory designs the first targeted line to your specification, with homologous recombination targeting and pre germline characterization.`;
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
  if (cond > 0) named.push(`${cond} conditional knockout`);
  if (ko > 0) named.push(`${ko} knockout`);
  const other = Math.max(0, total - cond - ko);
  if (other > 0) named.push(`${other} other`);
  const breakdown = named.length ? `: ${named.join(', ')}.` : '.';
  return `We have ${total} ${gene.symbol} catalog model${total === 1 ? '' : 's'}${breakdown} Ask us for the list. If the allele you need is not one of them, ingenious targeting laboratory builds it to your specification with documented germline transmission.`;
}

function modificationRationale(modelType: ModelTypeRow): string {
  const slug = modelType.slug;
  if (slug === 'conditional-knockout' || slug === 'inducible-knockout') {
    return `Conditional alleles place loxP sites around critical exons and keep reading frame intact until Cre excision. FRT flanked derivatives (tm1a to tm1c to tm1d) let you convert before breeding to your Cre driver. We confirm critical exon choice and regulatory element preservation before germline transmission.`;
  }
  if (slug === 'knockout') {
    return `Knockout alleles remove or disrupt coding sequence using gene targeting. Critical exon selection and frame considerations are confirmed before microinjection so founders carry a defined null or hypomorphic allele.`;
  }
  if (slug === 'knockin' || slug === 'cdna-knockin' || slug === 'tag-knockin') {
    return `Knockin alleles insert sequence at the endogenous locus under native regulation. Homologous recombination targeting confirms junction integrity before germline transmission, which keeps physiological control cleaner than random integration.`;
  }
  if (slug === 'point-mutation') {
    return `Point mutation knockin recreates patient relevant nucleotide changes at the endogenous locus. Homology arms and silent restriction sites are engineered so the variant is expressed from the native promoter, with sequence confirmation before germline transmission.`;
  }
  if (slug === 'humanized') {
    // Kristen Coughlin, 2026-12-02: humanization can take more than one route, so the claim is now
    // conditional and the cDNA alternative is named. "Documents junctions and expression before
    // germline transmission" was factually wrong, in her words, because expression is not
    // documented before germline transmission. That claim is removed here and everywhere else.
    return `Humanization can replace the mouse coding sequence with the human sequence at the endogenous locus, which keeps expression under native control. A cDNA knockin is the other route. Gene targeting will document junctions before germline transmission. Contact us for the targeting design on this gene.`;
  }
  if (slug === 'reporter') {
    return `Reporter alleles fuse a detectable marker to endogenous regulation so expression mirrors the native locus. Gene targeting will document junctions before germline transmission.`;
  }
  if (slug === 'overexpression') {
    return `Targeted overexpression places your transgene at a safe harbor or Rosa26 locus with defined copy number and expression control. That avoids random integration position effects caught during pre germline screening.`;
  }
  if (slug === 'cre-driver') {
    return `Cre driver lines express Cre recombinase from ${modelType.display_name.toLowerCase()} regulatory elements. Promoter choice follows published expression data so recombination lines up with your tissue or cell type of interest.`;
  }
  return `Allele design follows published structure for this locus, with homologous recombination targeting and pre germline characterization.`;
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

export function buildPageCopy(gene: GeneRow, modelType: ModelTypeRow): PageCopy {
  const h1 = `${gene.symbol} ${modelType.display_name} Mouse`;
  const heroIntro =
    'Since 1998, ingenious targeting laboratory has delivered 2,800+ projects with 100% germline transmission guarantee and 800+ peer reviewed publications.';
  const geneFraming = `${gene.symbol}${gene.name ? ` (${gene.name})` : ''} is a common request for ${modelType.display_name.toLowerCase()} mouse models. Ingenious targeting laboratory designs and delivers the line to your study specification with documented milestones.`;
  const viab = viabilityNote(gene);
  const gap = alleleGap(gene);
  const rationale = modificationRationale(modelType);
  const typeNote = typeSpecificNote(gene, modelType);
  // The lead above this already says quotes return in about 24 hours, so repeating it here read as
  // filler. The quote contents are the new information, so that is all this sentence carries.
  const timeline =
    'Every quote includes milestones, pricing, and the choice of cryo or live dispatch.';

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
          body: `${f.label} fused to ${gene.symbol} regulatory elements reports native expression. Ingenious targeting laboratory engineers the knockin and documents junctions before germline transmission.`,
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
