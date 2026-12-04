import { Component, Input, OnChanges } from '@angular/core';

export interface DistanceRow {
  label: string;
  /** Percentage points above (+) or below (−) the cutoff. */
  distance: number;
  highlight: boolean;
}

/** Steps tried for the axis; the first whose 3 ticks per side cover the data wins. */
const NICE_STEPS = [0.5, 1, 2, 5, 10, 20, 25, 50];
const TICKS_PER_SIDE = 3;

/** Diverging bar chart around 0: green right of the axis when above the cutoff, red left when below. */
@Component({
  selector: 'app-distance-chart',
  templateUrl: './distance-chart.component.html',
  styleUrl: './distance-chart.component.scss'
})
export class DistanceChartComponent implements OnChanges {
  @Input({ required: true }) rows!: DistanceRow[];

  /** Axis runs from −max to +max. */
  max = 1;
  ticks: number[] = [];

  ngOnChanges(): void {
    const largest = Math.max(...this.rows.map(row => Math.abs(row.distance)), 0);
    const step = NICE_STEPS.find(s => s * TICKS_PER_SIDE >= largest) ?? Math.ceil(largest / TICKS_PER_SIDE);
    this.max = step * TICKS_PER_SIDE;
    this.ticks = Array.from({ length: TICKS_PER_SIDE * 2 + 1 }, (_, i) => (i - TICKS_PER_SIDE) * step);
  }

  /** Position of a tick across the plot, 0–100%. */
  tickLeft(tick: number): number {
    return ((tick + this.max) / (2 * this.max)) * 100;
  }

  /** Bar length as % of the whole plot width (each side is 50%). */
  barWidth(distance: number): number {
    return (Math.min(Math.abs(distance), this.max) / this.max) * 50;
  }

  tickLabel(tick: number): string {
    return tick > 0 ? `+${tick}` : String(tick);
  }

  describe(row: DistanceRow): string {
    const points = Math.abs(row.distance).toFixed(2);
    return row.distance >= 0 ? `${points} points above the cutoff` : `${points} points below the cutoff`;
  }
}
