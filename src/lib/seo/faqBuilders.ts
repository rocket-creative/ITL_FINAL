/**
 * FAQ blocks for Tier pages + FAQPage JSON-LD.
 */

import { engraftedFamilyFor, type EngraftedModelFamily } from '@/lib/catalog/engraftedModels';

/**
 * huHSC and huPBMC are engrafted lines, not genes (see engraftedModels.ts). The gene questions
 * would promise germline transmission, cryopreserved sperm and Cre plans, none of which apply.
 */
function engraftedFaqs(f: EngraftedModelFamily): FaqItem[] {
  return [
    {
      question: `What ${f.name} mouse models are available?`,
      answer: `The ${f.name} lines we hold are listed on this page with a catalog number and their current status. ${f.summary} They are not genetically humanized: the human cells are introduced into each animal and are not inherited.`,
    },
    {
      question: `Do you ship live ${f.name} animals?`,
      answer: `Engrafted lines are supplied as live animals. Send us your study dates and cohort size and we will confirm availability and lead time.`,
    },
    {
      question: `How do I request a quote for ${f.name} mice?`,
      answer: `Use the inquire button on any ${f.name} listing, or the quote form, with the host line you want, your cohort size and your study dates.`,
    },
  ];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildTierGeneModFaqs(params: {
  gene: string;
  modLabel: string;
  tissueOrDriver?: string;
  catalogCopy?: boolean;
}): FaqItem[] {
  const { gene, modLabel, tissueOrDriver, catalogCopy } = params;
  const engrafted = engraftedFamilyFor(gene);
  if (engrafted) return engraftedFaqs(engrafted);
  if (catalogCopy) {
    return buildCatalogFaqs({ gene, modLabel, tissueOrDriver });
  }
  const ctx = tissueOrDriver ? `${tissueOrDriver.replace(/-/g, ' ')} focused ` : '';
  return [
    {
      question: `What ${gene} ${modLabel} mouse models are available?`,
      answer: `If we hold ${gene} ${modLabel} lines, they are listed on this page with a catalog number and their current status, and we ship from what we have. If the line you need is not listed, we make it. Most requests are conditional knockout, knockout, humanized, knockin or transgenic. A catalog line comes with documented germline transmission and health records. A model we make for you goes through our United States QC as well.`,
    },
    {
      question: `Which Cre driver is best for ${ctx}experiments?`,
      answer: `It comes down to when the driver switches on, how completely it recombines, and how much it leaks where you do not want it. We take your organ and cell type and come back with a short list of Cre lines that have been used for it, then work through the reporter crosses and controls with you. ${tissueOrDriver ? `You are asking about ${tissueOrDriver.replace(/-/g, ' ')}, so that is where we start.` : 'We lean towards drivers other labs have already published in your tissue.'}`,
    },
    {
      question: `Do you ship live ${gene} animals?`,
      answer: `Where the catalog line is live, yes, with health certificates and QC paperwork. Where it is held as cryopreserved sperm, we tell you that on the listing and what it takes to get animals from it. If the line does not exist yet, we quote the build, and you choose cryo or live animals depending on when you need the cohort and where you are.`,
    },
    {
      question: `How do I request a quote for ${gene}?`,
      answer: `Use the inquire button on any ${gene} listing, or the quote form. Tell us what the allele has to do, your Cre plan if you have one, the strain background and how many animals you need. A scientist reads it, not a sales desk, and you get pricing, milestones and the quickest route to animals you can actually experiment on.`,
    },
  ];
}

/** Use the editor's structure on catalog pages without making humanized-only
 * statements or assuming a Cre plan for every product. */
function buildCatalogFaqs({ gene, modLabel, tissueOrDriver }: {
  gene: string; modLabel: string; tissueOrDriver?: string;
}): FaqItem[] {
  const approved = buildHumanizedBuildInquiryFaqs({ gene, modLabel });
  const label = /^mouse model$/i.test(modLabel) ? gene : `${gene} ${modLabel.toLowerCase()}`;
  const availability = {
    ...approved[0],
    answer: tissueOrDriver
      ? approved[0].answer.replace('currently in our repository', 'matching the criteria for this page')
      : approved[0].answer,
  };
  const quoted = {
    question: `How do I request a quote for a ${label} model?`,
    answer: 'Click the Inquire button on any listing or submit your project details through our quote form. Include the catalog number if you have one, your scientific goals, and your estimated cohort size so we can discuss availability, pricing, and next steps.',
  };
  const conditional = /conditional|cre/i.test(modLabel);
  return [availability, ...(conditional ? [approved[1]] : []), approved[2], quoted];
}

/**
 * Kristen Coughlin, 2026-12-16, item 9: the questions and answers for the humanized gene pages
 * that have no catalog line for the combination (the Trex1 humanized page and every page built
 * the same way). Her wording, with the gene and modification filled in.
 */
export function buildHumanizedBuildInquiryFaqs(params: { gene: string; modLabel: string }): FaqItem[] {
  const { gene, modLabel } = params;
  const mod = /^mouse model$/i.test(modLabel) ? '' : modLabel.toLowerCase();
  const label = mod ? `${gene} ${mod}` : gene;
  return [
    {
      question: `What ${label} mouse models are available?`,
      answer: `Any off-the-shelf ${label} lines currently in our repository are listed on this page. If your experiments require a specific allele design that is not available in our catalog, we offer custom model generation. Please inquire to discuss your specific project goals.`,
    },
    {
      question: 'Which Cre driver line is best for my conditional experiments?',
      answer: `Selecting an optimal Cre driver depends on three primary parameters: the developmental or inducible timing of activation, recombination efficiency in your target cells, and potential off-target ("leaky") expression in non-target tissues. Share your target organ and specific cell population with us, and we will curate a shortlist of established, peer-reviewed Cre lines validated in that tissue, along with recommendations for appropriate reporter crosses and breeding controls.`,
    },
    {
      question: `Do you ship live ${gene} animals?`,
      answer: `Yes. For catalog lines maintained as active breeding colonies, we ship live mice accompanied by comprehensive health certificates and genotyping QC documentation. If a line is archived as cryopreserved sperm, the listing will note its status.`,
    },
    {
      question: `How do I request a quote for a ${gene} model?`,
      answer: `Click the Inquire button on any ${gene} listing or submit your project details through our quote form. To help us scope the project accurately, please include your intended allele function, planned Cre driver (if applicable), desired genetic background (e.g., C57BL/6J), and estimated cohort size. You will receive a tailored proposal outlining project milestones, pricing, and the fastest path to study-ready cohorts.`,
    },
  ];
}

export function buildCreLineFaqs(params: { tissueLabel: string }): FaqItem[] {
  const t = params.tissueLabel;
  return [
    {
      question: `What does ${t} specific Cre mean?`,
      answer: `${t} specific Cre drivers recombine floxed alleles primarily in that lineage. Practical work still demands reporter crosses to verify efficiency in your facility because genetic background and copy number nudge leak profiles.`,
    },
    {
      question: `Should I use inducible CreERT2 for ${t} studies?`,
      answer: `Inducible systems help when developmental deletion confounds adult phenotypes or when you need tight timing around injury or tumor onset. Tamoxifen protocols carry their own controls, which we document in project planning.`,
    },
    {
      question: `Where do I find floxed models to pair with these drivers?`,
      answer: `Our catalog lists floxed conditional lines by gene. If your favorite target is not listed, we quote generated flox builds and crossing plans so you reach cohort size on a clear schedule.`,
    },
  ];
}

export function buildCreDriverFaqs(params: { driver: string; tissueLabel: string }): FaqItem[] {
  return [
    {
      question: `What animals express ${params.driver}?`,
      answer: `${params.driver} is used for ${params.tissueLabel} biased recombination in community standard protocols. We recommend reporter validation on your background before large experiments.`,
    },
    {
      question: `Is ${params.driver} inducible?`,
      answer: `Some lines in the CreERT2 family need tamoxifen for nuclear access. Tell us your timing goals and we help pick tamoxifen versus constitutive strategies.`,
    },
    {
      question: `Which floxed genes pair with ${params.driver}?`,
      answer: `Top pairs depend on your disease model. We link common conditional alleles in our catalog and can suggest three to five references genes that match ${params.tissueLabel} biology.`,
    },
  ];
}
