import { matchLevel, matchScore, shortStatus, titleCase, toPreferenceRow } from './preference-list.model';

describe('preference-list model', () => {
  it('scores 100 when the cutoff equals the percentage and less as the cutoff drops', () => {
    expect(matchScore(98.99, 98.99)).toBe(100);
    expect(matchScore(98.99, 97.79)).toBe(79.2);
    expect(matchScore(98.99, 90)).toBe(45.7);
    expect(matchScore(92.89, 85)).toBe(71.5);
  });

  it('does not collapse for toppers, where tiny rank gaps look like huge ratios', () => {
    expect(matchScore(99.99, 99.71)).toBe(88.4);
    expect(matchScore(99.99, 99.08)).toBe(72.8);
    expect(matchScore(99.99, 97.28)).toBe(53.9);
  });

  it('never drops below 15, and keeps far-below colleges in order', () => {
    const scores = [81.2, 78.61, 73.44, 50, 4.14, 0].map(cutoff => matchScore(98.99, cutoff));
    expect(scores).toEqual([36.5, 35, 32.7, 27.2, 23.3, 23.1]);
    for (const score of scores) expect(score).toBeGreaterThanOrEqual(15);
    expect(matchScore(99.99, 0)).toBeGreaterThanOrEqual(15);
  });

  it('caps the score at 100', () => {
    expect(matchScore(90, 95)).toBe(100);
    expect(matchScore(100, 100)).toBe(100);
  });

  it('maps scores to levels', () => {
    expect(matchLevel(75)).toBe('high');
    expect(matchLevel(74.9)).toBe('medium');
    expect(matchLevel(50)).toBe('medium');
    expect(matchLevel(49.9)).toBe('low');
  });

  it('shortens college statuses to a tag', () => {
    expect(shortStatus('Un-Aided Autonomous Home University : Autonomous Institute')).toBe('Autonomous');
    expect(shortStatus('Deemed University Autonomous Home University : Deemed to be University')).toBe('Deemed University');
    expect(shortStatus('Government Home University : Mumbai University')).toBe('Government');
    expect(shortStatus('University Managed (Un-Aided)')).toBe('University Managed (Un-Aided)');
  });

  it('title-cases tag labels', () => {
    expect(titleCase('STATE')).toBe('State');
    expect(titleCase('AUTONOMOUS')).toBe('Autonomous');
    expect(titleCase('Un-Aided Linguistic Minority - Hindi')).toBe('Un-Aided Linguistic Minority - Hindi');
    expect(titleCase('UNIVERSITY MANAGED (UN-AIDED)')).toBe('University Managed (Un-Aided)');
  });

  it('shows NA for a missing quota or status', () => {
    expect(titleCase(null)).toBe('NA');
    expect(titleCase(undefined)).toBe('NA');
    expect(titleCase(shortStatus(null))).toBe('NA');
  });

  it('numbers rows in API order', () => {
    const college = {
      collegeId: '06271',
      collegeName: 'Pune Institute of Computer Technology',
      status: 'Un-Aided Autonomous Home University : Autonomous Institute',
      place: 'Pune',
      course: 'Computer Engineering',
      choiceCode: '0627124510',
      category: 'GOPENS',
      cutoff: 91.21,
      meritRank: 791,
      normalizedCategory: 'OPEN',
      gender: 'GENERAL',
      quota: 'STATE'
    };
    const row = toPreferenceRow(college, 2, 92.89);
    expect(row.prefNo).toBe(3);
    expect(row.margin).toBeCloseTo(1.68, 2);
    expect(row.statusLabel).toBe('Autonomous');
  });
});
