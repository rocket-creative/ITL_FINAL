import { describe, expect, it } from 'vitest';
import { catalogTargetIntent, catalogTargetScore } from '../catalogTargetMatch';
import { parseQuery } from '../parseQuery';

const genes = ['Cdk3', 'Sox2', 'Trex1'];
const row = (gene_name: string, model_abbreviation: string, model_type: string, category: string) =>
  ({ gene_name, model_abbreviation, model_type, category });

describe('targeted catalog search', () => {
  it.each(['humanize sox2', 'humanized Sox2', 'Sox2 humanization'])('recognizes %s', q => {
    expect(catalogTargetIntent(parseQuery(q, genes))).toEqual({ gene: 'Sox2', intent: 'humanized' });
  });

  it.each(['Sox2 overexpression', 'Sox2 overexpressed', 'over-expressing Sox2'])('recognizes %s', q => {
    expect(catalogTargetIntent(parseQuery(q, genes))).toEqual({ gene: 'Sox2', intent: 'overexpression' });
  });

  it('prioritizes a direct match and also finds an exact model-name token on a different stored gene', () => {
    expect(catalogTargetIntent(parseQuery('cdk3', genes))).toEqual({ gene: 'Cdk3', intent: 'gene' });
    expect(catalogTargetScore(row('Cdk3', 'Cdk3-example', 'Knockin', 'Other'), 'Cdk3', 'gene')).toBe(4);
    expect(catalogTargetScore(row('R26', 'R26-example-CDK3', 'Knockin', 'Other'), 'Cdk3', 'gene')).toBe(1);
    expect(catalogTargetScore(row('hCDK3', 'hCDK3', 'Humanized', 'Other'), 'Cdk3', 'gene')).toBe(3);
    expect(catalogTargetScore(row('Qsox2', 'Qsox2-Example', 'Knockin', 'Other'), 'Sox2', 'gene')).toBe(0);
  });

  it('requires explicit category evidence before labelling an overexpression result', () => {
    expect(catalogTargetScore(row('R26', 'R26-SOX2-example', 'Knockin', 'Other, Overexpression'), 'Sox2', 'overexpression')).toBe(1);
    expect(catalogTargetScore(row('R26', 'R26-CDK3-example', 'Knockin', 'Other'), 'Cdk3', 'overexpression')).toBe(0);
    expect(catalogTargetScore(row('R26', 'R26-SOX2-example', 'Transgenic', 'Other'), 'Sox2', 'overexpression')).toBe(0);
  });

  it('matches both dedicated and tagged Humanized records without conflating generic knockins', () => {
    expect(catalogTargetScore(row('R26', 'R26-hSOX2-example', 'Knockin', 'Target-Humanized, Overexpression'), 'Sox2', 'humanized')).toBe(2);
    expect(catalogTargetScore(row('hCDK3', 'hCDK3', 'Humanized', 'Other'), 'Cdk3', 'humanized')).toBe(3);
    expect(catalogTargetScore(row('Sox2', 'Sox2', 'Knockin', 'Other'), 'Sox2', 'humanized')).toBe(0);
  });

  it.each(['KI 263582', 'Trex1 knockout', 'transgenic Sox2', 'Sox2 Cdk3'])('keeps existing routing for %s', q => {
    expect(catalogTargetIntent(parseQuery(q, genes))).toBeNull();
  });
});
