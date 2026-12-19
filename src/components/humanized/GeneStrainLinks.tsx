/**
 * Links from a gene page to the validated humanized strain pages for that gene.
 *
 * Without this the 340 strain pages are reachable only from the humanized hub
 * and the A–Z index, which leaves them an annex of the site rather than part of
 * it. The gene pages are where someone looking for that target already is, so
 * this is the link that matters to both a reader and a crawler.
 *
 * Renders nothing when no strain matches, which is most genes.
 */
import Link from 'next/link';
import { getHumanizedStrainsForGene, describeEvidence } from '@/lib/humanizedModels';

export default function GeneStrainLinks({ geneSymbol }: { geneSymbol: string }) {
  const strains = getHumanizedStrainsForGene(geneSymbol);
  if (strains.length === 0) return null;

  return (
    <section className="px-5" style={{ background: '#ffffff', paddingTop: '3rem', paddingBottom: '3rem' }}>
      <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
        <h2
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: '1.45rem',
            fontWeight: 700,
            color: '#0a253c',
            margin: '0 0 8px',
          }}
        >
          Characterisation data for {geneSymbol} humanized strains
        </h2>
        <p
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: '.95rem',
            color: '#4a5a69',
            margin: '0 0 20px',
            maxWidth: '70ch',
          }}
        >
          {strains.length === 1
            ? 'One validated strain targets this gene. Its page lists the characterisation work behind it, dataset by dataset.'
            : `${strains.length} validated strains target this gene. Each page lists the characterisation work behind it, dataset by dataset.`}
        </p>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '10px' }}>
          {strains.map((model) => (
            <li key={model.slug}>
              <Link
                href={`/humanized-mouse-models/${model.slug}/`}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'baseline',
                  gap: '10px',
                  padding: '14px 18px',
                  border: '1px solid #e3e8ed',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  background: '#fbfcfd',
                }}
              >
                <span
                  style={{
                    fontFamily: 'Poppins, sans-serif',
                    fontWeight: 700,
                    fontSize: '1rem',
                    color: '#00707a',
                  }}
                >
                  {model.strainName}
                </span>
                <span
                  style={{
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: '.85rem',
                    color: '#4a5a69',
                  }}
                >
                  {describeEvidence(model)}
                </span>
                {model.availability.live ? (
                  <span
                    style={{
                      fontFamily: 'Poppins, sans-serif',
                      fontSize: '.72rem',
                      fontWeight: 700,
                      letterSpacing: '.06em',
                      textTransform: 'uppercase',
                      color: '#00707a',
                      background: '#e9f5f5',
                      borderRadius: '3px',
                      padding: '3px 8px',
                    }}
                  >
                    Live colony
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
