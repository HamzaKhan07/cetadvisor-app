import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { CollegeName } from '../../core/college-api.models';

const MAX_RESULTS = 50;

/**
 * Type-ahead for picking a college. The form value is the selected `CollegeName` (or null
 * while the text doesn't match a pick), so `Validators.required` works as usual.
 * Each option shows the college code because names repeat across colleges.
 */
@Component({
  selector: 'app-college-autocomplete',
  templateUrl: './college-autocomplete.component.html',
  styleUrl: './college-autocomplete.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CollegeAutocompleteComponent), multi: true }]
})
export class CollegeAutocompleteComponent implements ControlValueAccessor {
  @Input({ required: true }) options: CollegeName[] = [];
  @Input({ required: true }) inputId!: string;
  @Input() placeholder = 'Start typing a college name';
  @Input() invalid = false;
  /** id of an error/hint element to link with aria-describedby. */
  @Input() describedBy: string | null = null;

  query = '';
  open = false;
  activeIndex = -1;
  results: CollegeName[] = [];
  disabled = false;

  private selected: CollegeName | null = null;
  private onChange: (value: CollegeName | null) => void = () => {};
  private onTouched: () => void = () => {};

  get listId(): string {
    return `${this.inputId}-list`;
  }

  optionId(index: number): string {
    return `${this.inputId}-option-${index}`;
  }

  onInput(value: string): void {
    this.query = value;
    if (this.selected && value !== this.selected.collegeName) this.setSelected(null);
    this.search();
    this.open = value.trim().length > 0;
  }

  onFocus(): void {
    if (!this.selected) {
      this.search();
      this.open = this.query.trim().length > 0;
    }
  }

  onBlur(): void {
    this.onTouched();
    this.open = false;
    // Typed an exact, unambiguous name without picking it from the list.
    if (!this.selected && this.query.trim()) {
      const exact = this.options.filter(o => o.collegeName.toLowerCase() === this.query.trim().toLowerCase());
      if (exact.length === 1) this.pick(exact[0]);
    }
  }

  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open) {
          this.search();
          this.open = true;
        }
        this.activeIndex = Math.min(this.activeIndex + 1, this.results.length - 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.activeIndex = Math.max(this.activeIndex - 1, 0);
        break;
      case 'Enter':
        if (this.open && this.results[this.activeIndex]) {
          event.preventDefault(); // pick, don't submit the form
          this.pick(this.results[this.activeIndex]);
        }
        break;
      case 'Escape':
        if (this.open) {
          event.stopPropagation();
          this.open = false;
        }
        break;
    }
  }

  /** Bound to mousedown (not click) so it runs before the input's blur closes the list. */
  onOptionMousedown(event: MouseEvent, option: CollegeName): void {
    event.preventDefault();
    this.pick(option);
  }

  pick(option: CollegeName): void {
    this.query = option.collegeName;
    this.open = false;
    this.setSelected(option);
  }

  writeValue(value: CollegeName | null): void {
    this.selected = value;
    this.query = value?.collegeName ?? '';
  }

  registerOnChange(fn: (value: CollegeName | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  private setSelected(value: CollegeName | null): void {
    this.selected = value;
    this.onChange(value);
  }

  /** Every word of the query must appear in the name or the code, in any order. */
  private search(): void {
    const words = this.query.toLowerCase().split(/\s+/).filter(Boolean);
    this.results = words.length
      ? this.options
          .filter(o => {
            const haystack = `${o.collegeName} ${o.collegeId}`.toLowerCase();
            return words.every(word => haystack.includes(word));
          })
          .slice(0, MAX_RESULTS)
      : [];
    this.activeIndex = this.results.length ? 0 : -1;
  }
}
