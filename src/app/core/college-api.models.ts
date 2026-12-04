/** Envelope every endpoint on the CutoffIQ API responds with. */
export interface ApiResponse<T> {
  status: string;
  data: T[];
}

export interface CollegeListRequest {
  perc: number;
  courseName: string;
  place: string;
  normalizedCategory: string;
  gender: string;
  quota: string;
  status: string;
}

/** One college/branch/category cutoff row from `getCollegeListFromPerc`. */
export interface CollegeCutoff {
  collegeId: string;
  collegeName: string;
  status: string;
  place: string;
  course: string;
  choiceCode: string;
  category: string;
  cutoff: number;
  meritRank: number;
  normalizedCategory: string;
  gender: string;
  quota: string;
}

/** Entry from `getCollegeNames`. Names are not unique (e.g. several "Government College of Engineering"). */
export interface CollegeName {
  collegeId: string;
  collegeName: string;
}

/** Full cutoff data for one college, from `getCollegeDetailsFromNameAndId`. */
export interface CollegeDetails {
  collegeId: string;
  collegeName: string;
  status: string;
  place: string;
  courses: CourseDetails[];
}

export interface CourseDetails {
  courseName: string;
  choiceCode: string;
  cutoffs: CutoffRound[];
}

/** One CAP round, e.g. "Stage-I". */
export interface CutoffRound {
  round: string;
  categories: CategoryCutoff[];
}

export interface CategoryCutoff {
  category: string;
  /** Category code as published, e.g. "GOPENS"; what the Caste dropdown shows. */
  originalCategory: string;
  cutoff: number;
  meritRank: number;
  normalizedCategory: string;
  gender: string | null;
  quota: string | null;
}

/** One admission year's published cutoff PDFs, from `prevCutoffs/getPrevCutoffs`. */
export interface PastCutoffYear {
  /** e.g. "2025-26". */
  year: string;
  capRounds: CapRoundLink[];
}

export interface CapRoundLink {
  /** e.g. "CAP-1". */
  roundNo: string;
  /** URL of the official cutoff PDF. */
  link: string;
}
