import { CategoryCutoff, CollegeDetails, CourseDetails } from '../../core/college-api.models';
import { ChanceLevel, chanceLevel } from '../../shared/chance-card/chance-card.component';

/** Added to both sides when comparing "top x%" values; same idea as the Preference List match score. */
const RANK_SOFTENING = 1;
/** Chance exactly at the cutoff; anything at or above it scores at least this. */
const AT_CUTOFF_CHANCE = 90;
/** Highest chance just below the cutoff. */
const BELOW_CUTOFF_MAX = 89;
/** How quickly the chance climbs above the cutoff (larger = slower). */
const ABOVE_SPREAD = 0.3;
/** How quickly the chance falls below the cutoff (larger = slower). */
const BELOW_SPREAD = 0.25;

export interface AdmissionCriteria {
  college: CollegeDetails;
  choiceCode: string;
  perc: number;
  /** `originalCategory`, e.g. "GOPENS". */
  category: string;
}

export interface BranchResult {
  courseName: string;
  choiceCode: string;
  cutoff: number;
  chance: number;
  level: ChanceLevel;
  /** Student's percentage minus the cutoff; positive = above it. */
  distance: number;
  /** Merit rank of the last student admitted at that cutoff. */
  meritRank: number;
  /** CAP round the cutoff comes from, e.g. "Stage-I". */
  round: string;
  isSelected: boolean;
}

export interface AdmissionResult {
  criteria: AdmissionCriteria;
  /** The selected branch. */
  selected: BranchResult;
  /** Every branch that has a cutoff for the category, in the college's course order. */
  branches: BranchResult[];
  /** Branches with no cutoff published for the category. */
  unavailable: string[];
}

/**
 * Chance (1–99%) of getting a seat with `perc` where the last closing cutoff was `cutoff`.
 *
 * The margin is measured in ranks, not raw percentages, since near the top a small
 * percentage gap is thousands of ranks. ("Top x%" = 100 − percentile is proportional to
 * merit rank; softened so toppers' tiny ranks don't blow up the ratio.)
 *
 * - At or above the cutoff: at least 90%, rising toward 99% with the margin
 *   (98.99 vs 98.62 → 94%, vs 97.29 → 98%).
 * - Below it: at most 89%, falling away as the gap grows, since cutoffs only sometimes
 *   drop that far (98.99 vs 99.40 → 36%, vs 99.90 → 8%).
 *
 * It never says 0 or 100: a past cutoff can't guarantee or rule out a seat.
 */
export function admissionChance(perc: number, cutoff: number): number {
  const studentTop = Math.max(100 - perc, 0);
  const collegeTop = Math.max(100 - cutoff, 0);
  const margin = Math.log((collegeTop + RANK_SOFTENING) / (studentTop + RANK_SOFTENING));
  const chance =
    margin >= 0
      ? AT_CUTOFF_CHANCE + (99 - AT_CUTOFF_CHANCE) * (1 - Math.exp(-margin / ABOVE_SPREAD))
      : BELOW_CUTOFF_MAX * Math.exp(margin / BELOW_SPREAD);
  return Math.round(Math.min(99, Math.max(1, chance)));
}

/** Castes (`originalCategory`) with a cutoff for this course, in the order the API lists them. */
export function categoriesForCourse(course: CourseDetails): string[] {
  const seen = new Set<string>();
  for (const round of course.cutoffs) {
    for (const entry of round.categories) {
      if (entry.originalCategory) seen.add(entry.originalCategory);
    }
  }
  return [...seen];
}

/**
 * The course's cutoff for a category. When several CAP rounds are listed, the last one wins:
 * the latest round's closing cutoff is the one a seat was finally decided on.
 */
export function courseCutoff(course: CourseDetails, category: string): (CategoryCutoff & { round: string }) | null {
  for (let i = course.cutoffs.length - 1; i >= 0; i--) {
    const entry = course.cutoffs[i].categories.find(c => c.originalCategory === category);
    if (entry) return { ...entry, round: course.cutoffs[i].round };
  }
  return null;
}

export function predictAdmission(criteria: AdmissionCriteria): AdmissionResult | null {
  const branches: BranchResult[] = [];
  const unavailable: string[] = [];

  for (const course of criteria.college.courses) {
    const entry = courseCutoff(course, criteria.category);
    if (!entry) {
      unavailable.push(course.courseName);
      continue;
    }
    const chance = admissionChance(criteria.perc, entry.cutoff);
    branches.push({
      courseName: course.courseName,
      choiceCode: course.choiceCode,
      cutoff: entry.cutoff,
      chance,
      level: chanceLevel(chance),
      distance: criteria.perc - entry.cutoff,
      meritRank: entry.meritRank,
      round: entry.round,
      isSelected: course.choiceCode === criteria.choiceCode
    });
  }

  const selected = branches.find(b => b.isSelected);
  return selected ? { criteria, selected, branches, unavailable } : null;
}

/** One-line, plain-language reading of a branch's chance, for the chance card. */
export function chanceVerdict(branch: BranchResult): string {
  const points = Math.abs(branch.distance).toFixed(2);
  if (branch.distance >= 0) {
    return `You're ${points} points above the last ${branch.round} closing cutoff. A seat in this branch looks likely.`;
  }
  const position = `You're ${points} points below the last ${branch.round} closing cutoff.`;
  return branch.level === 'low'
    ? `${position} A seat here is unlikely unless cutoffs drop noticeably.`
    : `${position} It's possible if cutoffs drop this year, but keep strong backups.`;
}

/** The other branch with the best chance, if it beats the selected one. */
export function betterBranch(result: AdmissionResult): BranchResult | null {
  const others = result.branches.filter(b => !b.isSelected && b.chance > result.selected.chance);
  return others.reduce<BranchResult | null>((best, b) => (!best || b.chance > best.chance ? b : best), null);
}
