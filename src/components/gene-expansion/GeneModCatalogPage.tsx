/**
 * Extracted catalog tier-1 page, unchanged output from original [modSlug]/page.tsx.
 */

import GeneStrainLinks from '@/components/humanized/GeneStrainLinks';
import { Fragment } from 'react';
import Link from 'next/link';
import type { ServerCatalogModel } from '@/lib/catalog/serverCatalog';
import { availabilityColor, availabilityLabel, availabilityShortLabel } from '@/lib/catalog/availability';
import { modelTypeAbbrev } from '@/lib/catalog/modelType';
import CatalogReadyToShipBanner from '@/components/catalog/CatalogReadyToShipBanner';
import { BreedThisLineWithItl, UXUIDCNavigation, UXUIDCFooter, CatalogCustomDualCta } from '@/components/UXUIDC';
import { IconChevronRight } from '@/components/UXUIDC/Icons';
import GeneModAiAnswerLead from '@/components/gene-expansion/GeneModAiAnswerLead';
import { getCuratedIntro } from '@/lib/seo/curatedIntros';
import { getGeneModNote } from '@/lib/seo/geneModNotes';
import { buildTemplateIntro } from '@/lib/seo/contentTemplates';
import { rationaleForModTissue } from '@/lib/seo/rationaleSnippets';
import { buildTierGeneModFaqs } from '@/lib/seo/faqBuilders';
import { getGeneMatchedPublications } from '@/lib/catalog/geneMatchedPublications';
import { buildCatalogProductSchema } from '@/lib/seo/productSchema';
import { citationNodes } from '@/lib/seo/citationSchema';
import { organizationRef } from '@/lib/seo/organization';
import { catalogModelsForSlug, slugDisplayLabel } from '@/lib/gene-expansion/catalogTypeMap';
import { getPriorityGeneByMouseSymbol } from '@/data/priorityGenes';
import { engraftedFamilyFor } from '@/lib/catalog/engraftedModels';

const BASE_URL = 'https://www.genetargeting.com';

function stripSmoc(s: string | undefined | null): string {
  if (!s) return '';
  return s.replace(/\bsmoc\b/gi, 'ingenious targeting laboratory').replace(/shanghai model organisms?(?:\s+center)?/gi, 'ingenious targeting laboratory').trim();
}

function cleanModel(m: ServerCatalogModel): ServerCatalogModel {
  return {
    ...m,
    modelAbbrev: stripSmoc(m.modelAbbrev),
    modelType: stripSmoc(m.modelType),
    category: stripSmoc(m.category),
    availability: stripSmoc(m.availability),
    catalogNumber: stripSmoc(m.catalogNumber),
    description: stripSmoc(m.description),
  };
}

export interface GeneModCatalogPageProps {
  geneName: string;
  modSlug: string;
  /** Broad catalog model_type this slug matches against (e.g. "Knockin"). */
  modCanon: string;
  /**
   * Reader facing label for this slug (e.g. "Reporter"). Several slugs share
   * one `modCanon`, so this is what headings, copy and schema must use.
   */
  modDisplay?: string;
  rawModels: ServerCatalogModel[];
  relatedGenes: string[];
  /** Catalog-backed Tier 4 routes for this gene × mod; each resolves to a live page. */
  tier4Links: { href: string; label: string }[];
}

