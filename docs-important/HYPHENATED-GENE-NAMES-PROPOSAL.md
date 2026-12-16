# Hyphenated gene names: proposed catalog correction (NOT APPLIED)

Status: held for approval. Nothing in the production catalog has been changed.

Kristen Coughlin, 2026-12-16: store names like hPD-1 and h4-1BB with the text after the hyphen. `src/lib/catalog/geneNameFromAbbreviation.ts` is that rule. Run over all 18,540 catalog rows on 2026-12-16 it changes **274 rows under 90 current names**; every other row (for example `Apoe-KO` -> `Apoe`) is unchanged.

## Why it is held

Changing `catalog_models.gene_name` changes gene page addresses. 39 current gene pages would stop having rows of their own and need a 301 to a new page, and some of the new names are awkward because the catalog keeps copy and strain notes in the name:

| Current page | Would become | Rows |
|---|---|---|
| /gene/hPD/ | /gene/hPD-1(3)/ | 68 |
| /gene/H2/ | /gene/H2-K1/ | 17 |
| /gene/hCTLA/ | /gene/hCTLA-4/ | 14 |
| /gene/Hbb/ | /gene/Hbb-bs/ | 9 |
| /gene/Nkx2/ | /gene/Nkx2-1/ | 8 |
| /gene/Krtap2/ | /gene/Krtap2-20/ | 3 |
| /gene/Nkx3/ | /gene/Nkx3-1/ | 3 |
| /gene/OT/ | /gene/OT-II/ | 3 |
| /gene/Mir211/ | /gene/Mir211-5p/ | 2 |
| /gene/Mir103/ | /gene/Mir103-1/ | 2 |
| /gene/Hba/ | /gene/Hba-a2/ | 2 |
| /gene/Pd/ | /gene/Pd-1/ | 2 |
| /gene/hPSGL/ | /gene/hPSGL-1(2)/ | 2 |
| /gene/hTFR1(M/ | /gene/hTFR1(M-NSG)/ | 1 |
| /gene/hIL6(M/ | /gene/hIL6(M-NSG)/ | 1 |
| /gene/Krtap10/ | /gene/Krtap10-29/ | 1 |
| /gene/Cyp21a1(hCYP21A2/ | /gene/Cyp21a1(hCYP21A2-R484Q)/ | 1 |
| /gene/Krtap4/ | /gene/Krtap4-24/ | 1 |
| /gene/hCRBN(M/ | /gene/hCRBN(M-NSG)/ | 1 |
| /gene/hAPOE4(E1/ | /gene/hAPOE4(E1-E4)/ | 1 |
| /gene/hIL3(M/ | /gene/hIL3(M-NSG)/ | 1 |
| /gene/hHGF(M/ | /gene/hHGF(M-NSG)/ | 1 |
| /gene/hFCRN(M/ | /gene/hFCRN(M-NSG)/ | 1 |
| /gene/Ces1(a/ | /gene/Ces1(a-h)/ | 1 |
| /gene/Mir219a/ | /gene/Mir219a-2/ | 1 |
| /gene/Mir30c/ | /gene/Mir30c-1/ | 1 |
| /gene/Mir24/ | /gene/Mir24-1/ | 1 |
| /gene/4/ | /gene/4-1BB/ | 1 |
| /gene/hCSF3(M/ | /gene/hCSF3(M-NSG)/ | 1 |
| /gene/hHGF(NOD/ | /gene/hHGF(NOD-scid)/ | 1 |
| /gene/hFLT3LG(M/ | /gene/hFLT3LG(M-NSG)/ | 1 |
| /gene/hALB(M/ | /gene/hALB(M-NSG)/ | 1 |
| /gene/hIL7(M/ | /gene/hIL7(M-NSG)/ | 1 |
| /gene/hTHPO(M/ | /gene/hTHPO(M-NSG)/ | 1 |
| /gene/hTSLP(M/ | /gene/hTSLP(M-NSG)/ | 1 |
| /gene/hCSF1(M/ | /gene/hCSF1(M-NSG)/ | 1 |
| /gene/hIL2(M/ | /gene/hIL2(M-NSG,2)/ | 1 |
| /gene/hIL/ | /gene/hIL-8/ | 1 |
| /gene/MCP/ | /gene/MCP-1/ | 1 |

Decisions needed before applying:

1. Page names. For example the 68-row `hPD` page would split across `hPD-1`, `hPD-L1` and many crosses; the largest single new name is `hPD-1(3)`. Should copy and strain notes such as `(3)`, `(BALB/c)` and `(M-NSG)` be dropped from the stored gene name, so the pages are `hPD-1`, `h4-1BB` and `hIL6`?
2. Crosses. Rows such as `hPD-1/hTL1A(3)` are listed on the old `hPD` page today. After the change they need an alias to stay listed on a parent page.
3. Promoter and locus rows (`pAlb-hPCSK9`, `R26-...`, `H11-...`) are deliberately left alone by this rule.

## Every row that would change

| id | stored now | would store | model abbreviation |
|---|---|---|---|
| 26033 | `4` | `4-1BB` | `4-1BB-KO` |
| 22151 | `Ces1(a` | `Ces1(a-h)` | `Ces1(a-h)-KO` |
| 16753 | `Cyp21a1(hCYP21A2` | `Cyp21a1(hCYP21A2-R484Q)` | `Cyp21a1(hCYP21A2-R484Q)` |
| 26506 | `H2` | `H2-Aa` | `H2-Aa-KO` |
| 26578 | `H2` | `H2-Aa` | `H2-Aa-KO(2)` |
| 29246 | `H2` | `H2-Aa` | `H2-Aa-Flox` |
| 28870 | `H2` | `H2-Ab1` | `H2-Ab1-Flox` |
| 22307 | `H2` | `H2-DMa` | `H2-DMa-KO` |
| 14905 | `H2` | `H2-DMb1` | `H2-DMb1-KO` |
| 17299 | `H2` | `H2-DMb1` | `H2-DMb1-Flox` |
| 22305 | `H2` | `H2-Eb1` | `H2-Eb1-KO` |
| 26505 | `H2` | `H2-K1` | `H2-K1-KO` |
| 26510 | `H2` | `H2-K1` | `H2-K1-KO(2)` |
| 28867 | `H2` | `H2-K1` | `H2-K1-Flox` |
| 26155 | `H2` | `H2-K1/H2-D1` | `H2-K1/H2-D1-KO` |
| 22306 | `H2` | `H2-M3` | `H2-M3-KO` |
| 17007 | `H2` | `H2-Oa` | `H2-Oa-Flox` |
| 17182 | `H2` | `H2-Ob` | `H2-Ob-Flox` |
| 22323 | `H2` | `H2-T23` | `H2-T23-KO` |
| 28878 | `H2` | `H2-T23` | `H2-T23-Flox` |
| 19293 | `H2/H2` | `H2/H2-K1` | `H2/H2-K1-KO(M-NSG)` |
| 32481 | `HLA` | `HLA-A1.1/B2M` | `HLA-A1.1/B2M` |
| 32478 | `HLA` | `HLA-A11.1/B2M(2)` | `HLA-A11.1/B2M(2)` |
| 16633 | `HLA` | `HLA-A11.1/B2M(2)/hCD3EDG` | `HLA-A11.1/B2M(2)/hCD3EDG` |
| 16631 | `HLA` | `HLA-A11.1/B2M(2)/hPD-1/hPD-L1` | `HLA-A11.1/B2M(2)/hPD-1/hPD-L1` |
| 17164 | `HLA` | `HLA-A11.1/B2M(BALB/c)` | `HLA-A11.1/B2M(BALB/c)` |
| 18864 | `HLA` | `HLA-A11.1/B2M(M` | `HLA-A11.1/B2M(M-NSG)` |
| 18042 | `HLA` | `HLA-A11.1/B2M(V1)` | `HLA-A11.1/B2M(V1)` |
| 32479 | `HLA` | `HLA-A2.1/B2M` | `HLA-A2.1/B2M` |
| 17162 | `HLA` | `HLA-A2.1/B2M(BALB/c)` | `HLA-A2.1/B2M(BALB/c)` |
| 32344 | `HLA` | `HLA-A2.1/B2M(M` | `HLA-A2.1/B2M(M-NSG)(2)` |
| 18047 | `HLA` | `HLA-A2.1/B2M(V1)` | `HLA-A2.1/B2M(V1)` |
| 16634 | `HLA` | `HLA-A2.1/B2M/hCD3EDG` | `HLA-A2.1/B2M/hCD3EDG` |
| 17515 | `HLA` | `HLA-A2.1/B2M/hIDO1/hPD-1/hPD-L1` | `HLA-A2.1/B2M/hIDO1/hPD-1/hPD-L1` |
| 32685 | `HLA` | `HLA-A2.22` | `HLA-A2.22` |
| 32578 | `HLA` | `HLA-A2.22/B2M` | `HLA-A2.22/B2M` |
| 32480 | `HLA` | `HLA-A24.2/B2M(2)` | `HLA-A24.2/B2M(2)` |
| 16632 | `HLA` | `HLA-A24.2/B2M(2)/hCD3EDG` | `HLA-A24.2/B2M(2)/hCD3EDG` |
| 16630 | `HLA` | `HLA-A24.2/B2M(2)/hPD-1/hPD-L1` | `HLA-A24.2/B2M(2)/hPD-1/hPD-L1` |
| 17165 | `HLA` | `HLA-A24.2/B2M(BALB/c)` | `HLA-A24.2/B2M(BALB/c)` |
| 18863 | `HLA` | `HLA-A24.2/B2M(M` | `HLA-A24.2/B2M(M-NSG)` |
| 18043 | `HLA` | `HLA-A24.2/B2M(V1)` | `HLA-A24.2/B2M(V1)` |
| 32482 | `HLA` | `HLA-A3.1/B2M` | `HLA-A3.1/B2M` |
| 18865 | `HLA` | `HLA-A3.1/B2M(M` | `HLA-A3.1/B2M(M-NSG)` |
| 17117 | `HLA` | `HLA-B27.5/B2M` | `HLA-B27.5/B2M` |
| 17390 | `HLA` | `HLA-B27.5/B2M(BALB/c)` | `HLA-B27.5/B2M(BALB/c)` |
| 18679 | `HLA` | `HLA-B39.1/B2M` | `HLA-B39.1/B2M` |
| 18682 | `HLA` | `HLA-B40.1/B2M` | `HLA-B40.1/B2M` |
| 18681 | `HLA` | `HLA-B58.1/B2M` | `HLA-B58.1/B2M` |
| 18680 | `HLA` | `HLA-B7.2/B2M` | `HLA-B7.2/B2M` |
| 32275 | `HLA` | `HLA-DPA1/HLA-DPB1` | `HLA-DPA1/HLA-DPB1` |
| 32278 | `HLA` | `HLA-DQ8` | `HLA-DQ8` |
| 33204 | `HLA` | `HLA-DQA2` | `HLA-DQA2-Tg` |
| 16622 | `HLA` | `HLA-E1.3/B2M(2)` | `HLA-E1.3/B2M(2)` |
| 32345 | `HLA` | `HLA-G/B2M` | `HLA-G/B2M` |
| 21746 | `Hba` | `Hba-a2` | `Hba-a2-KO` |
| 26920 | `Hba` | `Hba-a2` | `Hba-a2-Flox` |
| 16821 | `Hbb` | `Hbb-bs` | `Hbb-bs-Linker-HA-2A-DreERT2` |
| 16837 | `Hbb` | `Hbb-bs` | `Hbb-bs-Flox/Prrx1-2A-CreERT2(C57BL/6Smoc)` |
| 22335 | `Hbb` | `Hbb-bs` | `Hbb-bs-KO` |
| 28880 | `Hbb` | `Hbb-bs` | `Hbb-bs-Flox` |
| 22336 | `Hbb` | `Hbb-bs/Hbb-bt` | `Hbb-bs/Hbb-bt-KO` |
| 26511 | `Hbb` | `Hbb-bt` | `Hbb-bt-KO(2)` |
| 26933 | `Hbb` | `Hbb-bt` | `Hbb-bt-Flox` |
| 18923 | `Hbb` | `Hbb-y` | `Hbb-y-KO` |
| 27494 | `Hbb` | `Hbb-y` | `Hbb-y-Flox` |
| 16536 | `Krtap10` | `Krtap10-29` | `Krtap10-29-Flox` |
| 14906 | `Krtap2` | `Krtap2-20` | `Krtap2-20-KO` |
| 17350 | `Krtap2` | `Krtap2-20` | `Krtap2-20-Flox` |
| 15370 | `Krtap2` | `Krtap2-22` | `Krtap2-22-Flox` |
| 16799 | `Krtap4` | `Krtap4-24` | `Krtap4-24-Flox` |
| 33220 | `MCP` | `MCP-1` | `MCP-1-Luc-Tg` |
| 26156 | `MHC Class II (I` | `MHC Class II (I-A/I-E)` | `MHC Class II (I-A/I-E) -KO` |
| 19319 | `MHC Class II(I` | `MHC Class II(I-A/I-E)` | `MHC Class II(I-A/I-E)-KO(Nod-Scid)` |
| 19288 | `MHC ClassII(I` | `MHC ClassII(I-A/I-E)` | `MHC ClassII(I-A/I-E)-KO(M-NSG)` |
| 15115 | `MHCII/H2` | `MHCII/H2-K/H2-D1` | `MHCII/H2-K/H2-D1-KO (M-NSG)` |
| 22411 | `MHCII/H2` | `MHCII/H2-K1/H2-D1` | `MHCII/H2-K1/H2-D1-KO` |
| 18310 | `Mir103` | `Mir103-1` | `Mir103-1-KO` |
| 19074 | `Mir103` | `Mir103-1` | `Mir103-1-Flox` |
| 17416 | `Mir211` | `Mir211-5p` | `Mir211-5p-KO` |
| 18250 | `Mir211` | `Mir211-5p` | `Mir211-5p-Flox` |
| 22361 | `Mir219a` | `Mir219a-2` | `Mir219a-2-KO` |
| 22372 | `Mir24` | `Mir24-1` | `Mir24-1-KO` |
| 22133 | `Mir29a/Mir29b` | `Mir29a/Mir29b-1` | `Mir29a/Mir29b-1-KO` |
| 22365 | `Mir30c` | `Mir30c-1` | `Mir30c-1-KO` |
| 19007 | `Nkx2` | `Nkx2-1` | `Nkx2-1-KO` |
| 27327 | `Nkx2` | `Nkx2-1` | `Nkx2-1-Flox` |
| 31168 | `Nkx2` | `Nkx2-1` | `Nkx2-1-CreERT2` |
| 22379 | `Nkx2` | `Nkx2-3` | `Nkx2-3-KO` |
| 27507 | `Nkx2` | `Nkx2-3` | `Nkx2-3-Flox` |
| 22363 | `Nkx2` | `Nkx2-5` | `Nkx2-5-KO` |
| 28887 | `Nkx2` | `Nkx2-5` | `Nkx2-5-Flox` |
| 31287 | `Nkx2` | `Nkx2-5` | `Nkx2-5-IRES-Cre` |
| 16049 | `Nkx3` | `Nkx3-1` | `Nkx3-1-Flox` |
| 31109 | `Nkx3` | `Nkx3-1` | `Nkx3-1-IRES-Cre` |
| 31811 | `Nkx3` | `Nkx3-1` | `Nkx3-1-IRES-CreERT2` |
| 30957 | `OT` | `OT-I(V1)` | `OT-I(V1)` |
| 30956 | `OT` | `OT-I(V2)` | `OT-I(V2)` |
| 30955 | `OT` | `OT-II` | `OT-II` |
| 26023 | `Pd` | `Pd-1` | `Pd-1-KO` |
| 26132 | `Pd` | `Pd-1/Il1f10` | `Pd-1/Il1f10-KO(2)` |
| 32802 | `h4` | `h4-1BB(2)` | `h4-1BB(2)` |
| 32458 | `h4` | `h4-1BB(2)/h4` | `h4-1BB(2)/h4-1BBL` |
| 17872 | `h4` | `h4-1BB(2)/hCD2` | `h4-1BB(2)/hCD2` |
| 33156 | `h4` | `h4-1BB(2)/hCD27(2)/hCD28` | `h4-1BB(2)/hCD27(2)/hCD28` |
| 33157 | `h4` | `h4-1BB(2)/hCD28` | `h4-1BB(2)/hCD28` |
| 15384 | `h4` | `h4-1BB(2)/hCD28/hGPC3` | `h4-1BB(2)/hCD28/hGPC3` |
| 32859 | `h4` | `h4-1BB(2)/hCD3E(2)` | `h4-1BB(2)/hCD3E(2)` |
| 16473 | `h4` | `h4-1BB(2)/hIL15RA` | `h4-1BB(2)/hIL15RA` |
| 16387 | `h4` | `h4-1BB(2)/hIL15RA/hIL2RB/hIL2RG` | `h4-1BB(2)/hIL15RA/hIL2RB/hIL2RG` |
| 32991 | `h4` | `h4-1BB(2)/hOX40` | `h4-1BB(2)/hOX40` |
| 32751 | `h4` | `h4-1BB(2)/hPD-1` | `h4-1BB(2)/hPD-1` |
| 32750 | `h4` | `h4-1BB(2)/hPD-1/hPD-L1` | `h4-1BB(2)/hPD-1/hPD-L1` |
| 18980 | `h4` | `h4-1BB(2)/hVEGFA` | `h4-1BB(2)/hVEGFA` |
| 32801 | `h4` | `h4-1BB(BALB/c,2)` | `h4-1BB(BALB/c,2)` |
| 32267 | `hALB(M` | `hALB(M-NSG)` | `hALB(M-NSG)` |
| 18856 | `hALB/hFCRN(M` | `hALB/hFCRN(M-NSG)` | `hALB/hFCRN(M-NSG)` |
| 17357 | `hAPOE4(E1` | `hAPOE4(E1-E4)` | `hAPOE4(E1-E4)` |
| 32715 | `hB7H3/hPD` | `hB7H3/hPD-1` | `hB7H3/hPD-1` |
| 32942 | `hCCR8(2)/hCTLA` | `hCCR8(2)/hCTLA-4` | `hCCR8(2)/hCTLA-4` |
| 32936 | `hCCR8/hCTLA` | `hCCR8/hCTLA-4` | `hCCR8/hCTLA-4` |
| 32934 | `hCCR8/hPD` | `hCCR8/hPD-1` | `hCCR8/hPD-1` |
| 18794 | `hCCR8/hVEGFA/hPD` | `hCCR8/hVEGFA/hPD-1/hPD-L1` | `hCCR8/hVEGFA/hPD-1/hPD-L1` |
| 16559 | `hCD19/hPD` | `hCD19/hPD-1/hPD-L1` | `hCD19/hPD-1/hPD-L1` |
| 15441 | `hCD2/hPD` | `hCD2/hPD-1` | `hCD2/hPD-1` |
| 32916 | `hCD27/hPD` | `hCD27/hPD-1(BALB/c)` | `hCD27/hPD-1(BALB/c)` |
| 32915 | `hCD27/hPD` | `hCD27/hPD-L1(BALB/c)` | `hCD27/hPD-L1(BALB/c)` |
| 32917 | `hCD28/hPD` | `hCD28/hPD-1/hPD-L1` | `hCD28/hPD-1/hPD-L1` |
| 32895 | `hCD3E/hPD` | `hCD3E/hPD-L1` | `hCD3E/hPD-L1` |
| 32803 | `hCD3EDG/h4` | `hCD3EDG/h4-1BB(2)` | `hCD3EDG/h4-1BB(2)` |
| 33104 | `hCD3EDG/h4` | `hCD3EDG/h4-1BB(2)/hPD-1` | `hCD3EDG/h4-1BB(2)/hPD-1` |
| 33105 | `hCD3EDG/h4` | `hCD3EDG/h4-1BB(2)/hPD-1/hPD-L1` | `hCD3EDG/h4-1BB(2)/hPD-1/hPD-L1` |
| 33103 | `hCD3EDG/h4` | `hCD3EDG/h4-1BB(2)/hPSMA` | `hCD3EDG/h4-1BB(2)/hPSMA` |
| 32749 | `hCD3EDG/hCD40/h4` | `hCD3EDG/hCD40/h4-1BB(2)` | `hCD3EDG/hCD40/h4-1BB(2)` |
| 33150 | `hCD3EDG/hHLA` | `hCD3EDG/hHLA-A11.1` | `hCD3EDG/hHLA-A11.1` |
| 33142 | `hCD3EDG/hPD` | `hCD3EDG/hPD-1/hPD-L1` | `hCD3EDG/hPD-1/hPD-L1` |
| 32903 | `hCD3EDG/hPD` | `hCD3EDG/hPD-L1` | `hCD3EDG/hPD-L1` |
| 32717 | `hCD40/h4` | `hCD40/h4-1BB(2)` | `hCD40/h4-1BB(2)` |
| 15910 | `hCD40/hCTLA` | `hCD40/hCTLA-4/hPD-1` | `hCD40/hCTLA-4/hPD-1` |
| 15404 | `hCD40/hPD` | `hCD40/hPD-1(BALB/c)` | `hCD40/hPD-1(BALB/c)` |
| 32810 | `hCD40/hPD` | `hCD40/hPD-1/hPD-L1` | `hCD40/hPD-1/hPD-L1` |
| 32961 | `hCD47/hCTLA` | `hCD47/hCTLA-4/hSIRPA(2)` | `hCD47/hCTLA-4/hSIRPA(2)` |
| 32955 | `hCD47/hPD` | `hCD47/hPD-1/hPD-L1(2)/hSIRPA(2)` | `hCD47/hPD-1/hPD-L1(2)/hSIRPA(2)` |
| 32952 | `hCD47/hPD` | `hCD47/hPD-1/hPD-L1/hSIRPA(2)` | `hCD47/hPD-1/hPD-L1/hSIRPA(2)` |
| 32922 | `hCD47/hPD` | `hCD47/hPD-1/hPD-L1/hSIRPA(2)(BALB/c)` | `hCD47/hPD-1/hPD-L1/hSIRPA(2)(BALB/c)` |
| 33028 | `hCD47/hPD` | `hCD47/hPD-1/hSIRPA(2)` | `hCD47/hPD-1/hSIRPA(2)` |
| 32953 | `hCD47/hPD` | `hCD47/hPD-L1/hSIRPA(2)` | `hCD47/hPD-L1/hSIRPA(2)` |
| 17120 | `hCRBN(M` | `hCRBN(M-NSG)` | `hCRBN(M-NSG)` |
| 32515 | `hCSF1(M` | `hCSF1(M-NSG)` | `hCSF1(M-NSG)` |
| 31136 | `hCSF3(M` | `hCSF3(M-NSG)` | `hCSF3(M-NSG)` |
| 32944 | `hCTLA` | `hCTLA-4` | `hCTLA-4` |
| 33032 | `hCTLA` | `hCTLA-4(2)` | `hCTLA-4(2)` |
| 32943 | `hCTLA` | `hCTLA-4(BALB/c)` | `hCTLA-4(BALB/c)` |
| 32925 | `hCTLA` | `hCTLA-4/Cd8a` | `hCTLA-4/Cd8a-IRES-Luc-2A-EGFP` |
| 32714 | `hCTLA` | `hCTLA-4/h4-1BB(2)` | `hCTLA-4/h4-1BB(2)` |
| 32937 | `hCTLA` | `hCTLA-4/hCCR8(BALB/c)` | `hCTLA-4/hCCR8(BALB/c)` |
| 32431 | `hCTLA` | `hCTLA-4/hCCR8(BALB/c,2)` | `hCTLA-4/hCCR8(BALB/c,2)` |
| 33031 | `hCTLA` | `hCTLA-4/hCD28(BALB/c)` | `hCTLA-4/hCD28(BALB/c)` |
| 32945 | `hCTLA` | `hCTLA-4/hIL2RA` | `hCTLA-4/hIL2RA` |
| 15378 | `hCTLA` | `hCTLA-4/hIL6` | `hCTLA-4/hIL6` |
| 15383 | `hCTLA` | `hCTLA-4/hIL6/hIL6R` | `hCTLA-4/hIL6/hIL6R` |
| 15222 | `hCTLA` | `hCTLA-4/hPD-1/hPD-L1(BALB/c)` | `hCTLA-4/hPD-1/hPD-L1(BALB/c)` |
| 32940 | `hCTLA` | `hCTLA-4/hTIGIT` | `hCTLA-4/hTIGIT` |
| 15380 | `hCTLA` | `hCTLA-4/hTNFR2/hTNFRSF1A/hTNFa` | `hCTLA-4/hTNFR2/hTNFRSF1A/hTNFa-Tg` |
| 17866 | `hDLL4/hPD` | `hDLL4/hPD-1` | `hDLL4/hPD-1` |
| 17865 | `hDLL4/hPD` | `hDLL4/hPD-1/hPD-L1` | `hDLL4/hPD-1/hPD-L1` |
| 33002 | `hFCGR2B/h4` | `hFCGR2B/h4-1BB(2)` | `hFCGR2B/h4-1BB(2)` |
| 14832 | `hFCRN(2)/hPD` | `hFCRN(2)/hPD-1/hPD-L1/hVEGFA` | `hFCRN(2)/hPD-1/hPD-L1/hVEGFA` |
| 19289 | `hFCRN(M` | `hFCRN(M-NSG)` | `hFCRN(M-NSG)` |
| 32256 | `hFLT3LG(M` | `hFLT3LG(M-NSG)` | `hFLT3LG(M-NSG)` |
| 32656 | `hGDF15/hPD` | `hGDF15/hPD-1/hPD-L1` | `hGDF15/hPD-1/hPD-L1` |
| 33091 | `hHER2/hPD` | `hHER2/hPD-1` | `hHER2/hPD-1` |
| 19287 | `hHGF(M` | `hHGF(M-NSG)` | `hHGF(M-NSG)` |
| 32776 | `hHGF(NOD` | `hHGF(NOD-scid)` | `hHGF(NOD-scid)` |
| 32201 | `hHLA` | `hHLA-A11.1` | `hHLA-A11.1` |
| 31969 | `hHLA` | `hHLA-A2.1` | `hHLA-A2.1` |
| 18983 | `hIDO1/HLA` | `hIDO1/HLA-A2.1/B2M` | `hIDO1/HLA-A2.1/B2M` |
| 33206 | `hIL` | `hIL-8` | `hIL-8-TG` |
| 33100 | `hIL15RA/hPD` | `hIL15RA/hPD-1` | `hIL15RA/hPD-1` |
| 32796 | `hIL2(M` | `hIL2(M-NSG,2)` | `hIL2(M-NSG,2)` |
| 32795 | `hIL2RB/hPD` | `hIL2RB/hPD-1` | `hIL2RB/hPD-1` |
| 19286 | `hIL3(M` | `hIL3(M-NSG)` | `hIL3(M-NSG)` |
| 32294 | `hIL3/hCSF2(M` | `hIL3/hCSF2(M-NSG)` | `hIL3/hCSF2(M-NSG)` |
| 32459 | `hIL4/hIL4R(M` | `hIL4/hIL4R(M-NSG)` | `hIL4/hIL4R(M-NSG)` |
| 15156 | `hIL6(M` | `hIL6(M-NSG)` | `hIL6(M-NSG)` |
| 32783 | `hIL6/hIL6R(M` | `hIL6/hIL6R(M-NSG)` | `hIL6/hIL6R(M-NSG)` |
| 32291 | `hIL7(M` | `hIL7(M-NSG)` | `hIL7(M-NSG)` |
| 33107 | `hIL7R/hPD` | `hIL7R/hPD-1` | `hIL7R/hPD-1` |
| 32817 | `hLAG3/hCTLA` | `hLAG3/hCTLA-4` | `hLAG3/hCTLA-4` |
| 33115 | `hLAG3/hPD` | `hLAG3/hPD-1(BALB/c)` | `hLAG3/hPD-1(BALB/c)` |
| 32999 | `hLAIR1/hPD` | `hLAIR1/hPD-1/hPD-L1` | `hLAIR1/hPD-1/hPD-L1` |
| 15901 | `hLRRC32/hPD` | `hLRRC32/hPD-1` | `hLRRC32/hPD-1` |
| 32881 | `hOX40/hCTLA` | `hOX40/hCTLA-4` | `hOX40/hCTLA-4` |
| 32844 | `hPD` | `hPD-1` | `hPD-1` |
| 32327 | `hPD` | `hPD-1(3)` | `hPD-1(3)` |
| 32995 | `hPD` | `hPD-1(BALB/c)` | `hPD-1(BALB/c)` |
| 32822 | `hPD` | `hPD-1/Cd8a` | `hPD-1/Cd8a-IRES-Akaluc-2A-EGFP` |
| 32833 | `hPD` | `hPD-1/hCCR8(BALB/c,2)` | `hPD-1/hCCR8(BALB/c,2)` |
| 32837 | `hPD` | `hPD-1/hCD27(2)` | `hPD-1/hCD27(2)` |
| 32836 | `hPD` | `hPD-1/hCD28` | `hPD-1/hCD28` |
| 32855 | `hPD` | `hPD-1/hCD3E` | `hPD-1/hCD3E` |
| 32854 | `hPD` | `hPD-1/hCD40` | `hPD-1/hCD40` |
| 32842 | `hPD` | `hPD-1/hCTLA-4` | `hPD-1/hCTLA-4` |
| 32843 | `hPD` | `hPD-1/hCTLA-4(BALB/c)` | `hPD-1/hCTLA-4(BALB/c)` |
| 32834 | `hPD` | `hPD-1/hICOS(2)` | `hPD-1/hICOS(2)` |
| 32853 | `hPD` | `hPD-1/hIL1B` | `hPD-1/hIL1B` |
| 33123 | `hPD` | `hPD-1/hIL21R` | `hPD-1/hIL21R` |
| 32840 | `hPD` | `hPD-1/hLAG3` | `hPD-1/hLAG3` |
| 32852 | `hPD` | `hPD-1/hLAG3/hTIGIT` | `hPD-1/hLAG3/hTIGIT` |
| 32858 | `hPD` | `hPD-1/hOX40` | `hPD-1/hOX40` |
| 32841 | `hPD` | `hPD-1/hPD-L1` | `hPD-1/hPD-L1` |
| 32399 | `hPD` | `hPD-1/hPD-L1(2)/hCCR8` | `hPD-1/hPD-L1(2)/hCCR8` |
| 32978 | `hPD` | `hPD-1/hPD-L1(BALB/c)` | `hPD-1/hPD-L1(BALB/c)` |
| 18982 | `hPD` | `hPD-1/hPD-L1/HLA-A2.1/B2M` | `hPD-1/hPD-L1/HLA-A2.1/B2M` |
| 32824 | `hPD` | `hPD-1/hPD-L1/hCD73(2)` | `hPD-1/hPD-L1/hCD73(2)` |
| 32850 | `hPD` | `hPD-1/hPD-L1/hCTLA-4` | `hPD-1/hPD-L1/hCTLA-4` |
| 32806 | `hPD` | `hPD-1/hPD-L1/hIDO1` | `hPD-1/hPD-L1/hIDO1` |
| 32767 | `hPD` | `hPD-1/hPD-L1/hLAG3` | `hPD-1/hPD-L1/hLAG3` |
| 33055 | `hPD` | `hPD-1/hPD-L1/hMERTK` | `hPD-1/hPD-L1/hMERTK` |
| 32880 | `hPD` | `hPD-1/hPD-L1/hOX40` | `hPD-1/hPD-L1/hOX40` |
| 32839 | `hPD` | `hPD-1/hPD-L1/hPD-L2` | `hPD-1/hPD-L1/hPD-L2` |
| 33044 | `hPD` | `hPD-1/hPD-L1/hTACSTD2` | `hPD-1/hPD-L1/hTACSTD2` |
| 32849 | `hPD` | `hPD-1/hPD-L1/hTIGIT` | `hPD-1/hPD-L1/hTIGIT` |
| 32851 | `hPD` | `hPD-1/hPD-L1/hTIM3` | `hPD-1/hPD-L1/hTIM3` |
| 32832 | `hPD` | `hPD-1/hPVRIG` | `hPD-1/hPVRIG` |
| 32847 | `hPD` | `hPD-1/hSEMA4D` | `hPD-1/hSEMA4D` |
| 32838 | `hPD` | `hPD-1/hSIGLEC15` | `hPD-1/hSIGLEC15` |
| 33260 | `hPD` | `hPD-1/hSIRPA(2)` | `hPD-1/hSIRPA(2)` |
| 32994 | `hPD` | `hPD-1/hSTING` | `hPD-1/hSTING` |
| 32856 | `hPD` | `hPD-1/hTIGIT` | `hPD-1/hTIGIT` |
| 32848 | `hPD` | `hPD-1/hTIGIT/hTIM3` | `hPD-1/hTIGIT/hTIM3` |
| 32857 | `hPD` | `hPD-1/hTIM3` | `hPD-1/hTIM3` |
| 19100 | `hPD` | `hPD-1/hTL1A(3)` | `hPD-1/hTL1A(3)` |
| 32831 | `hPD` | `hPD-1/hTLR9` | `hPD-1/hTLR9` |
| 33128 | `hPD` | `hPD-1/hVEGFA` | `hPD-1/hVEGFA` |
| 32835 | `hPD` | `hPD-1/hVEGFR2` | `hPD-1/hVEGFR2` |
| 32865 | `hPD` | `hPD-1/hVISTA` | `hPD-1/hVISTA` |
| 32968 | `hPD` | `hPD-L1` | `hPD-L1` |
| 32872 | `hPD` | `hPD-L1(2)/hCCR8` | `hPD-L1(2)/hCCR8` |
| 32988 | `hPD` | `hPD-L1(2)/hCD28` | `hPD-L1(2)/hCD28` |
| 32979 | `hPD` | `hPD-L1(BALB/c)` | `hPD-L1(BALB/c)` |
| 33024 | `hPD` | `hPD-L1(E3-4)` | `hPD-L1(E3-4)` |
| 32971 | `hPD` | `hPD-L1/h4-1BB(2)` | `hPD-L1/h4-1BB(2)` |
| 32699 | `hPD` | `hPD-L1/hCD27(2)` | `hPD-L1/hCD27(2)` |
| 32700 | `hPD` | `hPD-L1/hCD28` | `hPD-L1/hCD28` |
| 32977 | `hPD` | `hPD-L1/hCD40` | `hPD-L1/hCD40` |
| 32972 | `hPD` | `hPD-L1/hCD73(2)` | `hPD-L1/hCD73(2)` |
| 32946 | `hPD` | `hPD-L1/hCTLA-4` | `hPD-L1/hCTLA-4` |
| 32976 | `hPD` | `hPD-L1/hLAG3` | `hPD-L1/hLAG3` |
| 32980 | `hPD` | `hPD-L1/hOX40` | `hPD-L1/hOX40` |
| 32974 | `hPD` | `hPD-L1/hSEMA4D` | `hPD-L1/hSEMA4D` |
| 32969 | `hPD` | `hPD-L1/hSIGLEC15` | `hPD-L1/hSIGLEC15` |
| 32954 | `hPD` | `hPD-L1/hSIRPA(2)` | `hPD-L1/hSIRPA(2)` |
| 32993 | `hPD` | `hPD-L1/hSTING` | `hPD-L1/hSTING` |
| 32975 | `hPD` | `hPD-L1/hTIGIT` | `hPD-L1/hTIGIT` |
| 32973 | `hPD` | `hPD-L1/hTIM3` | `hPD-L1/hTIM3` |
| 18909 | `hPD` | `hPD-L1/hVEGFA` | `hPD-L1/hVEGFA` |
| 32970 | `hPD` | `hPD-L1/hVEGFR2` | `hPD-L1/hVEGFR2` |
| 32864 | `hPD` | `hPD-L1/hVISTA` | `hPD-L1/hVISTA` |
| 33234 | `hPD` | `hPD-L2` | `hPD-L2` |
| 32932 | `hPD` | `hPD-L2(BALB/c)` | `hPD-L2(BALB/c)` |
| 32863 | `hPSGL` | `hPSGL-1` | `hPSGL-1` |
| 32729 | `hPSGL` | `hPSGL-1(2)` | `hPSGL-1(2)` |
| 15124 | `hTFR1(M` | `hTFR1(M-NSG)` | `hTFR1(M-NSG)` |
| 32362 | `hTHPO(M` | `hTHPO(M-NSG)` | `hTHPO(M-NSG)` |
| 32846 | `hTLR8/hPD` | `hTLR8/hPD-1` | `hTLR8/hPD-1` |
| 32883 | `hTNFR2/hPD` | `hTNFR2/hPD-1` | `hTNFR2/hPD-1` |
| 32869 | `hTNFR2/hPD` | `hTNFR2/hPD-1/hPD-L1` | `hTNFR2/hPD-1/hPD-L1` |
| 32417 | `hTROP2/hPD` | `hTROP2/hPD-L1/hCD28` | `hTROP2/hPD-L1/hCD28` |
| 32410 | `hTSLP(M` | `hTSLP(M-NSG)` | `hTSLP(M-NSG)` |
| 18910 | `hVEGFA/hCTLA` | `hVEGFA/hCTLA-4` | `hVEGFA/hCTLA-4` |
| 18918 | `hVEGFA/hPD` | `hVEGFA/hPD-1/hCTLA-4` | `hVEGFA/hPD-1/hCTLA-4` |
| 33124 | `hVEGFA/hPD` | `hVEGFA/hPD-1/hPD-L1` | `hVEGFA/hPD-1/hPD-L1` |
| 18795 | `hVEGFA/hPD` | `hVEGFA/hPD-1/hPD-L1/hHER2` | `hVEGFA/hPD-1/hPD-L1/hHER2` |
