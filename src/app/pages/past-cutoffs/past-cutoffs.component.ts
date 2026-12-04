import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';

import { CapRoundLink, PastCutoffYear } from '../../core/college-api.models';
import { CollegeApiService } from '../../core/college-api.service';

type LoadState = 'loading' | 'success' | 'error';

/** Pick a year and CAP round, then open the official cutoff PDF. */
@Component({
  selector: 'app-past-cutoffs',
  templateUrl: './past-cutoffs.component.html',
  styleUrl: './past-cutoffs.component.scss'
})
export class PastCutoffsComponent implements OnInit {
  private readonly api = inject(CollegeApiService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = this.fb.group({ year: '', round: '' });

  years: PastCutoffYear[] = [];
  state: LoadState = 'loading';

  ngOnInit(): void {
    this.load();
    // A new year may not have the same rounds: keep the round if it exists, else take the first.
    this.form.controls.year.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const rounds = this.rounds.map(r => r.roundNo);
      const { round } = this.form.controls;
      if (!rounds.includes(round.value)) round.setValue(rounds[0] ?? '');
    });
  }

  load(): void {
    this.state = 'loading';
    this.api
      .getPastCutoffs()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: years => {
          this.years = years;
          this.state = 'success';
          const latest = years[0];
          this.form.setValue({ year: latest?.year ?? '', round: latest?.capRounds[0]?.roundNo ?? '' });
        },
        error: () => (this.state = 'error')
      });
  }

  /** CAP rounds published for the selected year. */
  get rounds(): CapRoundLink[] {
    return this.years.find(y => y.year === this.form.controls.year.value)?.capRounds ?? [];
  }

  get selectedLink(): string | null {
    return this.rounds.find(r => r.roundNo === this.form.controls.round.value)?.link ?? null;
  }
}
