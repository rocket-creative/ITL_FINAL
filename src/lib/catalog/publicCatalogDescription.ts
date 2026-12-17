/** Suppress incorrect supplier attribution in the public web/API view only. */
export function publicCatalogDescription(geneName: string | null | undefined, description: string | null | undefined): string {
  const copy = description ?? '';
  if (!/^huHSC$/i.test(geneName?.trim() ?? '')) return copy;

  // Omit the whole affected paragraph: subsequent sentences can refer back to
  // the same incorrectly attributed work. Leave other catalog entries intact.
  return copy.split(/\r?\n\s*\r?\n/)
    .filter((paragraph) => !/\bi[.\s]*t[.\s]*l\.?\s+constructed\b/i.test(paragraph))
    .join('\n\n')
    .trim();
}
