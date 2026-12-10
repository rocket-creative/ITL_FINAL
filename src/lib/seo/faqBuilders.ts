/**
 * FAQ blocks for Tier pages + FAQPage JSON-LD.
 */

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildTierGeneModFaqs(params: {
  gene: string;
  modLabel: string;
  tissueOrDriver?: string;
}): FaqItem[] {
  const { gene, modLabel, tissueOrDriver } = params;
  const ctx = tissueOrDriver ? `${tissueOrDriver.replace(/-/g, ' ')} focused ` : '';
  return [
    {
      question: `What ${gene} ${modLabel} mouse models are available?`,
      answer: `If we hold ${gene} ${modLabel} lines, they are listed on this page with a catalog number and their current status, and we ship from what we have. If the line you need is not listed, we make it. Most requests are conditional knockout, knockout, humanized, knockin or transgenic. A catalog line comes with documented germline transmission and health records. A model we make for you goes through our United States QC as well.`,
    },
    {
      question: `Is ${gene} knockout embryonic lethal in mice?`,
      answer: `It depends on the strain background and on the allele. Some ${gene} knockouts are viable. Others only work as a conditional allele, or on a mixed background. We read the published work and our own records for this gene and tell you whether to go floxed or null before you commit to anything.`,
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
