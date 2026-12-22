import { describe, expect, it } from 'vitest';
import { DEFAULT_ICP_WEIGHTS, scoreIcpFit } from './icp-score';

describe('scoreIcpFit', () => {
  it('scores a complete strong fit', () => {
    const result = scoreIcpFit({
      industry: 5,
      size: 5,
      geography: 5,
      softwareFit: 5,
      painFit: 5,
      buyingSignal: 5,
    });
    expect(result).toEqual({
      score: 100,
      coverage: 1,
      points: {
        industry: 25,
        size: 20,
        geography: 15,
        softwareFit: 15,
        painFit: 15,
        buyingSignal: 10,
      },
      band: 'strong',
    });
  });

  it('normalizes known dimensions and reports partial coverage', () => {
    expect(scoreIcpFit({ industry: 5 })).toEqual({
      score: 100,
      coverage: 0.25,
      points: { industry: 25 },
      band: 'strong',
    });
    expect(scoreIcpFit({ industry: 0, size: 0 }).score).toBe(0);
  });

  it('returns an empty result when all ratings are unknown', () => {
    expect(scoreIcpFit({})).toEqual({
      score: null,
      coverage: 0,
      points: {},
      band: null,
    });
  });

  it('accepts a complete editable weight set', () => {
    const weights = { ...DEFAULT_ICP_WEIGHTS, industry: 40, size: 5 };
    expect(scoreIcpFit({ industry: 5, size: 0 }, weights)).toEqual({
      score: 89,
      coverage: 0.45,
      points: { industry: 40, size: 0 },
      band: 'strong',
    });
  });

  it.each([-0.1, 5.1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid rating %s',
    (rating) => {
      expect(() => scoreIcpFit({ industry: rating })).toThrow();
    }
  );

  it('rejects weights that do not total 100 or omit dimensions', () => {
    expect(() =>
      scoreIcpFit({ industry: 5 }, { ...DEFAULT_ICP_WEIGHTS, industry: 24 })
    ).toThrow('total 100');
    expect(() =>
      scoreIcpFit({ industry: 5 }, { industry: 100 } as never)
    ).toThrow('every dimension');
  });
});
