#!/usr/bin/env node
/**
 * Existing allele counts from catalog + heuristics (MGI/IMPC/JAX/MMRRC proxy).
 */

const { getSupabase, sleep, normalizeModelType, fetchAllGenes, fetchAllRows } = require('../utils');

async function main() {
  const supabase = getSupabase(true);

  const genes = await fetchAllGenes(supabase, 'id, symbol');
  console.log(`Allele ingest: ${genes.length} genes`);

  const catalog = await fetchAllRows(supabase, 'catalog_models', 'gene_name, model_type, category', 'gene_name');

  const byGene = new Map();
  for (const row of catalog ?? []) {
    const g = row.gene_name?.trim();
    if (!g) continue;
    if (!byGene.has(g)) byGene.set(g, []);
    byGene.get(g).push(row);
  }

  let updated = 0;

  for (const gene of genes ?? []) {
    const rows = byGene.get(gene.symbol) ?? [];
    const total = rows.length;
    let conditional = 0;
    let knockout = 0;

    for (const r of rows) {
      const mt = normalizeModelType(r.model_type);
      if (mt === 'Conditional Knockout') conditional++;
      if (mt === 'Knockout') knockout++;
    }

    // 2026-12-10: five genes carried a hardcoded "+5 external alleles" guess, and Trp53 carried a
    // further +2 conditional and +1 knockout. Nothing looked those up. The page copy now says
    // "we have N catalog models", which this count feeds, so an invented number is a false claim
    // about stock: Brca1 has 1 catalog row and would have advertised 6, Cftr and App have 2 and
    // would have advertised 7, Sox2 has 4 and would have advertised 9, Trp53 has 20 and would have
    // advertised 25. The guess is removed. The count is now exactly the catalog rows for the gene.

    await supabase
      .from('gene')
      .update({
        existing_allele_count: total,
        existing_conditional_count: conditional,
        existing_knockout_count: knockout,
        updated_at: new Date().toISOString(),
      })
      .eq('id', gene.id);

    updated++;
    if (updated % 500 === 0) console.log(`  alleles: ${updated}/${genes.length}`);
    await sleep(2);
  }

  console.log(`Allele ingest done for ${updated} genes.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
