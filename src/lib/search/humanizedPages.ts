import { canonicalGeneFor, catalogGeneNamesFor } from '@/lib/catalog/geneAliases';
import { supabase } from '@/lib/catalog/supabaseClient';
import { getBuildInquiryPage } from '@/lib/gene-expansion/db';
import type { ParsedQuery } from './parseQuery';
import type { SiteIndexEntry } from './siteIndex';

export async function searchHumanizedPages(parsed: ParsedQuery): Promise<SiteIndexEntry[]> {
  const explicit = parsed.modificationTypes[0] === 'Humanized';
  if (!explicit && parsed.modificationTypes.length > 0) return [];

  const phrase = parsed.raw.trim();
  const genes = new Set(
    parsed.geneCandidates
      .filter((gene) => explicit || phrase.toLowerCase() === gene.toLowerCase()
        || phrase.toLowerCase() === canonicalGeneFor(gene)?.toLowerCase())
      .map((gene) => canonicalGeneFor(gene) ?? gene),
  );

  // The catalog parser may not know about a gene that only has a published
  // custom inquiry page. Resolve a single exact candidate; never fuzzy-match it.
  if (genes.size === 0) {
    const candidate = phrase
      .replace(/\b(?:humanized|mouse|mice|models?)\b/gi, ' ')
      .trim();
    if (/^[a-z0-9][a-z0-9.-]{0,39}$/i.test(candidate)) {
      const { data, error } = await supabase.from('gene')
        .select('symbol').ilike('symbol', candidate).limit(2);
      if (!error && data?.length === 1 && data[0].symbol.toLowerCase() === candidate.toLowerCase()) {
        const gene = data[0].symbol;
        genes.add(canonicalGeneFor(gene) ?? gene);
      }
    }
  }

  const results = await Promise.all([...genes].slice(0, 3).map(async (gene): Promise<SiteIndexEntry | null> => {
    if (/[/\\]/.test(gene)) return null;
    const [page, catalog] = await Promise.all([
      getBuildInquiryPage(gene, 'humanized'),
      supabase.from('catalog_models').select('model_type')
        .in('gene_name', catalogGeneNamesFor(gene)).order('id'),
    ]);
    if (catalog.error) return null;
    const catalogBacked = catalog.data?.some(row => row.model_type?.trim() === 'Humanized');
    if (!catalogBacked && !page?.page.is_indexable) return null;
    return {
      title: `${gene} Humanized`,
      url: `/all-catalog-mouse-models/gene/${encodeURIComponent(gene)}/humanized/`,
      category: catalogBacked ? 'Humanized catalog pages' : 'Custom inquiry · Not in catalog',
      description: catalogBacked
        ? 'View the Humanized page for catalog details.'
        : 'No Humanized listing for this gene in the catalog. View the custom inquiry page.',
    };
  }));
  return results.filter((result): result is SiteIndexEntry => result !== null);
}
