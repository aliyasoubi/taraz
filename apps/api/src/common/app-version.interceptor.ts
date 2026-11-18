import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';

import type { SessionUser } from '../modules/auth/auth.service';

/** Read by the web app to notice that a newer release is now serving. */
export const APP_VERSION_HEADER = 'X-App-Version';

/**
 * Tells a signed-in client which release answered it. A tab opened before a
 * deploy keeps running the old bundle; the web app compares this header with
 * its own version and offers a reload.
 *
 * Only on requests the auth guard let through with a user: the sign-in page
 * and the health check do not name the release to anyone who asks.
 */
@Injectable()
export class AppVersionInterceptor implements NestInterceptor {
  private readonly version: string;

  constructor(config: ConfigService) {
    this.version = config.get<string>('version')!;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    if (http.getRequest<Request & { user?: SessionUser }>().user) {
      http.getResponse<Response>().setHeader(APP_VERSION_HEADER, this.version);
    }
    return next.handle();
  }
}
