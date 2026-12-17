import type { ParsedQuery } from './parseQuery';

export type TargetIntent = 'gene' | 'humanized' | 'overexpression';

export interface TargetCatalogRow {
  gene_name: string | null;
  model_abbreviation: string | null;
  model_type: string | null;
  category?: string | null;
}

export function catalogTargetIntent(parsed: ParsedQuery): { gene: string; intent: TargetIntent } | null {
  const [gene] = parsed.geneCandidates;
  if (!gene || parsed.geneCandidates.length !== 1 || !/^[a-z][a-z0-9]{2,39}$/i.test(gene)) return null;
  if (parsed.modifiers.includes('overexpression')) return { gene, intent: 'overexpression' };
  if (parsed.modificationTypes[0] === 'Humanized') return { gene, intent: 'humanized' };
  if (parsed.modificationTypes.length === 0 && parsed.raw.trim().toLowerCase() === gene.toLowerCase()) {
    return { gene, intent: 'gene' };
  }
  return null;
}

export function hasCatalogCategory(row: TargetCatalogRow, category: string): boolean {
  return row.category?.toLowerCase().split(',').some(tag => tag.trim() === category) ?? false;
}

export function catalogTargetScore(row: TargetCatalogRow, gene: string, intent: TargetIntent): number {
  const name = row.gene_name?.trim().toLowerCase();
  const symbol = gene.toLowerCase();
  const alias = `h${symbol}`;
  const parts = row.model_abbreviation?.toLowerCase().split(/[^a-z0-9]+/) ?? [];
  const humanized = row.model_type?.trim().toLowerCase() === 'humanized' || hasCatalogCategory(row, 'target-humanized');
  if (intent === 'humanized' && !humanized) return 0;
  if (intent === 'overexpression' && !hasCatalogCategory(row, 'overexpression')) return 0;
  return name === symbol ? 4 : name === alias ? 3 : parts.includes(alias) ? 2 : parts.includes(symbol) ? 1 : 0;
}
