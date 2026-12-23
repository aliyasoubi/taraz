import { Component, booleanAttribute, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

import { TzIcon } from '../icon/icon';
import { lineIconFor } from '../icon/line-icons';

export interface FilterChipOption {
  value: string;
  label: string;
  icon?: string;
  /** Resolve `label` as an i18n key. Dynamic API-provided labels leave this false. */
  translate?: boolean;
}

/**
 * The toggles above a list that narrow what it shows — "unlinked only",
 * "follow-up overdue", a set of treatments, one category.
 *
 * `multiple` makes every chip independent; without it the chips are one
 * question with one answer, and tapping the chosen chip clears it back to
 * "everything". Either way the selection travels as a list of values.
 *
 * Drawn in the brand: white pills on a hairline. A chosen chip fills with a
 * tint of the accent and its icon gives way to a check that slides in, so
 * the change reads at a glance and nothing jumps.
 */
@Component({
  selector: 'tz-filter-chips',
  standalone: true,
  imports: [MatIconModule, TzIcon, TranslatePipe],
  template: `
    <div class="chips" role="group" [attr.aria-label]="ariaLabel()">
      @for (option of options(); track option.value) {
        <button
          type="button"
          class="chip"
          [class.is-on]="isSelected(option.value)"
          [attr.aria-pressed]="isSelected(option.value)"
          (click)="toggle(option.value)"
        >
          <span class="chip__lead" aria-hidden="true">
            <span class="chip__check"><tz-icon name="check" [size]="15" [stroke]="2.4" /></span>
            @if (option.icon) {
              <span class="chip__icon">
                @if (lineIcon(option.icon); as line) {
                  <tz-icon [name]="line" [size]="16" />
                } @else {
                  <mat-icon>{{ option.icon }}</mat-icon>
                }
              </span>
            }
          </span>
          <span class="chip__label">{{
            option.translate ? (option.label | translate) : option.label
          }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: var(--tz-space-2);
    }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: var(--tz-space-2);
      /* A row that sets --tz-chip-height (beside a search box) gets chips of its height. */
      block-size: var(--tz-chip-height, 36px);
      padding-inline: var(--tz-space-3) 14px;
      border: 1px solid color-mix(in srgb, var(--tz-neutral-300, #c9cdd3) 80%, transparent);
      border-radius: 999px;
      background: var(--tz-surface);
      color: var(--tz-neutral-600, var(--mat-sys-on-surface-variant));
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition:
        background-color var(--tz-duration-medium) var(--tz-ease-standard),
        border-color var(--tz-duration-medium) var(--tz-ease-standard),
        color var(--tz-duration-medium) var(--tz-ease-standard),
        box-shadow var(--tz-duration-medium) var(--tz-ease-standard),
        scale var(--tz-duration-short) var(--tz-ease-standard);

      &:hover {
        color: var(--tz-graphite, var(--mat-sys-on-surface));
        box-shadow: var(--tz-shadow-sm);
      }

      &:active {
        scale: 0.97;
      }

      &:focus-visible {
        outline: 2px solid var(--tz-brand, var(--mat-sys-primary));
        outline-offset: 2px;
      }

      &.is-on {
        border-color: color-mix(in srgb, var(--tz-brand) 35%, transparent);
        background: color-mix(in srgb, var(--tz-brand) 10%, var(--tz-surface));
        color: var(--tz-brand-strong, var(--mat-sys-primary));
      }
    }

    /* The icon and the check share one cell and trade places. */
    .chip__lead {
      display: inline-grid;
      place-items: center;

      > * {
        grid-area: 1 / 1;
        display: inline-grid;
        place-items: center;
        transition:
          opacity var(--tz-duration-short) var(--tz-ease-standard),
          scale var(--tz-duration-long) var(--tz-ease-spring);
      }
    }

    .chip__check {
      opacity: 0;
      scale: 0.4;

      .is-on & {
        opacity: 1;
        scale: 1;
      }
    }

    .chip__icon {
      .is-on & {
        opacity: 0;
        scale: 0.4;
      }

      .mat-icon {
        inline-size: 16px;
        block-size: 16px;
        font-size: 16px;
        font-variation-settings: 'wght' 300;
      }
    }

    /* A chip with no icon makes room for its check only when chosen. */
    .chip__lead:not(:has(.chip__icon)) {
      inline-size: 0;
      margin-inline-end: calc(-1 * var(--tz-space-2));
      transition:
        inline-size var(--tz-duration-medium) var(--tz-ease-emphasized),
        margin var(--tz-duration-medium) var(--tz-ease-emphasized);

      .is-on & {
        inline-size: 15px;
        margin-inline-end: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .chip,
      .chip__lead,
      .chip__lead > * {
        transition-duration: 0ms;
      }
    }
  `,
})
export class TzFilterChips {
  readonly options = input.required<readonly FilterChipOption[]>();
  readonly selected = input<readonly string[]>([]);
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input.required<string>();
  readonly selectedChange = output<string[]>();

  private readonly selectedSet = computed(() => new Set(this.selected()));

  protected readonly lineIcon = lineIconFor;

  protected isSelected(value: string): boolean {
    return this.selectedSet().has(value);
  }

  protected toggle(value: string): void {
    const on = this.isSelected(value);
    if (this.multiple()) {
      // Kept in the options' order, whatever order they were tapped in.
      const next = new Set(this.selected());
      if (on) next.delete(value);
      else next.add(value);
      this.selectedChange.emit(
        this.options()
          .map((o) => o.value)
          .filter((v) => next.has(v)),
      );
    } else {
      this.selectedChange.emit(on ? [] : [value]);
    }
  }
}
