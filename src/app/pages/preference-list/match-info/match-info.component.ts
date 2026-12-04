import { Component, ElementRef, HostListener, Input, inject } from '@angular/core';

import { MatchLevel } from '../preference-list.model';

let nextId = 0;

/** (i) button next to a card's match score; opens a small popover explaining the colors. */
@Component({
  selector: 'app-match-info',
  templateUrl: './match-info.component.html',
  styleUrl: './match-info.component.scss'
})
export class MatchInfoComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Level of the row this belongs to, highlighted in the popover. Omit for a general legend (table header). */
  @Input() level: MatchLevel | null = null;

  /** Ranges must match `matchLevel()`. */
  readonly levels: { level: MatchLevel; range: string; label: string; hint: string }[] = [
    { level: 'high', range: '75+', label: 'Perfect match', hint: 'Makes the most of your marks' },
    { level: 'medium', range: '50–74', label: 'Safe backup', hint: 'Comfortably within reach' },
    { level: 'low', range: '<50', label: 'Below your level', hint: 'Your marks can get you more' }
  ];

  readonly popoverId = `match-info-${nextId++}`;
  open = false;

  toggle(): void {
    this.open = !this.open;
  }

  /** Closes on any click outside this card's button and popover (including another card's (i)). */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open && !this.host.nativeElement.contains(event.target as Node)) this.open = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open = false;
  }
}
