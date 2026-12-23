import type { LineIconName } from '../shared/ui';

export interface NavItem {
  path: string;
  label: string;
  icon: LineIconName;
}

/** Four sections: the month is where the work is watched, the rest is where it is done. */
export const SHELL_NAV: readonly NavItem[] = [
  { path: '/month', label: 'nav.month', icon: 'calendar' },
  { path: '/patients', label: 'nav.patients', icon: 'users' },
  { path: '/debtors', label: 'nav.debtors', icon: 'wallet' },
  { path: '/settings', label: 'nav.settings', icon: 'settings' },
];
