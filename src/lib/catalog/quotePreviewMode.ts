/** Never enable lead-submission or tracking through a local routing preview. */
export function isCatalogQuotePreviewEnabled(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.ITL_CATALOG_QUOTE_PREVIEW === '1';
}
