/**
 * Index of humanized strains with characterisation data on file.
 *
 * This is the crawl path to the per-strain pages: every strain is linked here,
 * grouped by availability so buyers see shippable stock first.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import UXUIDCNavigation from '@/components/UXUIDC/Navigation';
import UXUIDCFooter from '@/components/UXUIDC/Footer';
import CatalogCustomDualCta from '@/components/UXUIDC/CatalogCustomDualCta';
import { getAllHumanizedModels, describeEvidence, type HumanizedModel } from '@/lib/humanizedModels';

const BASE = 'https://www.genetargeting.com';

export const metadata: Metadata = {
  title: 'Validated Humanized Mouse Strains | Characterisation Data | ingenious',
  description:
    'Humanized mouse strains with characterisation data on file — expression confirmed by flow cytometry, ELISA, RT-PCR and histology. Live colonies ready to ship. Request pricing from ingenious targeting laboratory.',
  alternates: { canonical: `${BASE}/humanized-mouse-models/validated-strains/` },
  robots: { index: true, follow: true },
};

function StrainRow({ model }: { model: HumanizedModel }) {
  return (
    <Link
      href={`/humanized-mouse-models/${model.slug}/`}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: '16px',
        padding: '12px 14px',
        borderBottom: '1px solid #eef1f4',
        textDecoration: 'none',
      }}
    >
      <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <span
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 600,
            color: '#0a253c',
            fontSize: '.95rem',
          }}
        >
          {model.strainName}
        </span>
        <span style={{ fontSize: '.78rem', color: '#8a95a1' }}>{describeEvidence(model)}</span>
      </span>
      <span style={{ fontSize: '.78rem', color: '#667', whiteSpace: 'nowrap' }}>
        {model.catalogNumber || '—'}
      </span>
    </Link>
  );
}

function Group({ title, blurb, models }: { title: string; blurb: string; models: HumanizedModel[] }) {
  if (!models.length) return null;
  return (
    <div style={{ marginBottom: '44px' }}>
      <h2
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: '1.35rem',
          fontWeight: 700,
          color: '#0a253c',
          marginBottom: '6px',
        }}
      >
        {title}
        <span style={{ color: '#8a95a1', fontWeight: 400, fontSize: '1rem' }}>{` (${models.length})`}</span>
      </h2>
      <p style={{ fontSize: '.9rem', color: '#555', lineHeight: 1.7, marginBottom: '18px', maxWidth: '720px' }}>
        {blurb}
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '0 24px',
          background: '#ffffff',
          border: '1px solid #e3e8ed',
          borderRadius: '8px',
          padding: '6px 10px',
        }}
      >
        {models.map((m) => (
          <StrainRow key={m.slug} model={m} />
        ))}
      </div>
    </div>
  );
}

export default function ValidatedStrainsPage() {
  const all = getAllHumanizedModels();
  const byName = [...all].sort((a, b) => a.strainName.localeCompare(b.strainName, 'en'));

  const live = byName.filter((m) => m.availability.live);
  const embryo = byName.filter((m) => !m.availability.live && /embryo/i.test(m.availability.label));
  const sperm = byName.filter((m) => !m.availability.live && /sperm/i.test(m.availability.label));

  const totalFigures = all.reduce((n, m) => n + m.figureCount, 0);

  return (
    <div style={{ background: '#0a253c', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', background: 'white', minHeight: '100vh' }}>
        <UXUIDCNavigation />

        <main>
          <section
            className="page-hero"
            style={{
              background: 'linear-gradient(135deg, #0a253c 0%, #134978 100%)',
              padding: '64px 20px 48px',
            }}
          >
            <div style={{ maxWidth: '920px', margin: '0 auto' }}>
              <h1
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 'clamp(2rem, 4.5vw, 2.75rem)',
                  fontWeight: 800,
                  color: '#ffffff',
                  marginBottom: '14px',
                  lineHeight: 1.15,
                }}
              >
                Validated Humanized Strains
              </h1>
              <p
                style={{
                  fontSize: '1rem',
                  color: 'rgba(255,255,255,0.92)',
                  lineHeight: 1.8,
                  maxWidth: '740px',
                }}
              >
                {`${all.length} humanized strains with characterisation data on file — ${totalFigures} datasets covering expression of the humanized target by flow cytometry, ELISA, RT-PCR, western blot and histology, with cohort detail where it was recorded. Each strain page lists what was measured, in which tissue, and in how many animals.`}
              </p>
            </div>
          </section>

          <section
            className="px-5"
            style={{ backgroundColor: '#f5f5f4', paddingTop: '2.5rem', paddingBottom: '2.5rem' }}
          >
            <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
              <CatalogCustomDualCta slug="humanized-mouse-models" utmMedium="strain-index" flush />
            </div>
          </section>

          <section style={{ background: '#f7f7f7', padding: '52px 20px 64px' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
              <Group
                title="Live colonies"
                blurb="Breeding stock on the ground. These ship on the shortest timeline — cohorts can usually be scheduled without a recovery step."
                models={live}
              />
              <Group
                title="Cryopreserved embryos"
                blurb="Recovered from frozen embryos. Expect a recovery and expansion window before cohorts are ready; we quote the timeline with the price."
                models={embryo}
              />
              <Group
                title="Cryopreserved sperm"
                blurb="Recovered by IVF against the matching background. Suited to studies that can absorb a recovery window in the schedule."
                models={sperm}
              />
            </div>
          </section>
        </main>

        <UXUIDCFooter />
      </div>
    </div>
  );
}
