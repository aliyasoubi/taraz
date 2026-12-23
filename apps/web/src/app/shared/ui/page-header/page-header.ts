import { Component, input, output } from '@angular/core';

import { TzIcon } from '../icon/icon';

/**
 * The title row at the top of every screen — a heading, an optional subtitle
 * or record count, and a primary action slot. Every page repeated
 * this same three-part layout by hand; this is that layout as one component.
 */
@Component({
  selector: 'tz-page-header',
  standalone: true,
  imports: [TzIcon],
  template: `
    <div class="tz-page-header__text">
      <!-- The way back, named, over the title it leaves: a crumb, not a lone arrow. -->
      @if (backLabel(); as label) {
        <button type="button" class="tz-page-header__back" (click)="back.emit()">
          <tz-icon name="chevron-right" [size]="16" />
          <span>{{ label }}</span>
        </button>
      }
      <div class="tz-page-header__title-row">
        <h1>{{ title() }}</h1>
        @if (count()) {
          <span class="tz-page-header__count">{{ count() }}</span>
        }
      </div>
      @if (subtitle()) {
        <p class="tz-page-header__subtitle">{{ subtitle() }}</p>
      }
    </div>
    <div class="tz-page-header__actions">
      <ng-content />
    </div>
  `,
  styles: `
    @use '../../../../styles/type';

    :host {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--tz-space-3);
      flex-wrap: wrap;
    }

    .tz-page-header__back {
      display: inline-flex;
      align-items: center;
      gap: var(--tz-space-1);
      margin-block-end: var(--tz-space-2);
      margin-inline-start: calc(-1 * var(--tz-space-2));
      padding: var(--tz-space-1) var(--tz-space-2) var(--tz-space-1) var(--tz-space-3);
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: var(--tz-neutral-500);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
      transition:
        background-color var(--tz-duration-short) var(--tz-ease-standard),
        color var(--tz-duration-short) var(--tz-ease-standard);

      > span {
        translate: 0 1px;
      }

      tz-icon {
        transition: translate var(--tz-duration-medium) var(--tz-ease-spring);
      }

      &:hover {
        background: color-mix(in srgb, var(--tz-neutral-300) 40%, transparent);
        color: var(--tz-graphite);

        tz-icon {
          translate: 3px 0;
        }
      }

      &:focus-visible {
        outline: 2px solid var(--tz-brand);
        outline-offset: 2px;
      }
    }

    .tz-page-header__text {
      flex: 1 1 240px;
      min-width: 0;
    }

    .tz-page-header__title-row {
      display: flex;
      align-items: baseline;
      gap: var(--tz-space-3);
      min-width: 0;
    }

    h1 {
      margin: 0;
      font: var(--mat-sys-headline-small);
      font-weight: 700;
      color: var(--mat-sys-on-surface);

      @media (max-width: 700px) {
        font-size: var(--mat-sys-title-large-size);
      }
    }

    .tz-page-header__count {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
      white-space: nowrap;
    }

    .tz-page-header__subtitle {
      @include type.supporting-text;

      margin-top: var(--tz-space-1);
      max-width: 68ch;
    }

    /* Wrapped onto a row of its own (a phone), it may shrink to that row
       rather than run past the screen; a switcher inside can then give way.
       Buttons that still do not fit go to a second row rather than break
       their labels over two lines. */
    .tz-page-header__actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--tz-space-2);
      flex: 0 1 auto;
      min-width: 0;
      max-width: 100%;
    }
  `,
})
export class TzPageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  /** Where back goes, by name, shown over the title. */
  readonly backLabel = input<string | null>(null);
  readonly back = output<void>();
  /** Pre-formatted, e.g. "۱٬۶۵۶ پرونده" — callers keep their own count pipes. */
  readonly count = input<string | null>(null);
}
