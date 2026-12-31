/**
 * Per-strain humanized mouse model pages.
 *
 * Each page is built from that strain's own fielded characterisation record —
 * target, method, tissue and cohort — and writes its prose from those fields,
 * so no two pages share boilerplate beyond the page furniture.
 */
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import UXUIDCNavigation from '@/components/UXUIDC/Navigation';
import UXUIDCFooter from '@/components/UXUIDC/Footer';
import CatalogCustomDualCta from '@/components/UXUIDC/CatalogCustomDualCta';
import TargetingSchematic from '@/components/humanized/TargetingSchematic';
import { buildFeaturedProductOffer } from '@/lib/seo/productSchema';
import { strainDisplayName } from '@/lib/strainDisplayName';
import {
  describeEvidence,
  getHumanizedModel,
  getHumanizedModelSlugs,
  getRelatedModels,
  isIndexable,
  type HumanizedModel,
  type ModelFigure,
} from '@/lib/humanizedModels';

export const dynamicParams = false;

const BASE = 'https://www.genetargeting.com';

/* --------------------------------------------------------------- styling */

const TABLE_CELL: CSSProperties = {
  padding: '12px 16px',
  fontSize: '.875rem',
  color: '#555',
  borderBottom: '1px solid #e0e0e0',
  lineHeight: 1.5,
  verticalAlign: 'top',
};

const TABLE_HEADER: CSSProperties = {
  ...TABLE_CELL,
  background: '#0a253c',
  color: '#ffffff',
  fontFamily: 'Poppins, sans-serif',
  fontWeight: 600,
  fontSize: '.8rem',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const H2: CSSProperties = {
  fontFamily: 'Poppins, sans-serif',
  fontSize: '1.65rem',
  fontWeight: 700,
  color: '#0a253c',
  marginBottom: '20px',
};

const BODY: CSSProperties = {
  fontSize: '.95rem',
  color: '#444',
  lineHeight: 1.8,
};

function ChevronRight({ size = 16, color = '#ffffff' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/* ------------------------------------------------------------ page prose */

/** One-line positioning statement, assembled from the strain's design facts. */
function subtitle(model: HumanizedModel): string {
  const inserts = model.design.humanInserts;
  if (inserts.length > 1) return `Dual humanized ${inserts.join(' / ')} mouse`;
  if (inserts.length === 1) return `Humanized ${inserts[0]} mouse`;
  if (model.design.targetedLoci.length) return `Humanized ${model.design.targetedLoci[0]} mouse`;
  return 'Humanized mouse model';
}

/** Opening paragraph, written from the fields rather than a fixed template. */
function intro(model: HumanizedModel): string {
  const loci = model.design.targetedLoci;
  const inserts = model.design.humanInserts;
  const where = loci.length > 1 ? `the ${loci.join(' and ')} loci` : `the ${loci[0] || 'endogenous'} locus`;

  const sentences: string[] = [];

  if (inserts.length) {
    sentences.push(
      `${model.strainName} carries human ${inserts.join(' and ')} sequence knocked in at ${where}, so the humanized ${inserts.length > 1 ? 'targets are' : 'target is'} expressed under native regulatory control rather than from a transgene.`
    );
  } else {
    sentences.push(
      `${model.strainName} is a humanized knockin strain targeted at ${where}, expressed under native regulatory control rather than from a transgene.`
    );
  }

  if (model.design.isCompound) {
    sentences.push(
      `Because both arms of the pathway are humanized in the same animal, a human-specific agent can engage ligand and receptor together — which a single-gene strain cannot support.`
    );
  }

  const apps = model.researchApplications;
  if (apps.length) {
    sentences.push(`Reported applications include ${apps.slice(0, 3).join(', ').toLowerCase()}.`);
  }

  return sentences.join(' ');
}

/** What the characterisation package actually covers, in prose. */
function evidenceParagraph(model: HumanizedModel): string {
  const methods = model.methods;
  const tissues = model.tissues;
  const parts: string[] = [];

  if (methods.length) {
    const list = methods.slice(0, 4).join(', ').replace(/, ([^,]*)$/, ' and $1');
    parts.push(
      `Expression of the humanized target was confirmed by ${list}${methods.length > 4 ? `, among ${methods.length} methods in total` : ''}.`
    );
  }

  if (tissues.length) {
    const list = tissues.slice(0, 5).join(', ').replace(/, ([^,]*)$/, ' and $1');
    parts.push(`Tissues sampled include ${list}.`);
  }

  if (model.cohortSummary) {
    const { ages, sexes, figuresWithCohort } = model.cohortSummary;
    const bits: string[] = [];
    if (ages.length) bits.push(`${ages.slice(0, 2).join(' and ')} animals`);
    if (sexes.length) bits.push(sexes.join(' and '));
    if (bits.length) {
      parts.push(
        `Cohort details are reported for ${figuresWithCohort} ${figuresWithCohort === 1 ? 'dataset' : 'datasets'} (${bits.join(', ')}).`
      );
    }
  }

  if (model.endpoints.length) {
    const list = model.endpoints.slice(0, 4).join(', ').replace(/, ([^,]*)$/, ' and $1');
    parts.push(`Study readouts cover ${list}.`);
  }

  return parts.join(' ');
}

/* ----------------------------------------------------------- components */

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: '8px', fontSize: '.8rem', lineHeight: 1.6 }}>
      <span style={{ color: '#8a95a1', minWidth: '66px', fontFamily: 'Poppins, sans-serif' }}>{label}</span>
      <span style={{ color: '#444' }}>{value}</span>
    </div>
  );
}

