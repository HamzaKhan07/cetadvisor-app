import { CollegeCutoff } from '../../core/college-api.models';

export interface PreferenceRow extends CollegeCutoff {
  /** 1-based position in the API response — the order to fill the CAP form in. */
  prefNo: number;
  /** Short form of `status` for the tag, e.g. "Autonomous". */
  statusLabel: string;
  /** `quota` in title case for the tag, e.g. "State". */
  quotaLabel: string;
  /** Percentage points the student is above the cutoff. */
  margin: number;
  /** 0–100, see {@link matchScore}. */
  matchScore: number;
  matchLevel: MatchLevel;
}

export function toPreferenceRow(college: CollegeCutoff, index: number, perc: number): PreferenceRow {
  const score = matchScore(perc, college.cutoff);
  return {
    ...college,
    prefNo: index + 1,
    statusLabel: titleCase(shortStatus(college.status)),
    quotaLabel: titleCase(college.quota),
    margin: Math.max(0, perc - college.cutoff),
    matchScore: score,
    matchLevel: matchLevel(score)
  };
}

export type MatchLevel = 'high' | 'medium' | 'low';

/** Added to both sides of the rank ratio, in % of candidates. See {@link matchScore}. */
const RANK_SOFTENING = 1;
/** Every listed college is within reach, so no score goes below this. */
const MIN_MATCH_SCORE = 15;
/** How fast the score falls as the rank ratio grows (larger = faster). */
const MATCH_DECAY = 0.6;

/**
 * How well a college fits the student's marks: 100 when its cutoff equals their
 * percentage (the best college they can make it into), falling as the cutoff drops.
 *
 * Compares ranks rather than raw percentages. "Top x%" (100 − percentile) is
 * proportional to merit rank, and near the top a small percentile gap is thousands of
 * ranks: 98.99 vs 96.26 is only 2.7 points, yet a very different level of college.
 *
 * A pure rank ratio breaks down for toppers, though: at 99.99 (top 0.01%, rank ~25) a
 * 99.71 college (rank ~725) is "29×" away, although both are in the top 0.3%. So
 * {@link RANK_SOFTENING} (1% of candidates) is added to both sides, which only matters
 * when the student's own top-% is tiny.
 *
 * The score decays with that ratio toward {@link MIN_MATCH_SCORE} without reaching it, so
 * even far-below-level colleges keep their order instead of all bottoming out:
 * 99.99 vs 99.71 → 88, 98.99 vs 97.79 → 79, 98.99 vs 90 → 46, 98.99 vs 78.61 → 35,
 * 98.99 vs 4.14 → 23, 92.89 vs 85 → 72.
 */
export function matchScore(perc: number, cutoff: number): number {
  const studentTop = Math.max(100 - perc, 0);
  const collegeTop = Math.max(100 - cutoff, studentTop);
  const ratio = (collegeTop + RANK_SOFTENING) / (studentTop + RANK_SOFTENING);
  const score = MIN_MATCH_SCORE + (100 - MIN_MATCH_SCORE) * Math.pow(ratio, -MATCH_DECAY);
  return Math.round(Math.min(100, Math.max(MIN_MATCH_SCORE, score)) * 10) / 10;
}

/** Strong (≥ 75): close to the best the marks can get. Fair (50–75). Weak (< 50): marks are under-used. */
export function matchLevel(score: number): MatchLevel {
  if (score >= 75) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

/**
 * Short tag for a college status. Statuses look like "<type> Home University : <university>",
 * e.g. "Un-Aided Autonomous Home University : Autonomous Institute" → "Autonomous",
 * "Government Home University : Mumbai University" → "Government".
 */
export function shortStatus(status: string | null | undefined): string | null | undefined {
  if (status == null) return status;
  if (/deemed/i.test(status)) return 'Deemed University';
  if (/autonomous/i.test(status)) return 'Autonomous';
  const type = status.split(/\s+Home University/i)[0].trim();
  return type || status;
}

/**
 * "STATE" → "State", "un-aided" → "Un-Aided". Capitalizes each word, including after "-", "/" and "(".
 * Returns "NA" for a missing value.
 */
export function titleCase(value: string | null | undefined): string {
  if (value == null) return 'NA';
  return value
    .toLowerCase()
    .replace(/(^|[\s\-/(])([a-z])/g, (_, boundary: string, letter: string) => boundary + letter.toUpperCase());
}
