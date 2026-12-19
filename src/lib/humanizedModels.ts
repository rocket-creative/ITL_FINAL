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

/**
 * Gene symbol → validated strain pages.
 *
 * The strain records name their target inconsistently, because the field was
 * parsed from supplier nomenclature: `geneSymbol` is sometimes the mouse symbol
 * ("Fgfr3"), sometimes the human one ("TLR8"), and sometimes the strain name
 * itself ("hIL4/hIL4R"). Each record therefore contributes several candidate
 * symbols, normalised to upper case with the humanisation prefix and any
 * variant suffix stripped.
 *
 * Matching is exact on the normalised token, never fuzzy. "Il4ra" does not
 * match the strain token "IL4R", so that link is simply not drawn. A missing
 * link costs a click; a wrong one sends a buyer to the wrong strain's data.
 */
function geneTokens(model: HumanizedModel): string[] {
  const out = new Set<string>();
  const add = (raw: string | null | undefined) => {
    if (!raw) return;
    for (const part of raw.split(/[/,]/)) {
      let t = part.trim();
      if (!t) continue;
      // Drop a point-mutation or variant suffix: hFGFR3-G380R -> FGFR3.
      t = t.replace(/-[A-Z]?\d+[A-Z]?(?:-[A-Z0-9]+)?$/i, '');
      // Drop a disambiguating numeral the catalogue adds: hCD20(2) -> CD20.
      t = t.replace(/\s*\(\d+\)$/, '');
      // Drop the humanisation prefix: hIL4 -> IL4, mIL6R -> IL6R.
      t = t.replace(/^[hm](?=[A-Z])/, '');
      t = t.replace(/[^A-Za-z0-9]/g, '');
      if (t.length >= 2) out.add(t.toUpperCase());
    }
  };
  add(model.geneSymbol);
  add(model.humanOrtholog);
  add(model.strainName);
  return [...out];
}

const BY_GENE: ReadonlyMap<string, HumanizedModel[]> = (() => {
  const m = new Map<string, HumanizedModel[]>();
  for (const model of MODELS) {
    for (const token of geneTokens(model)) {
      const list = m.get(token);
      if (list) list.push(model);
      else m.set(token, [model]);
    }
  }
  return m;
})();

/**
 * Validated strain pages for a gene symbol, strongest evidence first.
 * Only strains whose own page is indexable are returned, so a catalog page
 * never links to a page we are asking Google to ignore.
 */
export function getHumanizedStrainsForGene(geneSymbol: string, limit = 6): HumanizedModel[] {
  const key = geneSymbol.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!key) return [];
  const found = BY_GENE.get(key) ?? [];
  return found
    .filter(isIndexable)
    .slice()
    .sort(
      (a, b) =>
        Number(b.availability.live) - Number(a.availability.live) ||
        b.evidenceScore - a.evidenceScore ||
        a.strainName.localeCompare(b.strainName),
    )
    .slice(0, limit);
}

/** Every gene symbol token that has at least one indexable strain page. */
export function getLinkableGeneTokens(): string[] {
  return [...BY_GENE.entries()]
    .filter(([, models]) => models.some(isIndexable))
    .map(([token]) => token)
    .sort();
}
