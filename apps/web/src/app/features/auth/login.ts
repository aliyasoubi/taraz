import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { Notifier } from '../../core/i18n/api-error';
import { AuthService } from '../../core/services/auth.service';
import { TzButton, TzIcon, TzInput, TzLogo } from '../../shared/ui';

type LoginField = 'username' | 'password';

/** Sign-in, one question at a time: the username, then the password. */
@Component({
  selector: 'tz-login',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, TzButton, TzIcon, TzInput, TzLogo],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  /** One sideways nudge of the column when a sign-in is refused. */
  protected readonly shaking = signal(false);
  protected readonly capsLock = signal(false);
  protected readonly step = signal<1 | 2>(1);
  /** Which fields the user has tried to move past; errors wait for that. */
  protected readonly tried = signal({ username: false, password: false });

  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly username = toSignal(this.form.controls.username.valueChanges, {
    initialValue: '',
  });
  protected readonly initial = computed(() => this.username().trim().charAt(0));

  constructor() {
    this.focusField('username');
  }

  /** Where a step stands against the current one: done with, current, or still to come. */
  protected pos(step: 1 | 2): 'past' | 'current' | 'next' {
    return step < this.step() ? 'past' : step > this.step() ? 'next' : 'current';
  }

  protected trackCapsLock(event: Event): void {
    // Browser autofill fires bare `Event`s named keydown/keyup, with no modifier state.
    if (event instanceof KeyboardEvent) this.capsLock.set(event.getModifierState('CapsLock'));
  }

  protected stopShaking(event: AnimationEvent): void {
    if (event.target === event.currentTarget) this.shaking.set(false);
  }

  /** Enter or the button: step one moves on to the password, step two signs in. */
  protected submit(): void {
    if (this.loading()) return;
    this.syncAutofill();
    if (this.step() === 1) {
      this.next();
      return;
    }
    if (this.form.controls.username.invalid) {
      this.back();
      return;
    }
    this.tried.update((t) => ({ ...t, password: true }));
    if (this.form.controls.password.invalid) {
      this.focusField('password');
      return;
    }
    this.loading.set(true);
    const { username, password } = this.form.getRawValue();
    this.auth
      .login(username, password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: (err: unknown) => {
          this.loading.set(false);
          this.notifier.error(err);
          const rejected = err instanceof HttpErrorResponse && err.status === 401;
          this.shaking.set(rejected);
          this.focusField('password', rejected);
        },
      });
  }

  protected back(): void {
    if (this.loading()) return;
    this.step.set(1);
    this.focusField('username');
  }

  private next(): void {
    this.tried.update((t) => ({ ...t, username: true }));
    if (this.form.controls.username.invalid) {
      this.focusField('username');
      return;
    }
    this.step.set(2);
    this.focusField('password');
  }

  /** Some password managers populate the native inputs without firing an input event. */
  private syncAutofill(): void {
    for (const name of ['username', 'password'] as const) {
      const field = this.field(name);
      const control = this.form.controls[name];
      if (field && field.value !== control.value) control.setValue(field.value);
    }
  }

  /** After the step has rendered, and so is no longer inert. */
  private focusField(name: LoginField, select = false): void {
    afterNextRender(
      () => {
        const field = this.field(name);
        field?.focus();
        if (select) field?.select();
      },
      { injector: this.injector },
    );
  }

  private field(name: LoginField): HTMLInputElement | null {
    return this.host.nativeElement.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  }
}
