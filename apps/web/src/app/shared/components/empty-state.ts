import { Component, input } from '@angular/core';

import { TzIcon } from '../ui/icon/icon';
import type { LineIconName } from '../ui/icon/line-icons';

/**
 * "Nothing here", said the same way on every list: the icon on a lifted
 * tile at the middle of two faint rings, a dot riding one of them, then a
 * title, a line of help and whatever action the caller projects.
 *
 * It arrives the way the sign-in page does — rings open out, the tile pops
 * on a spring, the words rise — and then the tile floats, slowly, so an
 * empty screen still feels looked after rather than broken.
 */
@Component({
  selector: 'tz-empty-state',
  standalone: true,
  imports: [TzIcon],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
})
export class EmptyState {
  readonly icon = input<LineIconName>('inbox');
  readonly title = input.required<string>();
  readonly hint = input<string>('');
}
