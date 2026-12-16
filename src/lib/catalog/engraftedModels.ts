/**
 * Engrafted (immune system humanized) catalog lines.
 *
 * Kristen Coughlin, 2026-12-16: six catalog lines, four huHSC and two huPBMC, are immune system
 * humanized rather than genetically humanized, and must be described "using appropriate terminology
 * that a scientist would use".
 *
 * The catalog files them under the "gene" names huHSC and huPBMC, so every gene template used to
 * describe them as gene replacements: "A huPBMC humanized mouse replaces the mouse huPBMC gene with
 * the human ortholog", "carry the human gene sequence", "documented germline transmission". None of
 * that is true of an engrafted mouse. An immunodeficient host receives human cells; nothing human is
 * in its genome and nothing is inherited, so there is no germline transmission to document. Every
 * template that renders a gene name checks this registry first.
 *
 * The six lines, as listed in the catalog on 2026-12-16:
 *   NSG 017   huHSC-(M-NSG)
 *   HU 263011 huHSC-(Kit-V831M M-NSG)
 *   HU 263008 huHSC-(hIL3/hCSF2 M-NSG)
 *   HU 263007 huHSC-(NVG-hIL15)
 *   NSG 015   huPBMC-(M-NSG)
 *   HU 263012 huPBMC-(MHCII/B2M-KO M-NSG)
 */

export interface EngraftedModelFamily {
  /** The value stored in catalog_models.gene_name. */
  name: 'huHSC' | 'huPBMC';
  /** What the human cells are, in a scientist's terms. */
  cells: string;
  /** One sentence for listings and summaries. */
  summary: string;
  /** The full description used where a template would otherwise describe a gene. */
  description: string;
}

const NOT_GENETIC =
  'The human cells are introduced into each animal rather than engineered into the mouse genome, so they are not inherited and there is no germline transmission to document.';

export const ENGRAFTED_MODEL_FAMILIES: Record<EngraftedModelFamily['name'], EngraftedModelFamily> = {
  huHSC: {
    name: 'huHSC',
    cells: 'human CD34+ hematopoietic stem cells',
    summary:
      'huHSC mice are immune system humanized: immunodeficient hosts engrafted with human CD34+ hematopoietic stem cells, which give rise to human immune cells in the mouse.',
    description:
      'huHSC mice are immune system humanized, not genetically humanized. Each animal is a severely immunodeficient host engrafted with human CD34+ hematopoietic stem cells, which give rise to human immune cell lineages in the mouse. ' +
      NOT_GENETIC +
      ' The hosts differ between lines: some express human cytokines such as IL-3 and GM-CSF or IL-15 to support particular human lineages, and one carries a Kit point mutation. Each listing names its host.',
  },
  huPBMC: {
    name: 'huPBMC',
    cells: 'human peripheral blood mononuclear cells',
    summary:
      'huPBMC mice are immune system humanized: immunodeficient hosts engrafted with human peripheral blood mononuclear cells, which reconstitute mainly human T cells.',
    description:
      'huPBMC mice are immune system humanized, not genetically humanized. Each animal is a severely immunodeficient host engrafted with human peripheral blood mononuclear cells (PBMCs), which reconstitute mainly human T cells. ' +
      NOT_GENETIC +
      ' PBMC engrafted mice develop xenogeneic graft versus host disease, which limits the study window; the MHCII/B2M knockout host is intended to delay it.',
  },
};

/** The engrafted family a catalog gene name belongs to, or null for a real gene. */
export function engraftedFamilyFor(geneName: string | null | undefined): EngraftedModelFamily | null {
  if (!geneName) return null;
  const key = geneName.trim();
  return (ENGRAFTED_MODEL_FAMILIES as Record<string, EngraftedModelFamily>)[key] ?? null;
}
