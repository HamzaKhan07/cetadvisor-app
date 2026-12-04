import { Component, DestroyRef, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import { CollegeDetails, CollegeName } from '../../core/college-api.models';
import { CollegeApiService } from '../../core/college-api.service';
import {
  AdmissionResult,
  BranchResult,
  betterBranch,
  categoriesForCourse,
  chanceVerdict,
  predictAdmission
} from './admission-chances.model';
import { BranchBar } from './branch-bars/branch-bars.component';
import { DistanceRow } from './distance-chart/distance-chart.component';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

interface CourseOption {
  choiceCode: string;
  courseName: string;
}

/** Bar charts start at the multiple of 10 at least 5 points below `lowest` (98.4 → 90), never below 0. */
function scaleFloor(lowest: number): number {
  return Math.max(0, Math.floor((lowest - 5) / 10) * 10);
}

const MOBILE_QUERY = '(max-width: 767px)';
const DESKTOP_QUERY = '(min-width: 1024px)';

@Component({
  selector: 'app-admission-chances',
  templateUrl: './admission-chances.component.html',
  styleUrl: './admission-chances.component.scss'
})
export class AdmissionChancesComponent implements OnInit {
  private readonly api = inject(CollegeApiService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('resultsPanel') private resultsPanel?: ElementRef<HTMLElement>;

  readonly form = this.fb.group({
    college: this.fb.control<CollegeName | null>(null, Validators.required),
    choiceCode: ['', Validators.required],
    perc: this.fb.control<number | null>(98.99, [Validators.required, Validators.min(0), Validators.max(100)]),
    category: ['', Validators.required]
  });

  colleges: CollegeName[] = [];
  collegesState: LoadState = 'idle';

  /** Details of the selected college, kept so every card can be computed locally. */
  details: CollegeDetails | null = null;
  detailsState: LoadState = 'idle';
  courseOptions: CourseOption[] = [];
  categoryOptions: string[] = [];

  result: AdmissionResult | null = null;
  chanceBars: BranchBar[] = [];
  cutoffBars: BranchBar[] = [];
  distanceRows: DistanceRow[] = [];
  /** Where the Branch-wise Cutoffs bars start. */
  cutoffScaleMin = 0;

  /** Which panel is visible on phones; tablet and desktop always show both. */
  mobileView: 'form' | 'results' = 'form';

  private detailsRequest?: Subscription;

  ngOnInit(): void {
    this.loadColleges();

    const { college, choiceCode } = this.form.controls;
    college.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => this.onCollegeChange(value));
    choiceCode.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(code => this.onCourseChange(code));
  }

  loadColleges(): void {
    this.collegesState = 'loading';
    this.api
      .getCollegeNames()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: colleges => {
          this.colleges = colleges;
          this.collegesState = 'success';
        },
        error: () => (this.collegesState = 'error')
      });
  }

  retryDetails(): void {
    this.onCollegeChange(this.form.controls.college.value);
  }

  isInvalid(key: 'college' | 'choiceCode' | 'perc' | 'category'): boolean {
    const control = this.form.controls[key];
    return control.invalid && (control.touched || control.dirty);
  }

  get coursePlaceholder(): string {
    if (!this.form.controls.college.value) return 'Select a college first';
    return this.detailsState === 'loading' ? 'Loading courses…' : 'Select course';
  }

  get categoryPlaceholder(): string {
    return this.form.controls.choiceCode.value ? 'Select caste' : 'Select a course first';
  }

  predict(): void {
    if (this.form.invalid || !this.details) {
      this.form.markAllAsTouched();
      return;
    }

    const { choiceCode, perc, category } = this.form.getRawValue();
    this.result = predictAdmission({ college: this.details, choiceCode, perc: Number(perc), category });
    if (!this.result) return;

    const { branches } = this.result;
    this.chanceBars = branches.map(b => ({
      label: b.courseName,
      fill: b.chance,
      value: `${b.chance}%`,
      tone: b.level,
      highlight: b.isSelected
    }));
    // Cutoffs cluster near the top (e.g. all 98–100), so bars start below the lowest one.
    this.cutoffScaleMin = scaleFloor(Math.min(...branches.map(b => b.cutoff)));
    const range = 100 - this.cutoffScaleMin;
    this.cutoffBars = branches.map(b => ({
      label: b.courseName,
      fill: ((b.cutoff - this.cutoffScaleMin) / range) * 100,
      value: `${b.cutoff.toFixed(2)}%`,
      tone: 'cutoff',
      highlight: b.isSelected
    }));
    this.distanceRows = branches.map(b => ({ label: b.courseName, distance: b.distance, highlight: b.isSelected }));
    this.revealResults();
  }

  get verdict(): string {
    return this.result ? chanceVerdict(this.result.selected) : '';
  }

  /** Another branch at this college with better odds, if any. */
  get better(): BranchResult | null {
    return this.result ? betterBranch(this.result) : null;
  }

  readonly abs = Math.abs;

  /** Branches whose cutoff the student's marks meet or beat. */
  get branchesAbove(): number {
    return this.result?.branches.filter(b => b.distance >= 0).length ?? 0;
  }

  /** Bars in the chance card start here so close percentiles still show a visible gap. */
  get barScaleMin(): number {
    if (!this.result) return 0;
    return scaleFloor(Math.min(this.result.criteria.perc, this.result.selected.cutoff));
  }

  showForm(): void {
    this.mobileView = 'form';
    window.scrollTo({ top: 0 });
  }

  private onCollegeChange(college: CollegeName | null): void {
    this.detailsRequest?.unsubscribe();
    this.details = null;
    this.courseOptions = [];
    this.form.patchValue({ choiceCode: '', category: '' }, { emitEvent: false });
    this.categoryOptions = [];

    if (!college) {
      this.detailsState = 'idle';
      return;
    }

    this.detailsState = 'loading';
    this.detailsRequest = this.api
      .getCollegeDetails(college)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: details => {
          this.details = details;
          this.courseOptions = details.courses.map(c => ({ choiceCode: c.choiceCode, courseName: c.courseName }));
          this.detailsState = 'success';
        },
        error: () => (this.detailsState = 'error')
      });
  }

  private onCourseChange(choiceCode: string): void {
    const course = this.details?.courses.find(c => c.choiceCode === choiceCode);
    this.categoryOptions = course ? categoriesForCourse(course) : [];
    const { category } = this.form.controls;
    if (category.value && !this.categoryOptions.includes(category.value)) category.setValue('');
  }

  /** Desktop shows results side by side; tablet scrolls down to them; phones swap panels. */
  private revealResults(): void {
    this.mobileView = 'results';
    if (window.matchMedia(DESKTOP_QUERY).matches) return;

    if (window.matchMedia(MOBILE_QUERY).matches) {
      window.scrollTo({ top: 0 });
    } else {
      setTimeout(() => this.resultsPanel?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
}
