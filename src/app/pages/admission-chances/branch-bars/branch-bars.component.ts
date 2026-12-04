import { Component, Input } from '@angular/core';

import { ChanceLevel } from '../../../shared/chance-card/chance-card.component';

export interface BranchBar {
  label: string;
  /** Bar length, 0–100. */
  fill: number;
  /** Text shown after the bar. */
  value: string;
  /** Chance level colors, or the orange cutoff color. */
  tone: ChanceLevel | 'cutoff';
  /** The branch the student selected; drawn in bold. */
  highlight: boolean;
}

/** Horizontal bar per branch: label, bar, value. Used for chances and cutoffs. */
@Component({
  selector: 'app-branch-bars',
  templateUrl: './branch-bars.component.html',
  styleUrl: './branch-bars.component.scss'
})
export class BranchBarsComponent {
  @Input({ required: true }) bars!: BranchBar[];

  width(fill: number): number {
    return Math.min(100, Math.max(0, fill));
  }
}
