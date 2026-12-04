import { Component, Input } from '@angular/core';

export type ChanceLevel = 'high' | 'medium' | 'low';

/** High (≥ 75), moderate (40–74) or low (< 40) chance of admission. */
export function chanceLevel(chance: number): ChanceLevel {
  if (chance >= 75) return 'high';
  if (chance >= 40) return 'medium';
  return 'low';
}

const DONUT_RADIUS = 50;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

@Component({
  selector: 'app-chance-card',
  templateUrl: './chance-card.component.html',
  styleUrl: './chance-card.component.scss'
})
export class ChanceCardComponent {
  @Input({ required: true }) collegeName!: string;
  @Input({ required: true }) branch!: string;
  @Input({ required: true }) category!: string;
  /** Admission probability, 0–100. */
  @Input({ required: true }) chance!: number;
  /** Student's percentile, 0–100. */
  @Input({ required: true }) userMarks!: number;
  /** Closing percentile for the college/branch/category, 0–100. */
  @Input({ required: true }) cutoff!: number;
  /**
   * Lower bound of the comparison bars. Percentiles near the top are very close
   * together, so the bars start here instead of 0 to keep the gap visible.
   */
  @Input() barScaleMin = 80;

  readonly radius = DONUT_RADIUS;
  readonly circumference = DONUT_CIRCUMFERENCE;

  /**
   * `plain` drops the tinted background and outer padding so the card can sit inside a
   * panel, and keeps the donut beside the text on phones.
   */
  @Input() variant: 'feature' | 'plain' = 'feature';

  get level(): ChanceLevel {
    return chanceLevel(this.chance);
  }

  get levelLabel(): string {
    return { high: 'High Chance', medium: 'Moderate Chance', low: 'Low Chance' }[this.level];
  }

  get isAboveCutoff(): boolean {
    return this.userMarks >= this.cutoff;
  }

  /** Length of the filled donut arc. */
  get arcLength(): number {
    return (this.clamp(this.chance) / 100) * this.circumference;
  }

  /** Rotates the arc so it always ends at 12 o'clock, leaving the gap on the right. */
  get arcRotation(): number {
    return -90 + 360 * (1 - this.clamp(this.chance) / 100);
  }

  barWidth(value: number): number {
    const range = 100 - this.barScaleMin;
    return this.clamp(((value - this.barScaleMin) / range) * 100);
  }

  private clamp(value: number): number {
    return Math.min(100, Math.max(0, value));
  }
}
