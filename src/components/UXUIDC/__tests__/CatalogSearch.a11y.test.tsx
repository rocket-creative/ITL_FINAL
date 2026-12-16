import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CatalogSearch } from '../CatalogSearch';

/**
 * The catalog search input had no accessible name, so screen readers could
 * announce it as an unlabeled field. It must have a visible <label> tied to
 * the input by a unique id, with the placeholder kept only as a hint.
 */
function render(ui: React.ReactElement) {
  return renderToStaticMarkup(ui);
}

function inputIds(html: string) {
  return [...html.matchAll(/<input[^>]*\bid="([^"]+)"[^>]*type="search"/g)].map((m) => m[1]);
}

describe('CatalogSearch accessible name', () => {
  for (const compact of [false, true]) {
    it(`labels the search input (compact=${compact})`, () => {
      const html = render(<CatalogSearch compact={compact} />);
      const [id] = inputIds(html);
      expect(id).toBeTruthy();
      const label = html.match(new RegExp(`<label[^>]*for="${id}"[^>]*>([^<]*)</label>`));
      expect(label?.[1]).toBe('Search mouse models');
      // Placeholder remains a hint, not the name.
      expect(html).toContain('placeholder="Search by gene name, model type, or catalog number..."');
      // Search landmark wraps the field.
      expect(html).toMatch(/<form role="search"/);
    });
  }

  it('gives each instance a unique input id', () => {
    const html = render(
      <>
        <CatalogSearch />
        <CatalogSearch compact />
      </>
    );
    const ids = inputIds(html);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('hides decorative icons from assistive technology', () => {
    const html = render(<CatalogSearch />);
    const svgs = html.match(/<svg[^>]*>/g) ?? [];
    expect(svgs.length).toBeGreaterThan(0);
    for (const svg of svgs) expect(svg).toContain('aria-hidden="true"');
  });
});
