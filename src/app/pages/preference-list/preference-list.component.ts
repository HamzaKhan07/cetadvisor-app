import { Component, DestroyRef, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { CollegeListRequest } from '../../core/college-api.models';
import { CollegeApiService } from '../../core/college-api.service';
import { PreferenceRow, toPreferenceRow } from './preference-list.model';

type LoadState = 'idle' | 'loading' | 'success' | 'error';
type SelectKey = 'courseName' | 'place' | 'normalizedCategory' | 'gender' | 'quota' | 'status';

interface SelectField {
  key: SelectKey;
  label: string;
  /** Shown as a disabled first option until the user picks a value. */
  placeholder?: string;
}

const ALL_STATUSES = 'All';
/** Not returned by the API; asks the backend for both HOME and STATE quota seats. */
const HOME_OR_STATE_QUOTA = 'HOME/STATE';
const MOBILE_QUERY = '(max-width: 767px)';
const DESKTOP_QUERY = '(min-width: 1024px)';

@Component({
  selector: 'app-preference-list',
  templateUrl: './preference-list.component.html',
  styleUrl: './preference-list.component.scss'
})
export class PreferenceListComponent implements OnInit {
  private readonly api = inject(CollegeApiService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('resultsPanel') private resultsPanel?: ElementRef<HTMLElement>;

  readonly selectFields: SelectField[] = [
    { key: 'courseName', label: 'Course', placeholder: 'Select course' },
    { key: 'place', label: 'Place', placeholder: 'Select place' },
    { key: 'normalizedCategory', label: 'Category', placeholder: 'Select category' },
    { key: 'gender', label: 'Gender', placeholder: 'Select gender' },
    { key: 'quota', label: 'Quota', placeholder: 'Select quota' },
    { key: 'status', label: 'College Status' }
  ];

  readonly form = this.fb.group({
    perc: this.fb.control<number | null>(98.99, [Validators.required, Validators.min(0), Validators.max(100)]),
    courseName: ['Computer Engineering', Validators.required],
    place: ['Pune', Validators.required],
    normalizedCategory: ['OPEN', Validators.required],
    gender: ['GENERAL', Validators.required],
    quota: [HOME_OR_STATE_QUOTA, Validators.required],
    status: [ALL_STATUSES, Validators.required]
  });

  options: Record<SelectKey, string[]> = {
    courseName: [],
    place: [],
    normalizedCategory: [],
    gender: [],
    quota: [HOME_OR_STATE_QUOTA],
    status: [ALL_STATUSES]
  };
  optionsState: LoadState = 'idle';

  rows: PreferenceRow[] = [];
  resultsState: LoadState = 'idle';
  /** Form values the current `rows` were generated for (the form may have changed since). */
  resultsCriteria: CollegeListRequest | null = null;

  /** Which panel is visible on phones; tablet and desktop always show both. */
  mobileView: 'form' | 'results' = 'form';

  private resultsRequest?: Subscription;

  ngOnInit(): void {
    this.loadOptions();
  }

  loadOptions(): void {
    this.optionsState = 'loading';
    this.setSelectsEnabled(false);
    forkJoin({
      courseName: this.api.getCourses(),
      place: this.api.getPlaces(),
      normalizedCategory: this.api.getCategories(),
      gender: this.api.getGenders(),
      quota: this.api.getQuotas(),
      status: this.api.getCollegeStatuses()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: options => {
          this.options = {
            ...options,
            quota: [HOME_OR_STATE_QUOTA, ...options.quota.filter(quota => quota !== HOME_OR_STATE_QUOTA)],
            status: [ALL_STATUSES, ...options.status.filter(status => status !== ALL_STATUSES)]
          };
          this.optionsState = 'success';
          this.setSelectsEnabled(true);
        },
        error: () => {
          this.optionsState = 'error';
          this.setSelectsEnabled(true);
        }
      });
  }

  /** Locks the dropdowns while their options load. Disabled values still reach getRawValue(). */
  private setSelectsEnabled(enabled: boolean): void {
    for (const { key } of this.selectFields) {
      const control = this.form.controls[key];
      if (enabled) {
        control.enable({ emitEvent: false });
      } else {
        control.disable({ emitEvent: false });
      }
    }
  }

  isInvalid(key: SelectKey | 'perc'): boolean {
    const control = this.form.controls[key];
    return control.invalid && (control.touched || control.dirty);
  }

  generate(): void {
    if (this.optionsState === 'loading') return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { perc, ...filters } = this.form.getRawValue();
    const criteria: CollegeListRequest = { perc: Number(perc), ...filters };

    this.resultsRequest?.unsubscribe();
    this.resultsState = 'loading';
    this.resultsRequest = this.api
      .getCollegeList(criteria)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: colleges => {
          this.rows = colleges.map((college, index) => toPreferenceRow(college, index, criteria.perc));
          this.resultsCriteria = criteria;
          this.resultsState = 'success';
          this.revealResults();
        },
        error: () => (this.resultsState = 'error')
      });
  }

  showForm(): void {
    this.mobileView = 'form';
    window.scrollTo({ top: 0 });
  }

  get statusMessage(): string {
    switch (this.resultsState) {
      case 'loading':
        return 'Generating your preference list…';
      case 'success':
        return `${this.rows.length} colleges found.`;
      case 'error':
        return 'Could not generate your preference list.';
      default:
        return '';
    }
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