export default function GeneModCatalogPage({
  geneName,
  modSlug,
  modCanon,
  modDisplay,
  rawModels,
  relatedGenes,
  tier4Links,
}: GeneModCatalogPageProps) {
  const modLabel = modDisplay ?? slugDisplayLabel(modSlug, modCanon);
  const models = catalogModelsForSlug(rawModels.map(cleanModel), modSlug, modCanon);

  const curated = getCuratedIntro(geneName);
  // huHSC and huPBMC are engrafted lines, not genes: the gene templates would describe them as a
  // human ortholog at "the huPBMC locus". See engraftedModels.ts.
  const engrafted = engraftedFamilyFor(geneName);
  const template = engrafted ? engrafted.description : buildTemplateIntro({ gene: geneName, modCanonical: modCanon });
  const rationale = engrafted ? '' : rationaleForModTissue(modCanon, undefined);
  const modNote = getGeneModNote(geneName, modSlug);
  const faqs = buildTierGeneModFaqs({ gene: geneName, modLabel, catalogCopy: true });
  const priority = getPriorityGeneByMouseSymbol(geneName);
  const commonName = priority?.aliases?.find(
    (a) => a.trim() && a.toLowerCase() !== geneName.toLowerCase() && a.toLowerCase() !== (priority.humanSymbol || '').toLowerCase(),
  );
  const catalogQuoteNote = `The ${geneName} ${modLabel} lines listed above are catalog models. Send us the catalog number and our team confirms current availability, pricing, and whether the line ships cryopreserved or live.`;
  const generationQuoteNote = `If your study needs a ${geneName} allele configuration that is not listed above, our scientific team designs and generates it. Model generation quotes return in about twenty four hours with project milestones and pricing.`;

  const productSchemas = models.map((m) =>
    buildCatalogProductSchema(m, {
      name: m.modelAbbrev || `${geneName} ${m.modelType || ''} Mouse Model`.trim(),
      description: m.description || `${m.modelType || 'Genetically engineered'} mouse model for ${geneName}.`,
      additionalProperty: [{ '@type': 'PropertyValue', name: 'Modification type', value: modLabel }],
    }),
  );

  const pubs = getGeneMatchedPublications(
    [geneName, priority?.humanSymbol, ...(priority?.aliases ?? [])].filter(Boolean) as string[],
  );

  const pageUrl = `${BASE_URL}/all-catalog-mouse-models/gene/${encodeURIComponent(geneName)}/${modSlug}/`;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <UXUIDCNavigation />
      <main id="main-content">
        <section className="page-hero" style={{ background: 'linear-gradient(135deg, #0a253c 0%, #134978 100%)', padding: '80px 20px 60px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <nav aria-label="Breadcrumb" style={{ marginBottom: '16px' }}>
              <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: '4px 8px', fontSize: '.85rem' }}>
                <li><Link href="/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>Home</Link></li>
                <li style={{ color: 'rgba(255,255,255,0.4)' }}>›</li>
                <li><Link href="/all-catalog-mouse-models/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>Catalog</Link></li>
                <li style={{ color: 'rgba(255,255,255,0.4)' }}>›</li>
                <li><Link href={`/all-catalog-mouse-models/gene/${encodeURIComponent(geneName)}/`} style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>{geneName}</Link></li>
                <li style={{ color: 'rgba(255,255,255,0.4)' }}>›</li>
                <li style={{ color: 'rgba(255,255,255,0.9)' }}>{modLabel}</li>
              </ol>
            </nav>
            {models.length > 0 ? (
              <CatalogReadyToShipBanner availabilities={models.map((m) => m.availability)} />
            ) : null}
            <h1 style={{ fontFamily: 'Poppins, sans-serif', fontSize: '2.5rem', fontWeight: 700, color: '#fff', marginBottom: '16px', lineHeight: 1.2 }}>
              {geneName} {modLabel} mouse models
            </h1>
            <div style={{ fontSize: '1rem', lineHeight: 1.75, maxWidth: '880px', marginBottom: '24px' }}>
              {curated ? <p style={{ color: 'rgba(255,255,255,0.92)', marginBottom: '16px' }}>{curated}</p> : null}
              <p style={{ color: 'rgba(255,255,255,0.92)' }}>{template}</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href={`/order-catalog-models?gene=${encodeURIComponent(geneName)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#008080', color: '#fff', padding: '12px 24px', borderRadius: '4px', fontWeight: 600, textDecoration: 'none' }}>
                Order catalog model <IconChevronRight size={16} color="#fff" />
              </Link>
              <Link href={`/request-quote?gene=${encodeURIComponent(geneName)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'transparent', color: '#fff', padding: '12px 24px', borderRadius: '4px', fontWeight: 600, textDecoration: 'none', border: '2px solid rgba(255,255,255,0.3)' }}>
                Request a Quote
              </Link>
            </div>
          </div>
        </section>

        {/* Top dual-path CTA */}
        <section className="px-5" style={{ backgroundColor: '#f5f5f4', paddingTop: '2.5rem', paddingBottom: '2.5rem' }}>
          <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
            <CatalogCustomDualCta slug="all-catalog-mouse-models" utmMedium="page-hero" flush />
          </div>
        </section>

        <GeneModAiAnswerLead
          geneSymbol={geneName}
          modLabel={modLabel}
          catalogCount={models.length}
          humanSymbol={priority?.humanSymbol}
          commonName={commonName}
        />

        <section style={{ background: '#fff', padding: '56px 20px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.45rem', fontWeight: 700, color: '#0a253c', marginBottom: '12px' }}>
              Catalog table
            </h2>
            {models.length === 0 ? null : (
              <div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.9rem', tableLayout: 'fixed' }}>
                  <thead>
                    <tr style={{ background: '#f7f7f7' }}>
                      {['Model', 'Type', 'Category', 'Availability', 'Catalog #', 'Action'].map((h) => (
                        <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Action' ? 'center' : 'left', fontWeight: 600, borderBottom: '2px solid #e0e0e0' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {models.map((model, index) => (
                      <Fragment key={model.id}>
                      <tr style={{ background: index % 2 === 0 ? '#fff' : '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600, fontFamily: 'monospace', fontSize: '.85rem' }}>{model.modelAbbrev}</td>
                        <td style={{ padding: '14px 16px' }} title={model.modelType || undefined}>{modelTypeAbbrev(model.modelType)}</td>
                        <td style={{ padding: '14px 16px', color: '#666', fontSize: '.85rem' }}>{model.category}</td>
                        <td style={{ padding: '14px 16px' }}>
                          <span title={availabilityLabel(model.availability)} style={{ color: availabilityColor(model.availability) }}>{availabilityShortLabel(model.availability)}</span>
                        </td>
                        <td style={{ padding: '14px 16px', fontFamily: 'monospace', color: '#134978' }}>{model.catalogNumber}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <Link href={`/order-catalog-models?model=${encodeURIComponent(model.modelAbbrev || geneName)}&catalog=${encodeURIComponent(model.catalogNumber)}`} style={{ background: '#008080', color: '#fff', padding: '8px 14px', borderRadius: '4px', fontSize: '.8rem', fontWeight: 600, textDecoration: 'none' }}>Inquire</Link>
                        </td>
                      </tr>
                      {model.description ? (
                        <tr style={{ background: index % 2 === 0 ? '#fff' : '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
                          <td colSpan={6} style={{ padding: '0 16px 14px', color: '#444', fontSize: '.85rem', lineHeight: 1.6 }}>{model.description}</td>
                        </tr>
                      ) : null}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {modNote || rationale ? (
        <section style={{ background: '#f8f9fa', padding: '48px 20px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0a253c', marginBottom: '12px' }}>
              {modNote ? `Designing a ${geneName} ${modLabel} allele` : 'Why this approach'}
            </h2>
            {modNote ? <p style={{ color: '#444', lineHeight: 1.85, marginBottom: '12px' }}>{modNote}</p> : null}
            {rationale ? <p style={{ color: '#444', lineHeight: 1.85 }}>{rationale}</p> : null}
          </div>
        </section>
        ) : null}

        <section style={{ background: '#fff', padding: '48px 20px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0a253c', marginBottom: '12px' }}>Pricing and quotes</h2>
            <p style={{ color: '#444', lineHeight: 1.85 }}>{catalogQuoteNote}</p>
            {engrafted ? null : <p style={{ color: '#444', lineHeight: 1.85, marginTop: '12px' }}>{generationQuoteNote}</p>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '16px' }}>
              <Link href={`/order-catalog-models?gene=${encodeURIComponent(geneName)}`} style={{ display: 'inline-block', padding: '10px 18px', background: '#008080', color: '#fff', borderRadius: '4px', fontWeight: 700, textDecoration: 'none' }}>Order a catalog {geneName} model</Link>
              <Link href="/request-quote" style={{ display: 'inline-block', padding: '10px 18px', background: '#0a253c', color: '#fff', borderRadius: '4px', fontWeight: 700, textDecoration: 'none' }}>Request a model generation quote</Link>
            </div>
          </div>
        </section>

        <section style={{ background: '#f8f9fa', padding: '48px 20px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            {/* Downgraded 2026-12-10: Google retired the FAQ rich result on 7 May 2026, so these
                earn nothing in search. Kept as plain visible text, one heading level down, below
                the content that does the work. */}
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0a253c', marginBottom: '20px' }}>Common questions</h3>
            {faqs.map((f) => (
              <div key={f.question} style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '.98rem', fontWeight: 700, color: '#0a253c' }}>{f.question}</h4>
                <p style={{ color: '#444', lineHeight: 1.75 }}>{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ background: '#fff', padding: '48px 20px' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0a253c', marginBottom: '12px' }}>Related models and routes</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
              <Link href={`/all-catalog-mouse-models/gene/${encodeURIComponent(geneName)}/`} style={{ padding: '8px 14px', border: '1px solid #008080', borderRadius: '4px', color: '#008080', fontWeight: 600, textDecoration: 'none' }}>All {geneName} models</Link>
              {tier4Links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  style={{ padding: '8px 14px', border: '1px solid #134978', borderRadius: '4px', color: '#134978', fontWeight: 600, textDecoration: 'none' }}
                >
                  {l.label}
                </Link>
              ))}
            </div>
            {relatedGenes.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {relatedGenes.map((g) => (
                  <Link key={g} href={`/all-catalog-mouse-models/gene/${encodeURIComponent(g)}/${modSlug}/`} style={{ padding: '6px 12px', background: '#f0f9f9', borderRadius: '4px', color: '#008080', textDecoration: 'none', fontSize: '.85rem', fontWeight: 600 }}>
                    {g} {modLabel}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {pubs.length > 0 ? (
          <section style={{ background: '#f8f9fa', padding: '40px 20px' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0a253c', marginBottom: '12px' }}>Citations</h2>
              <ul style={{ paddingLeft: '1.2rem', color: '#444' }}>
                {pubs.slice(0, 6).map((p) => (
                  <li key={p.link} style={{ marginBottom: '8px' }}>
                    <a href={p.link} style={{ color: '#008080' }}>{p.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        <BreedThisLineWithItl lineName={`${geneName} ${modLabel}`} />

        <GeneStrainLinks geneSymbol={geneName} />

        {/* Bottom dual-path CTA */}
        <section className="px-5" style={{ backgroundColor: '#f5f5f4', paddingTop: '3rem', paddingBottom: '3rem' }}>
          <div className="mx-auto w-full" style={{ maxWidth: '1100px' }}>
            <CatalogCustomDualCta slug="all-catalog-mouse-models" utmMedium="page-closing" flush />
          </div>
        </section>
      </main>
      <UXUIDCFooter />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                // Primary node for the page. Before this the graph was a bag of
                // Products with no anchor, so nothing said what the page itself
                // was about or who stood behind it. `citation` lists the same
                // papers rendered in the credibility block below — real
                // articles with PMIDs, which is the one claim on this page a
                // reader can independently check.
                '@type': 'CollectionPage',
                '@id': `${pageUrl}#page`,
                url: pageUrl,
                name: `${geneName} ${modLabel} mouse models`,
                about: organizationRef,
                ...(citationNodes(pubs) ? { citation: citationNodes(pubs) } : {}),
              },
              {
                '@type': 'BreadcrumbList',
                '@id': `${pageUrl}#breadcrumb`,
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
                  { '@type': 'ListItem', position: 2, name: 'Catalog', item: `${BASE_URL}/all-catalog-mouse-models/` },
                  { '@type': 'ListItem', position: 3, name: geneName, item: `${BASE_URL}/all-catalog-mouse-models/gene/${encodeURIComponent(geneName)}/` },
                  { '@type': 'ListItem', position: 4, name: modLabel, item: `${BASE_URL}/all-catalog-mouse-models/gene/${encodeURIComponent(geneName)}/${modSlug}/` },
                ],
              },
              ...(models.length > 0 ? productSchemas : []),
            ],
          }),
        }}
      />
    </div>
  );
}
