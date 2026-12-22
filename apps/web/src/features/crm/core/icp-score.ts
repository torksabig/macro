/** Panmentis' editable starting weights for company ICP fit. */
export const DEFAULT_ICP_WEIGHTS = {
  industry: 25,
  size: 20,
  geography: 15,
  softwareFit: 15,
  painFit: 15,
  buyingSignal: 10,
} as const;

export type IcpDimension = keyof typeof DEFAULT_ICP_WEIGHTS;
export type IcpWeights = Record<IcpDimension, number>;
export type IcpRatings = Partial<Record<IcpDimension, number>>;
export type IcpBand = 'low' | 'monitor' | 'good' | 'strong';

export type IcpScore = {
  score: number | null;
  coverage: number;
  points: Partial<Record<IcpDimension, number>>;
  band: IcpBand | null;
};

/**
 * Scores known dimensions and reports how much of the rubric is populated.
 * Missing ratings are excluded from the score denominator and reduce coverage.
 */
export function scoreIcpFit(
  ratings: IcpRatings,
  weights: IcpWeights = DEFAULT_ICP_WEIGHTS
): IcpScore {
  const dimensions = Object.keys(DEFAULT_ICP_WEIGHTS) as IcpDimension[];
  const weightKeys = Object.keys(weights);
  if (
    weightKeys.length !== dimensions.length ||
    dimensions.some((dimension) => !Object.hasOwn(weights, dimension)) ||
    weightKeys.some((key) => !dimensions.includes(key as IcpDimension))
  ) {
    throw new Error('ICP weights must define every dimension exactly once');
  }

  const weightTotal = dimensions.reduce((total, dimension) => {
    const weight = weights[dimension];
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(
        `ICP weight for ${dimension} must be positive and finite`
      );
    }
    return total + weight;
  }, 0);
  if (Math.abs(weightTotal - 100) > 1e-8) {
    throw new Error('ICP weights must total 100');
  }

  const points: Partial<Record<IcpDimension, number>> = {};
  let ratedWeight = 0;
  let awardedPoints = 0;
  for (const dimension of dimensions) {
    const rating = ratings[dimension];
    if (rating === undefined) continue;
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      throw new Error(`ICP rating for ${dimension} must be between 0 and 5`);
    }
    const dimensionPoints = (rating / 5) * weights[dimension];
    points[dimension] = dimensionPoints;
    ratedWeight += weights[dimension];
    awardedPoints += dimensionPoints;
  }

  if (ratedWeight === 0) {
    return { score: null, coverage: 0, points, band: null };
  }

  const score = Math.round((awardedPoints / ratedWeight) * 100);
  const band: IcpBand =
    score >= 80
      ? 'strong'
      : score >= 60
        ? 'good'
        : score >= 40
          ? 'monitor'
          : 'low';
  return { score, coverage: ratedWeight / 100, points, band };
}
