/**
 * Small summary of the validated humanized strain set, for client components.
 *
 * The full dataset is ~1 MB and stays server-side; this holds only the counts
 * and the few strains surfaced on the hub page.
 */
export const HUMANIZED_STRAIN_TOTAL = 340;
export const HUMANIZED_FIGURE_TOTAL = 1148;
export const HUMANIZED_LIVE_TOTAL = 122;

export type FeaturedStrain = { slug: string; strainName: string; figureCount: number };

export const FEATURED_HUMANIZED_STRAINS: FeaturedStrain[] = [
  {
    "slug": "hil4-hil4r-mouse-model",
    "strainName": "hIL4/hIL4R",
    "figureCount": 21
  },
  {
    "slug": "hil6-hil6r-mouse-model",
    "strainName": "hIL6/hIL6R",
    "figureCount": 18
  },
  {
    "slug": "hil17a-hil17f-mouse-model",
    "strainName": "hIL17A/hIL17F",
    "figureCount": 16
  },
  {
    "slug": "htlr8-mouse-model",
    "strainName": "hTLR8",
    "figureCount": 14
  },
  {
    "slug": "hcd98hc-mouse-model",
    "strainName": "hCD98HC",
    "figureCount": 13
  },
  {
    "slug": "hgcgr-hglp1r-mouse-model",
    "strainName": "hGCGR/hGLP1R",
    "figureCount": 13
  },
  {
    "slug": "hfcrn-2-mouse-model",
    "strainName": "hFCRN(2)",
    "figureCount": 13
  },
  {
    "slug": "hc3-mouse-model",
    "strainName": "hC3",
    "figureCount": 13
  },
  {
    "slug": "hagt-hren-2-mouse-model",
    "strainName": "hAGT/hREN(2)",
    "figureCount": 10
  },
  {
    "slug": "hmapt-mouse-model",
    "strainName": "hMAPT",
    "figureCount": 10
  },
  {
    "slug": "hla-dpa1-hla-dpb1-mouse-model",
    "strainName": "HLA-DPA1/HLA-DPB1",
    "figureCount": 10
  },
  {
    "slug": "htrop2-mouse-model",
    "strainName": "hTROP2",
    "figureCount": 10
  }
];
