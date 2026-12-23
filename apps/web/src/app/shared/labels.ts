import type { AccountKind, Category } from '../core/models/api.model';
import type { LineIconName } from './ui/icon/line-icons';

export interface CategoryInfo {
  value: Category;
  label: string;
  icon: LineIconName;
  /** A `--tz-cat-*` tint: the label carries the meaning, the colour only groups. */
  tint: 'sky' | 'teal' | 'violet' | 'sand' | 'green' | 'plum' | 'indigo';
  group: 'treatment' | 'deposit' | 'products';
}

/** What an entry can be for, in the order the form offers them. */
export const CATEGORIES: readonly CategoryInfo[] = [
  {
    value: 'treatment',
    label: 'category.treatment',
    icon: 'dental',
    tint: 'sky',
    group: 'treatment',
  },
  {
    value: 'implant',
    label: 'category.implant',
    icon: 'tooth-implant',
    tint: 'indigo',
    group: 'treatment',
  },
  { value: 'deposit', label: 'category.deposit', icon: 'coins', tint: 'sand', group: 'deposit' },
  {
    value: 'toothbrush',
    label: 'category.toothbrush',
    icon: 'toothbrush',
    tint: 'teal',
    group: 'products',
  },
  {
    value: 'toothpaste',
    label: 'category.toothpaste',
    icon: 'toothpaste',
    tint: 'green',
    group: 'products',
  },
  { value: 'floss', label: 'category.floss', icon: 'floss', tint: 'violet', group: 'products' },
  {
    value: 'waterjet',
    label: 'category.waterjet',
    icon: 'droplet',
    tint: 'plum',
    group: 'products',
  },
];

export const CATEGORY_GROUPS = [
  { value: 'treatment', label: 'category.groupTreatment' },
  { value: 'deposit', label: 'category.groupDeposit' },
  { value: 'products', label: 'category.groupProducts' },
] as const;

const BY_VALUE = new Map(CATEGORIES.map((c) => [c.value, c]));

export function categoryInfo(category: Category): CategoryInfo {
  return BY_VALUE.get(category) ?? CATEGORIES[0];
}

export const ACCOUNT_KINDS: readonly { value: AccountKind; label: string; icon: LineIconName }[] = [
  { value: 'bank', label: 'accountKind.bank', icon: 'building-bank' },
  { value: 'pos', label: 'accountKind.pos', icon: 'card-terminal' },
  { value: 'cash', label: 'accountKind.cash', icon: 'cash' },
  { value: 'person', label: 'accountKind.person', icon: 'user' },
];

export function accountKindIcon(kind: AccountKind | null): LineIconName {
  return ACCOUNT_KINDS.find((k) => k.value === kind)?.icon ?? 'info-circle';
}

/** How a balance reads: owes, in credit, or settled. */
export type BalanceTone = 'debt' | 'credit' | 'settled';

export function balanceTone(balance: number): BalanceTone {
  return balance > 0 ? 'debt' : balance < 0 ? 'credit' : 'settled';
}

export function balanceLabel(balance: number): string {
  return balance > 0 ? 'balance.owes' : balance < 0 ? 'balance.credit' : 'balance.settled';
}
