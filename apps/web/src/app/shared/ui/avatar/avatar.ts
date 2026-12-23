import { Component, computed, input } from '@angular/core';

import { TzIcon } from '../icon/icon';
import type { LineIconName } from '../icon/line-icons';

export type AvatarSize = 'small' | 'medium' | 'large';
export type AvatarTone = 'primary' | 'neutral' | 'male' | 'female' | 'unknown';

/** Consistent identity mark for staff and patients. */
@Component({
  selector: 'tz-avatar',
  standalone: true,
  imports: [TzIcon],
  template: `
    <span
      class="tz-avatar"
      [attr.data-size]="size()"
      [attr.data-tone]="tone()"
      [attr.aria-hidden]="ariaLabel() ? null : 'true'"
      [attr.aria-label]="ariaLabel()"
    >
      @if (icon(); as name) {
        <tz-icon [name]="name" size="1em" />
      } @else if (initials()) {
        <span>{{ initials() }}</span>
      } @else {
        <tz-icon name="user" size="1em" />
      }
    </span>
  `,
  styles: `
    :host {
      display: inline-grid;
      flex: 0 0 auto;
      vertical-align: middle;
    }

    .tz-avatar {
      display: grid;
      place-items: center;
      width: var(--tz-avatar-md);
      height: var(--tz-avatar-md);
      border-radius: var(--mat-sys-corner-full);
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-large);
      font-weight: 700;
      line-height: 1;
      user-select: none;

      &[data-size='small'] {
        width: var(--tz-avatar-sm);
        height: var(--tz-avatar-sm);
        font: var(--mat-sys-label-medium);
        font-weight: 700;

        tz-icon {
          font-size: var(--tz-icon-sm);
        }
      }

      &[data-size='large'] {
        width: var(--tz-avatar-lg);
        height: var(--tz-avatar-lg);
        font: var(--mat-sys-title-medium);
        font-weight: 700;

        tz-icon {
          font-size: var(--tz-icon-lg);
        }
      }

      &[data-tone='primary'],
      &[data-tone='male'] {
        background: var(--mat-sys-primary-container);
        color: var(--mat-sys-on-primary-container);
      }

      &[data-tone='female'] {
        background: var(--mat-sys-tertiary-container);
        color: var(--mat-sys-on-tertiary-container);
      }

      tz-icon {
        font-size: var(--tz-icon-md);
      }
    }
  `,
})
export class TzAvatar {
  readonly name = input('');
  readonly icon = input<LineIconName | null>(null);
  readonly size = input<AvatarSize>('medium');
  readonly tone = input<AvatarTone>('neutral');
  readonly ariaLabel = input<string | null>(null);

  protected readonly initials = computed(() =>
    this.name()
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join(''),
  );
}
