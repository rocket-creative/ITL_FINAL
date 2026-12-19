/**
 * Humanized validated strain data for the per-strain model pages.
 *
 * The dataset is a fielded record of each strain's characterisation work:
 * target, method, tissue and cohort are stored as data, and every page writes
 * its own prose from those fields.
 */
import data from '@/data/humanizedValidatedModels.json';

export type Cohort = {
  n?: string;
  age?: string;
  sex?: string;
};

export type ModelFigure = {
  id: string;
  kind: 'Figure' | 'Table';
  number: number | null;
  label: string;
  caption: string;
  target: string | null;
  endpoint: string | null;
  endpoints?: string[];
  method: string | null;
  tissues: string[];
  cellTypes: string[];
  cohort: Cohort | null;
  genotypes: string[] | null;
  /** Populated once an approved figure image is placed in /public. */
  localImage: string | null;
};

export type ModelSection = {
  id: string;
  title: string;
  kind: 'characterisation' | 'case-study';
  figures: ModelFigure[];
};

export type Allele = {
  locus: string;
  tm: number;
  insert: string | null;
};

export type HumanizedModel = {
  slug: string;
  strainName: string;
  catalogNumber: string | null;
  nomenclature: string;
  background: string | null;
  alleles: Allele[];
  availability: { label: string; lead: string; live: boolean };
  geneSymbol: string | null;
  humanOrtholog: string | null;
  ncbiId: string | null;
  mgiId: string | null;
  ensemblId: string | null;
  researchApplications: string[];
  design: {
    targetedLoci: string[];
    humanInserts: string[];
    isCompound: boolean;
    isCross: boolean;
    strategy: string | null;
  };
  sections: ModelSection[];
  figureCount: number;
  characterisationCount: number;
  caseStudyCount: number;
  methods: string[];
  endpoints: string[];
  tissues: string[];
  cellTypes: string[];
  cohortSummary: {
    figuresWithCohort: number;
    ages: string[];
    sexes: string[];
  } | null;
  publications: { title: string; url: string; year: string | null; journal: string }[];
  evidenceScore: number;
  inItlCatalog: boolean;
};

const MODELS = data as unknown as HumanizedModel[];

export function getAllHumanizedModels(): HumanizedModel[] {
  return MODELS;
}

export function getHumanizedModelSlugs(): string[] {
  return MODELS.map((m) => m.slug);
}

export function getHumanizedModel(slug: string): HumanizedModel | undefined {
  return MODELS.find((m) => m.slug === slug);
}

/**
 * Pages are indexable when they carry enough strain-specific evidence to stand
 * on their own: real characterisation figures plus an identified catalog entry.
 * Everything else is built but left out of the index.
 */
export function isIndexable(model: HumanizedModel): boolean {
  return model.characterisationCount >= 2 && Boolean(model.catalogNumber);
}

/** Related strains: same tissue focus or shared methods, strongest evidence first. */
export function getRelatedModels(model: HumanizedModel, limit = 4): HumanizedModel[] {
  const score = (other: HumanizedModel) => {
    if (other.slug === model.slug) return -1;
    const sharedTissues = other.tissues.filter((t) => model.tissues.includes(t)).length;
    const sharedMethods = other.methods.filter((m) => model.methods.includes(m)).length;
    const sameLocus = other.design.targetedLoci.some((l) => model.design.targetedLoci.includes(l));
    return sharedTissues + sharedMethods * 2 + (sameLocus ? 8 : 0) + (other.availability.live ? 1 : 0);
  };
  return MODELS.filter((m) => m.slug !== model.slug)
    .map((m) => ({ m, s: score(m) }))
    .sort((a, b) => b.s - a.s || b.m.evidenceScore - a.m.evidenceScore)
    .slice(0, limit)
    .map((x) => x.m);
}

/** Human-readable summary of what the characterisation package covers. */
export function describeEvidence(model: HumanizedModel): string {
  const figures = model.characterisationCount;
  const methods = model.methods.length;
  const tissues = model.tissues.length;
  const parts: string[] = [];
  parts.push(`${figures} characterisation ${figures === 1 ? 'dataset' : 'datasets'}`);
  if (methods) parts.push(`${methods} independent ${methods === 1 ? 'method' : 'methods'}`);
  if (tissues) parts.push(`${tissues} ${tissues === 1 ? 'tissue' : 'tissues'}`);
  return parts.join(', ');
}
