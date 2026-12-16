import { engraftedFamilyFor } from '@/lib/catalog/engraftedModels';

/**
 * AEO lead for gene × model-type pages.
 * Question H2 + answer-first inventory sentence + three column fact strip.
 */

export type GeneModAiAnswerLeadProps = {
  geneSymbol: string;
  modLabel: string;
  /** Catalog inventory count for this gene × mod (0 for build_inquiry). */
  catalogCount: number;
  /** True when this page is a build_inquiry (no ready catalog SKU for this combo). */
  isBuildInquiry?: boolean;
  /** Humanized build_inquiry pages carry Kristen Coughlin's 2026-12-16 wording. */
  isHumanized?: boolean;
  humanSymbol?: string;
  commonName?: string;
};

function entityLabel(geneSymbol: string, humanSymbol?: string, commonName?: string): string {
  if (commonName && commonName.toLowerCase() !== geneSymbol.toLowerCase()) {
    return `${geneSymbol} (${commonName})`;
  }
  if (humanSymbol && humanSymbol.toLowerCase() !== geneSymbol.toLowerCase()) {
    return `${geneSymbol} (${humanSymbol})`;
  }
  return geneSymbol;
}

export function buildGeneModDirectAnswer(props: GeneModAiAnswerLeadProps): string {
  const { geneSymbol, modLabel, catalogCount, isBuildInquiry, isHumanized, humanSymbol, commonName } = props;
  const entity = entityLabel(geneSymbol, humanSymbol, commonName);
  const modLower = modLabel.toLowerCase();

  // This paragraph answers the question in the H2 directly, because that is the question a
  // researcher typed into Google. Say what we have. If we have none, say so in the first sentence
  // rather than talking around it: Kristen Coughlin's 2026-12-02 note was that the page read as
  // though the model already existed, and that is what sent a Cleveland Clinic request to a line
  // we do not hold. George Stoff, 2026-12-10: the catalog is what we have to sell, and everything
  // else we can make.
  // QC wording is not interchangeable between the two branches, so do not merge them.
  // United States QC is a claim about a model we generate. It must never be attached to a catalog
  // line. What a catalog line carries is documented germline transmission and health records, so
  // that is what the catalog branch says and all it says.
  const engrafted = engraftedFamilyFor(geneSymbol);
  if (engrafted && !isBuildInquiry && catalogCount > 0) {
    // Engrafted lines carry no germline transmission claim: see engraftedModels.ts.
    return (
      `We have ${catalogCount} ${geneSymbol} mouse model${catalogCount === 1 ? '' : 's'} in the catalog. ` +
      engrafted.summary
    );
  }

  if (!isBuildInquiry && catalogCount > 0) {
    return (
      `We have ${catalogCount} ${entity} ${modLower} mouse model${catalogCount === 1 ? '' : 's'} in the ` +
      `catalog. You can order one as it stands, or we can make a version built to your specification. ` +
      `Catalog lines come with documented germline transmission and documented health records.`
    );
  }

  if (isHumanized) {
    // Kristen Coughlin, 2026-12-16, item 3, her wording.
    return (
      `We currently have no ${entity} ${modLower} mouse lines in the catalog. However, we can make a ` +
      `new line built to your specifications. Quotes come back within one business day. Models we ` +
      `custom-make include a germline transmission guarantee and go through United States QC.`
    );
  }

  return (
    `We have no ${entity} ${modLower} mouse in the catalog. We can make one, built to your ` +
    `specification, and the quote comes back in about 24 hours. A model we make carries a germline ` +
    `transmission guarantee and goes through our United States QC.`
  );
}

export default function GeneModAiAnswerLead(props: GeneModAiAnswerLeadProps) {
  const { geneSymbol, modLabel, catalogCount, isBuildInquiry } = props;
  const answer = buildGeneModDirectAnswer(props);

  const hasReadyStock = !isBuildInquiry && catalogCount > 0;

  const availability = hasReadyStock
    ? `${catalogCount} in the catalog`
    : 'None in the catalog, we make it';

  // Kristen Coughlin, 2026-12-02: "Documented Germline Transmission" beside "Model Generation On
  // Request" read as a model already made. On a page with nothing in stock it is a promise about
  // the line we would build, so it says when the documentation arrives.
  const qcStandard = engraftedFamilyFor(geneSymbol)
    ? 'Immune system humanized by engraftment'
    : hasReadyStock
    ? 'Germline transmission documented'
    : 'Germline transmission documented when we deliver';

  return (
    <section
      aria-labelledby="gene-mod-ai-answer-heading"
      style={{ background: '#fff', padding: '48px 20px 8px', fontFamily: 'Poppins, sans-serif' }}
    >
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <h2
          id="gene-mod-ai-answer-heading"
          style={{
            fontSize: '1.45rem',
            fontWeight: 700,
            color: '#0a253c',
            marginBottom: '14px',
            lineHeight: 1.3,
          }}
        >
          What {geneSymbol} {modLabel} mouse models are available?
        </h2>
        <p style={{ color: '#333', lineHeight: 1.75, fontSize: '.95rem', marginBottom: '24px' }}>
          {answer}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1px',
            background: '#e8e8e8',
            border: '1px solid #e8e8e8',
            borderRadius: '6px',
            overflow: 'hidden',
            marginBottom: '8px',
          }}
        >
          {(
            [
              ['Model Availability', availability],
              ['Allele Class Options', modLabel],
              ['Quality Control Standards', qcStandard],
            ] as const
          ).map(([label, value]) => (
            <div key={label} style={{ background: '#fff', padding: '16px 18px' }}>
              <p
                style={{
                  margin: '0 0 6px',
                  fontSize: '.75rem',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: '#666',
                }}
              >
                {label}
              </p>
              <p style={{ margin: 0, fontSize: '.92rem', fontWeight: 600, color: '#0a253c' }}>
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
