import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { TzAvatar, TzIcon, TzLogo } from '../../shared/ui';
import { SHELL_NAV } from '../shell-nav';

/**
 * The desktop and tablet sidebar: the brand and the collapse toggle, "new
 * entry", the sections, and the signed-in user with their menu.
 *
 * Collapsed, it is a rail of icons: labels fade out and each link names itself
 * in a tooltip. Whether it is collapsed is the shell's to decide; this only
 * draws it.
 */
@Component({
  selector: 'tz-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe, TzAvatar, TzIcon, TzLogo],
  host: { '[class.is-collapsed]': 'collapsed()' },
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  protected readonly auth = inject(AuthService);
  protected readonly nav = SHELL_NAV;

  readonly collapsed = input(false);
  /** Only a desktop offers the toggle; a tablet always gets the rail. */
  readonly canCollapse = input(true);
  readonly collapseToggle = output<void>();

  protected readonly userMenuOpen = signal(false);
  /** Where the selection card sits: over the active link, inside the nav. */
  protected readonly pill = signal({ top: 0, height: 40, shown: false, instant: true });
  private readonly navEl = viewChild<ElementRef<HTMLElement>>('navEl');

  constructor() {
    // A new page, or a change of width, closes the user menu.
    const navigated = toSignal(
      inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    effect(() => {
      navigated();
      this.collapsed();
      this.userMenuOpen.set(false);
    });

    // Put the card under the active link after every navigation (gliding),
    // and again whenever the nav changes size (instantly).
    const injector = inject(Injector);
    const destroyRef = inject(DestroyRef);
    effect(() => {
      navigated();
      afterNextRender(() => this.placePill(false), { injector });
    });
    afterNextRender(
      () => {
        const nav = this.navEl()?.nativeElement;
        if (!nav) return;
        // Only a real change of size snaps the card; the observer also fires
        // on first observing and after layout settles, which must not cancel a glide.
        let size = '';
        const resize = new ResizeObserver(([entry]) => {
          const next = `${Math.round(entry.contentRect.width)}x${Math.round(entry.contentRect.height)}`;
          if (next === size) return;
          const first = !size;
          size = next;
          if (!first) this.placePill(true);
        });
        resize.observe(nav);
        destroyRef.onDestroy(() => resize.disconnect());
      },
      { injector },
    );
  }

  /**
   * The sidebar can be drawn before the router has marked its active link
   * (the shell loads after the first navigation ends), so a missing link is
   * looked for again over the next frames before the card is hidden.
   */
  private placePill(instant: boolean, tries = 30): void {
    const nav = this.navEl()?.nativeElement;
    const active = nav?.querySelector<HTMLElement>('.sidebar__link.is-active');
    if (!nav || !active) {
      if (tries > 0 && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => this.placePill(instant, tries - 1));
      } else {
        this.pill.update((p) => ({ ...p, shown: false }));
      }
      return;
    }
    const top =
      active.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    const first = !this.pill().shown;
    this.pill.set({ top, height: active.offsetHeight, shown: true, instant: instant || first });
  }

  protected logout(): void {
    this.auth.logout();
  }

  /** The menu closes on a press anywhere outside it, and on Escape. */
  @HostListener('document:pointerdown', ['$event'])
  protected onPointerDown(event: PointerEvent): void {
    if (!(event.target as HTMLElement).closest('.user-menu, .shell__user')) {
      this.userMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.userMenuOpen.set(false);
  }
}
