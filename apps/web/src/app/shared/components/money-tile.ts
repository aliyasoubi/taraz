import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { compactMoney, formatMoney } from '../lib/money';
import { TzIcon } from '../ui/icon/icon';
import type { LineIconName } from '../ui/icon/line-icons';

/**
 * A month total at a glance: «۲۷٫۹ میلیارد» large, the exact rials beneath.
 * `count` tiles show a plain number instead.
 */
@Component({
  selector: 'tz-money-tile',
  standalone: true,
  imports: [TranslatePipe, TzIcon],
  template: `
    <span class="tile__icon"><tz-icon [name]="icon()" /></span>
    <span class="tile__value">
      {{ parts().value }}
      @if (parts().unitKey; as unit) {
        <small>{{ unit | translate }}</small>
      }
    </span>
    <span class="tile__label">{{ label() }}</span>
    @if (!count()) {
      <span class="tile__exact">{{ exact() }} {{ 'money.rial' | translate }}</span>
    }
  `,
  host: {
    class: 'tile',
    '[class.tile--warn]': "tone() === 'warn' && value() > 0",
    '[class.tile--good]': "tone() === 'good' && value() > 0",
  },
  styles: `
    /* The dashboard tile of patient-book: a tinted icon, the number large, what it is. */
    :host {
      --_tone: var(--tz-neutral-600);
      --_ink: var(--tz-graphite);

      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      padding: var(--tz-space-4) var(--tz-space-5);
      border: 1px solid var(--tz-card-border);
      border-radius: 20px;
      background: var(--tz-card);
      box-shadow: var(--tz-shadow-sm);
    }
    :host(.tile--warn) {
      --_tone: var(--tz-danger);
      --_ink: var(--tz-danger-ink);
    }
    :host(.tile--good) {
      --_tone: var(--tz-success);
      --_ink: var(--tz-success-ink);
    }
    .tile__icon {
      display: inline-grid;
      place-items: center;
      inline-size: 40px;
      block-size: 40px;
      margin-block-end: var(--tz-space-2);
      border-radius: 14px;
      background: color-mix(in srgb, var(--_tone) 11%, var(--tz-surface));
      color: var(--_tone);
    }
    .tile__value {
      color: var(--_ink);
      font-size: 1.75rem;
      font-weight: 800;
      font-feature-settings: var(--tz-font-numeric);
      line-height: 1.25;

      small {
        color: var(--tz-neutral-600);
        font-size: 0.875rem;
        font-weight: 600;
      }
    }
    .tile__label {
      color: var(--tz-neutral-600);
      font-size: 0.875rem;
      font-weight: 600;
    }
    .tile__exact {
      color: var(--tz-neutral-500);
      font-size: 0.75rem;
      font-feature-settings: var(--tz-font-numeric);
    }
    @media (max-width: 600px) {
      :host {
        padding: var(--tz-space-3) var(--tz-space-4);
      }
      .tile__icon {
        inline-size: 32px;
        block-size: 32px;
        border-radius: 10px;
      }
      .tile__value {
        font-size: 1.375rem;
      }
    }
  `,
})
export class MoneyTile {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly icon = input.required<LineIconName>();
  readonly tone = input<'neutral' | 'warn' | 'good'>('neutral');
  /** A count of people, not rials. */
  readonly count = input(false);

  protected readonly parts = computed(() =>
    this.count() ? { value: formatMoney(this.value()), unitKey: null } : compactMoney(this.value()),
  );
  protected readonly exact = computed(() => formatMoney(this.value()));
}
