import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { ToastService } from '../../shared/ui/toast/toast.service';
import type { ApiError } from '../models/api.model';

/** The `errors.<code>` key for whatever an API call failed with. */
export function errorKey(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'errors.network';
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body.code === 'string') return `errors.${body.code}`;
  }
  return 'errors.unknown';
}

/** Says what went wrong, in the user's words, in a toast. */
@Injectable({ providedIn: 'root' })
export class Notifier {
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslateService);

  error(err: unknown): void {
    const key = errorKey(err);
    const message = this.i18n.instant(key);
    this.toast.error(message === key ? this.i18n.instant('errors.unknown') : message);
  }

  done(key: string, params?: Record<string, unknown>): void {
    this.toast.success(this.i18n.instant(key, params));
  }
}
