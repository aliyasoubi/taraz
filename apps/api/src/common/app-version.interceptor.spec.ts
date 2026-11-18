import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';

import {
  APP_VERSION_HEADER,
  AppVersionInterceptor,
} from './app-version.interceptor';

function call(user: object | undefined): Record<string, string> {
  const headers: Record<string, string> = {};
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
      getResponse: () => ({
        setHeader: (name: string, value: string) => (headers[name] = value),
      }),
    }),
  } as unknown as ExecutionContext;
  const next: CallHandler = { handle: () => of(null) };
  const config = new ConfigService({ version: 'v1.2.0' });
  new AppVersionInterceptor(config).intercept(context, next);
  return headers;
}

describe('AppVersionInterceptor', () => {
  it('names the release on a signed-in reply', () => {
    expect(call({ id: 'u1' })[APP_VERSION_HEADER]).toBe('v1.2.0');
  });

  it('says nothing to a caller without a session', () => {
    expect(call(undefined)).toEqual({});
  });
});
