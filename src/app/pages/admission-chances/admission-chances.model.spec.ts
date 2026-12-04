import { CollegeDetails } from '../../core/college-api.models';
import {
  admissionChance,
  betterBranch,
  categoriesForCourse,
  chanceVerdict,
  courseCutoff,
  predictAdmission
} from './admission-chances.model';

const entry = (originalCategory: string, cutoff: number) => ({
  category: originalCategory,
  originalCategory,
  cutoff,
  meritRank: 0,
  normalizedCategory: 'OPEN',
  gender: 'GENERAL',
  quota: 'STATE'
});

const college: CollegeDetails = {
  collegeId: '16006',
  collegeName: 'COEP Technological University',
  status: 'University Autonomous Home University : Autonomous Institute',
  place: 'Pune',
  courses: [
    {
      courseName: 'Civil Engineering',
      choiceCode: '1600619110',
      cutoffs: [{ round: 'Stage-I', categories: [entry('GOPENS', 98.62), entry('GSCS', 95.62)] }]
    },
    {
      courseName: 'Computer Science and Engineering',
      choiceCode: '1600624210',
      cutoffs: [
        { round: 'Stage-I', categories: [entry('GOPENS', 99.9), entry('GSCS', 98.92)] },
        { round: 'Stage-II', categories: [entry('GOPENS', 99.8)] }
      ]
    },
    {
      courseName: 'Metallurgy',
      choiceCode: '1600669410',
      cutoffs: [{ round: 'Stage-I', categories: [entry('GSCS', 90)] }]
    }
  ]
};

describe('admission-chances model', () => {
  it('gives 90% or more at or above the cutoff, rising with the margin', () => {
    expect(admissionChance(98.99, 98.99)).toBe(90);
    expect(admissionChance(98.99, 98.62)).toBe(94);
    expect(admissionChance(98.99, 97.29)).toBe(98);
    for (const [perc, cutoff] of [[99.99, 99.99], [92.89, 92.54], [75, 74.99], [40, 10]]) {
      expect(admissionChance(perc, cutoff)).toBeGreaterThan(89);
    }
  });

  it('stays at 89% or less below the cutoff, falling with the gap', () => {
    expect(admissionChance(98.99, 99)).toBe(87);
    expect(admissionChance(98.99, 99.4)).toBe(36);
    expect(admissionChance(98.99, 99.9)).toBe(8);
    expect(admissionChance(98.99, 98.995)).toBeLessThanOrEqual(89);
  });

  it('never reports 0% or 100%', () => {
    expect(admissionChance(99.99, 40)).toBe(99);
    expect(admissionChance(40, 99.99)).toBe(1);
  });

  it('lists the castes of a course across rounds without duplicates', () => {
    expect(categoriesForCourse(college.courses[1])).toEqual(['GOPENS', 'GSCS']);
  });

  it('uses the latest round when a category appears in several', () => {
    expect(courseCutoff(college.courses[1], 'GOPENS')?.cutoff).toBe(99.8);
    expect(courseCutoff(college.courses[1], 'GSCS')?.cutoff).toBe(98.92);
    expect(courseCutoff(college.courses[0], 'TFWS')).toBeNull();
  });

  it('compares every branch and lists the ones without the caste', () => {
    const result = predictAdmission({ college, choiceCode: '1600619110', perc: 98.99, category: 'GOPENS' });
    expect(result?.selected.courseName).toBe('Civil Engineering');
    expect(result?.branches.map(b => b.courseName)).toEqual(['Civil Engineering', 'Computer Science and Engineering']);
    expect(result?.unavailable).toEqual(['Metallurgy']);
    expect(result?.branches[0].distance).toBeCloseTo(0.37, 2);
  });

  it('explains the chance and points to a branch with better odds', () => {
    const result = predictAdmission({ college, choiceCode: '1600624210', perc: 98.99, category: 'GOPENS' })!;
    expect(chanceVerdict(result.selected)).toBe(
      "You're 0.81 points below the last Stage-II closing cutoff. A seat here is unlikely unless cutoffs drop noticeably."
    );
    expect(result.selected.round).toBe('Stage-II');
    expect(betterBranch(result)?.courseName).toBe('Civil Engineering');

    const civil = predictAdmission({ college, choiceCode: '1600619110', perc: 98.99, category: 'GOPENS' })!;
    expect(betterBranch(civil)).toBeNull();
  });
});
