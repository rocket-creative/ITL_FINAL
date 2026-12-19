/**
 * Teaser on the humanized hub page pointing to the validated strain index.
 *
 * Surfaces the strongest live strains directly and links the full index, so the
 * per-strain pages have a crawl path from the hub rather than sitting orphaned.
 */
import Link from 'next/link';
import {
  FEATURED_HUMANIZED_STRAINS,
  HUMANIZED_FIGURE_TOTAL,
  HUMANIZED_STRAIN_TOTAL,
} from '@/data/humanizedStrainIndex';

export default function ValidatedStrainTeaser() {
  const featured = FEATURED_HUMANIZED_STRAINS;

  return (
    <section style={{ backgroundColor: 'white', padding: '60px 20px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <h2
          style={{
            color: '#0a253c',
            fontFamily: 'Poppins, sans-serif',
            fontSize: '1.65rem',
            fontWeight: 700,
            marginBottom: '12px',
          }}
        >
          Validated Humanized Strains
        </h2>
        <p style={{ color: '#555', fontSize: '.95rem', lineHeight: 1.8, maxWidth: '740px', marginBottom: '26px' }}>
          {`${HUMANIZED_STRAIN_TOTAL} humanized strains have characterisation data on file — ${HUMANIZED_FIGURE_TOTAL} datasets in total, confirming expression of the humanized target across tissues by flow cytometry, ELISA, RT-PCR, western blot and histology. Each strain page sets out what was measured, in which tissue, and in how many animals.`}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '10px',
            marginBottom: '26px',
          }}
        >
          {featured.map((m) => (
            <Link
              key={m.slug}
              href={`/humanized-mouse-models/${m.slug}/`}
              style={{
                display: 'block',
                border: '1px solid #e3e8ed',
                borderRadius: '6px',
                padding: '12px 14px',
                textDecoration: 'none',
                background: '#fcfdfd',
              }}
            >
              <span
                style={{
                  display: 'block',
                  fontFamily: 'Poppins, sans-serif',
                  fontWeight: 600,
                  color: '#0a253c',
                  fontSize: '.9rem',
                  marginBottom: '2px',
                }}
              >
                {m.strainName}
              </span>
              <span style={{ fontSize: '.75rem', color: '#8a95a1' }}>
                {`${m.figureCount} datasets · live`}
              </span>
            </Link>
          ))}
        </div>

        <Link
          href="/humanized-mouse-models/validated-strains/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#0a253c',
            color: '#ffffff',
            padding: '12px 22px',
            borderRadius: '4px',
            fontSize: '.9rem',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          {`Browse all ${HUMANIZED_STRAIN_TOTAL} validated strains`}
        </Link>
      </div>
    </section>
  );
}