function FigureCard({ figure }: { figure: ModelFigure }) {
  const where = [...figure.cellTypes, ...figure.tissues];
  const cohort: string[] = [];
  if (figure.cohort?.n) cohort.push(`n=${figure.cohort.n}`);
  if (figure.cohort?.sex) cohort.push(figure.cohort.sex);
  if (figure.cohort?.age) cohort.push(figure.cohort.age);

  return (
    <div
      style={{
        border: '1px solid #e3e8ed',
        borderRadius: '8px',
        background: '#ffffff',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: '.72rem',
          fontWeight: 700,
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
          color: '#00a0a0',
        }}
      >
        {figure.label}
      </div>

      {figure.localImage ? (
        <div
          style={{
            border: '1px solid #eef2f5',
            borderRadius: '6px',
            background: '#fbfcfd',
            padding: '10px',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={figure.localImage}
            alt={figure.caption}
            loading="lazy"
            style={{ display: 'block', width: '100%', height: 'auto' }}
          />
        </div>
      ) : null}

      <div
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: '.98rem',
          fontWeight: 600,
          color: '#0a253c',
          lineHeight: 1.45,
        }}
      >
        {figure.caption}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '2px' }}>
        {figure.method ? <FactRow label="Method" value={figure.method} /> : null}
        {where.length ? <FactRow label="Sample" value={where.join(', ')} /> : null}
        {cohort.length ? <FactRow label="Cohort" value={cohort.join(', ')} /> : null}
        {figure.genotypes?.length ? <FactRow label="Genotypes" value={figure.genotypes.join(', ')} /> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------- next.js config */

export function generateStaticParams() {
  return getHumanizedModelSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = getHumanizedModel(slug);
  if (!model) return {};

  const title = `${model.strainName} Mouse Model${model.catalogNumber ? ` | ${model.catalogNumber}` : ''} | ingenious`;
  const description = `${model.strainName} humanized mouse model — ${describeEvidence(model)}. ${model.availability.lead}. Request pricing from ingenious targeting laboratory.`;

  const indexable = isIndexable(model);

  return {
    title,
    description: description.slice(0, 300),
    alternates: { canonical: `${BASE}/humanized-mouse-models/${model.slug}/` },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description: description.slice(0, 300),
      url: `${BASE}/humanized-mouse-models/${model.slug}/`,
      type: 'website',
    },
  };
}

/* ------------------------------------------------------------------ page */

