import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, map, startWith } from 'rxjs';

import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { AppVersion } from '../core/version/app-version';
import { TzAvatar, TzButton, TzIcon, TzIconButton, TzLogo } from '../shared/ui';
import { SHELL_NAV } from './shell-nav';
import { Sidebar } from './sidebar/sidebar';

/** A per-device convenience, not patient data, so `localStorage` is fine here. */
const COLLAPSED_KEY = 'tz.sidebar.collapsed';

/**
 * The frame every signed-in page sits in: a sidebar on the fog ground (the
 * right, in RTL) and the page in one white panel beside it, inset and softly
 * lifted. The same frame as patient-book's, without its search.
 *
 * - Desktop: the sidebar expands to labels or collapses to a rail; the choice
 *   is remembered on this device.
 * - Tablet: always the rail.
 * - Phone: no sidebar. A bar on top holds "new entry" and the account, one at
 *   the bottom the sections.
 */
@Component({
  selector: 'tz-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatMenuModule,
    TranslatePipe,
    Sidebar,
    TzAvatar,
    TzButton,
    TzIcon,
    TzIconButton,
    TzLogo,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly appVersion = inject(AppVersion);
  // Injected for its constructor, which applies the stored theme on boot.
  private readonly theme = inject(ThemeService);

  protected readonly nav = SHELL_NAV;

  protected readonly isHandset = toSignal(
    this.breakpoints.observe([Breakpoints.Handset]).pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly isDesktop = toSignal(
    this.breakpoints.observe('(min-width: 1024px)').pipe(map((r) => r.matches)),
    { initialValue: true },
  );

  /** What the user chose on a desktop; a tablet always gets the rail. */
  private readonly chosenCollapsed = signal(readCollapsed());
  protected readonly collapsed = computed(() => !this.isDesktop() || this.chosenCollapsed());

  /** The page on screen, without its query. */
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
      startWith(this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: '' },
  );

  private readonly page = viewChild<ElementRef<HTMLElement>>('page');

  constructor() {
    // A new page opens at its top: the page area scrolls, not the window.
    effect(() => {
      this.path();
      untracked(() => this.page()?.nativeElement.scrollTo({ top: 0 }));
    });
  }

  /** The skip link: the next Tab lands on the page's first control. */
  protected skipToPage(): void {
    this.page()?.nativeElement.focus({ preventScroll: true });
  }

  protected toggleCollapsed(): void {
    this.chosenCollapsed.update((collapsed) => !collapsed);
    try {
      localStorage.setItem(COLLAPSED_KEY, this.chosenCollapsed() ? '1' : '0');
    } catch {
      // Storage refused (private mode): the choice lasts this visit only.
    }
  }

  protected logout(): void {
    this.auth.logout();
  }
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}
