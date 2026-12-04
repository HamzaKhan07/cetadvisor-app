import { Component, EventEmitter, Input, Output } from '@angular/core';

import { CollegeListRequest } from '../../../core/college-api.models';
import { PreferenceRow } from '../preference-list.model';
import { downloadPreferencePdf } from '../preference-pdf';

const DONUT_RADIUS = 50;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
/** Must match `.donut__arc` stroke-width; each round cap adds half of it to the arc's visible length. */
const DONUT_STROKE = 16;
/** Minimum visible gap so the rounded ends never merge, even at ~100%. */
const DONUT_MIN_GAP = 8;

/** Generated preference list: a table on tablet/desktop, cards with a match-score donut on phones. */
@Component({
  selector: 'app-preference-results',
  templateUrl: './preference-results.component.html',
  styleUrl: './preference-results.component.scss'
})
export class PreferenceResultsComponent {
  @Input({ required: true }) rows!: PreferenceRow[];
  /** Form values the list was generated for (the form may have changed since). */
  @Input({ required: true }) criteria!: CollegeListRequest;
  /** Phone only: return to the preferences form. */
  @Output() readonly back = new EventEmitter<void>();

  readonly radius = DONUT_RADIUS;
  readonly circumference = DONUT_CIRCUMFERENCE;

  exporting = false;
  exportFailed = false;

  async exportPdf(): Promise<void> {
    if (this.exporting) return;
    this.exporting = true;
    this.exportFailed = false;
    try {
      await downloadPreferencePdf(this.criteria, this.rows);
    } catch (error) {
      console.error('PDF export failed', error);
      this.exportFailed = true;
    } finally {
      this.exporting = false;
    }
  }

  /** Dash length, shortened by the round caps so the visible arc matches the score. */
  arcLength(score: number): number {
    const visible = Math.min((score / 100) * this.circumference, this.circumference - DONUT_MIN_GAP);
    return Math.max(0, visible - DONUT_STROKE);
  }

  /** Rotates the arc so its visible end (cap included) sits at 12 o'clock, matching the chance card. */
  arcRotation(score: number): number {
    const visibleFraction = (this.arcLength(score) + DONUT_STROKE) / this.circumference;
    const capOffset = (DONUT_STROKE / 2 / this.circumference) * 360;
    return -90 + 360 * (1 - visibleFraction) + capOffset;
  }
}