export default async function HumanizedModelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const model = getHumanizedModel(slug);
  if (!model) notFound();

  const related = getRelatedModels(model);
  const charSection = model.sections.find((s) => s.kind === 'characterisation');
  const caseStudies = model.sections.filter((s) => s.kind === 'case-study');

  const strainRows: { parameter: string; detail: string }[] = [
    { parameter: 'Strain name', detail: model.strainName },
    ...(model.catalogNumber ? [{ parameter: 'Catalog number', detail: model.catalogNumber }] : []),
    { parameter: 'Nomenclature', detail: strainDisplayName(model.nomenclature) },
    ...(model.background ? [{ parameter: 'Background', detail: model.background }] : []),
    ...(model.design.targetedLoci.length
      ? [{ parameter: 'Targeted loci', detail: model.design.targetedLoci.join(', ') }]
      : []),
    ...(model.design.humanInserts.length
      ? [{ parameter: 'Human sequence', detail: model.design.humanInserts.join(', ') }]
      : []),
    { parameter: 'Availability', detail: model.availability.lead },
    ...(model.humanOrtholog ? [{ parameter: 'Human ortholog', detail: model.humanOrtholog }] : []),
    ...(model.ncbiId ? [{ parameter: 'NCBI Gene ID', detail: model.ncbiId }] : []),
    ...(model.mgiId ? [{ parameter: 'MGI ID', detail: model.mgiId }] : []),
    ...(model.ensemblId ? [{ parameter: 'Ensembl ID', detail: model.ensemblId }] : []),
    {
      parameter: 'Characterisation data',
      detail: describeEvidence(model),
    },
  ];

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${model.strainName} ${subtitle(model)}`,
    description: intro(model),
    ...(model.catalogNumber ? { sku: model.catalogNumber } : {}),
    brand: {
      '@type': 'Organization',
      name: 'ingenious targeting laboratory',
      url: 'https://genetargeting.com',
      foundingDate: '1998',
    },
    category: 'Humanized Mouse Models',
    offers: buildFeaturedProductOffer(`${BASE}/order-catalog-models/`, 'Humanized'),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Humanized Mouse Models',
        item: `${BASE}/humanized-mouse-models/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: model.strainName,
        item: `${BASE}/humanized-mouse-models/${model.slug}/`,
      },
    ],
  };

  return (
    <div style={{ background: '#0a253c', minHeight: '100vh' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div style={{ maxWidth: '1200px', margin: '0 auto', background: 'white', minHeight: '100vh' }}>
        <UXUIDCNavigation />

        <main>
          {/* Hero */}
          <section
            className="page-hero"
            style={{
              background: 'linear-gradient(135deg, #0a253c 0%, #134978 100%)',
              padding: '72px 20px 56px',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', inset: 0, opacity: 0.06 }}>
              <div
                style={{
                  position: 'absolute',
                  width: '700px',
                  height: '700px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, #00d4d4 0%, transparent 70%)',
                  top: '-300px',
                  right: '-200px',
                }}
              />
            </div>

            <div style={{ maxWidth: '920px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                }}
              >
                <Link
                  href="/humanized-mouse-models/"
                  style={{ color: 'rgba(255,255,255,0.5)', fontSize: '.8rem', textDecoration: 'none' }}
                >
                  Humanized Mouse Models
                </Link>
                <ChevronRight size={12} color="rgba(255,255,255,0.3)" />
                <span style={{ color: '#00d4d4', fontSize: '.8rem' }}>{model.strainName}</span>
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: model.availability.live ? 'rgba(0,212,212,0.15)' : 'rgba(255,255,255,0.1)',
                  border: `1px solid ${model.availability.live ? 'rgba(0,212,212,0.3)' : 'rgba(255,255,255,0.2)'}`,
                  borderRadius: '20px',
                  padding: '6px 14px',
                  marginBottom: '16px',
                }}
              >
                <span
                  style={{
                    color: '#ffffff',
                    fontSize: '.78rem',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  {model.availability.label}
                </span>
              </div>

              <h1
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 'clamp(2.25rem, 5vw, 3rem)',
                  fontWeight: 800,
                  color: '#ffffff',
                  marginBottom: '4px',
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em',
                }}
              >
                {model.strainName} Mouse Model
              </h1>
              <p
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.15rem',
                  color: '#00d4d4',
                  marginBottom: '28px',
                }}
              >
                {subtitle(model)}
                {model.catalogNumber ? ` · ${model.catalogNumber}` : ''}
              </p>

              <p
                style={{
                  fontSize: '1rem',
                  color: 'rgba(255,255,255,0.92)',
                  lineHeight: 1.8,
                  marginBottom: '8px',
                  maxWidth: '720px',
                }}
              >
                {intro(model)}
              </p>
            </div>
          </section>

          {/* Dual-path CTA */}
          <section
            className="px-5"
            style={{ backgroundColor: '#f5f5f4', paddingTop: '2.5rem', paddingBottom: '2.5rem' }}
          >
            <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
              <CatalogCustomDualCta slug="humanized-mouse-models" utmMedium="page-hero" flush />
            </div>
          </section>

          {/* Strain snapshot */}
          <section style={{ background: '#ffffff', padding: '56px 20px' }}>
            <div style={{ maxWidth: '920px', margin: '0 auto' }}>
              <h2 style={H2}>Strain Snapshot</h2>
              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    background: '#ffffff',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ ...TABLE_HEADER, width: '32%' }}>Parameter</th>
                      <th style={TABLE_HEADER}>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {strainRows.map((row, i) => (
                      <tr key={row.parameter} style={{ background: i % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                        <td style={{ ...TABLE_CELL, fontWeight: 600, color: '#0a253c' }}>{row.parameter}</td>
                        <td style={TABLE_CELL}>{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Design */}
          {model.alleles.length ? (
            <section style={{ background: '#f7f7f7', padding: '56px 20px' }}>
              <div style={{ maxWidth: '920px', margin: '0 auto' }}>
                <h2 style={H2}>How {model.strainName} Is Built</h2>
                <p style={{ ...BODY, marginBottom: '28px', maxWidth: '760px' }}>
                  {model.design.isCross
                    ? `${model.strainName} combines ${model.design.targetedLoci.length} humanized alleles in one animal. Each was targeted at its own endogenous locus, so expression of each humanized gene remains under its native promoter.`
                    : `The human coding sequence replaces the mouse coding region in place, leaving the surrounding regulatory landscape intact. Expression therefore follows the endogenous pattern rather than a transgene's.`}
                </p>
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e3e8ed',
                    borderRadius: '8px',
                    padding: '24px',
                  }}
                >
                  <TargetingSchematic
                    alleles={model.alleles}
                    strainName={model.strainName}
                    background={model.background}
                  />
                </div>
              </div>
            </section>
          ) : null}

          {/* Validation */}
          <section style={{ background: '#ffffff', padding: '56px 20px' }}>
            <div style={{ maxWidth: '920px', margin: '0 auto' }}>
              <h2 style={H2}>Characterisation Data</h2>
              <p style={{ ...BODY, marginBottom: '28px', maxWidth: '760px' }}>{evidenceParagraph(model)}</p>

              {charSection?.figures.length ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {charSection.figures.map((figure) => (
                    <FigureCard key={figure.id} figure={figure} />
                  ))}
                </div>
              ) : null}

              <p
                style={{
                  fontSize: '.82rem',
                  color: '#8a95a1',
                  lineHeight: 1.7,
                  marginTop: '22px',
                  maxWidth: '760px',
                }}
              >
                Figure images for this strain are available on request. Contact us for the full
                characterisation pack, including raw panels and cohort detail.
              </p>
            </div>
          </section>

          {/* Case studies */}
          {caseStudies.length ? (
            <section style={{ background: '#f7f7f7', padding: '56px 20px' }}>
              <div style={{ maxWidth: '920px', margin: '0 auto' }}>
                <h2 style={H2}>Pharmacology Case {caseStudies.length === 1 ? 'Study' : 'Studies'}</h2>
                <p style={{ ...BODY, marginBottom: '28px', maxWidth: '760px' }}>
                  {`${model.strainName} has been run in ${caseStudies.length} published in vivo ${caseStudies.length === 1 ? 'study' : 'studies'}, giving a reference dataset for how the strain behaves under treatment before you commit a cohort.`}
                </p>

                {caseStudies.map((section) => (
                  <div key={section.id} style={{ marginBottom: '34px' }}>
                    <h3
                      style={{
                        fontFamily: 'Poppins, sans-serif',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: '#0a253c',
                        marginBottom: '14px',
                        lineHeight: 1.5,
                      }}
                    >
                      {section.title}
                    </h3>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '16px',
                      }}
                    >
                      {section.figures.map((figure) => (
                        <FigureCard key={figure.id} figure={figure} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Publications */}
          {model.publications.length ? (
            <section style={{ background: '#ffffff', padding: '56px 20px' }}>
              <div style={{ maxWidth: '920px', margin: '0 auto' }}>
                <h2 style={H2}>Published Work Using This Strain</h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {model.publications.slice(0, 12).map((pub) => (
                    <li
                      key={pub.url}
                      style={{ borderBottom: '1px solid #eef1f4', padding: '12px 0', ...BODY }}
                    >
                      <a
                        href={pub.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#134978', textDecoration: 'none', fontWeight: 600 }}
                      >
                        {pub.title}
                      </a>
                      {pub.journal || pub.year ? (
                        <span style={{ color: '#8a95a1', fontSize: '.85rem' }}>
                          {` — ${[pub.journal, pub.year].filter(Boolean).join(', ')}`}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}

          {/* Related strains */}
          {related.length ? (
            <section style={{ background: '#f7f7f7', padding: '56px 20px' }}>
              <div style={{ maxWidth: '920px', margin: '0 auto' }}>
                <h2 style={H2}>Related Humanized Strains</h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '14px',
                  }}
                >
                  {related.map((other) => (
                    <Link
                      key={other.slug}
                      href={`/humanized-mouse-models/${other.slug}/`}
                      style={{
                        display: 'block',
                        background: '#ffffff',
                        border: '1px solid #e3e8ed',
                        borderRadius: '8px',
                        padding: '16px 18px',
                        textDecoration: 'none',
                      }}
                    >
                      <div
                        style={{
                          fontFamily: 'Poppins, sans-serif',
                          fontWeight: 700,
                          color: '#0a253c',
                          fontSize: '.98rem',
                          marginBottom: '4px',
                        }}
                      >
                        {other.strainName}
                      </div>
                      <div style={{ fontSize: '.8rem', color: '#667', lineHeight: 1.5 }}>
                        {describeEvidence(other)}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {/* Closing CTA */}
          <section
            className="px-5"
            style={{ backgroundColor: '#f5f5f4', paddingTop: '3rem', paddingBottom: '3rem' }}
          >
            <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
              <CatalogCustomDualCta slug="humanized-mouse-models" utmMedium="page-footer" flush />
            </div>
          </section>
        </main>

        <UXUIDCFooter />
      </div>
    </div>
  );
}
