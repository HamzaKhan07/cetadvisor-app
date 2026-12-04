import { Component, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';

import { CollegeApiService } from '../../core/college-api.service';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent {
  /** Year the cutoff data is current to, for the "Updated as per…" badge. Null (badge hidden) if it can't load. */
  readonly latestYear$: Observable<string | null> = inject(CollegeApiService)
    .getLatestCutoffYear()
    .pipe(catchError(() => of(null)));

  /** Sample result shown in the hero to illustrate what the app produces. */
  readonly sample = {
    collegeName: 'COEP Technical University',
    branch: 'Civil Engineering',
    category: 'General Category',
    chance: 91,
    userMarks: 98.7,
    cutoff: 98.62
  };
}
