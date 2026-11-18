import { buildConfiguration } from './configuration';

describe('buildConfiguration', () => {
  describe('version', () => {
    it('is the release the image was built as', () => {
      expect(buildConfiguration({ APP_VERSION: 'v1.4.0' }).version).toBe(
        'v1.4.0',
      );
      expect(
        buildConfiguration({ APP_VERSION: 'v1.4.0-3-g7b4b038-dirty' }).version,
      ).toBe('v1.4.0-3-g7b4b038-dirty');
    });

    it('is dev when nothing stamped it', () => {
      expect(buildConfiguration({}).version).toBe('dev');
      expect(buildConfiguration({ APP_VERSION: '  ' }).version).toBe('dev');
    });

    it('refuses anything that could break out of a header', () => {
      expect(() =>
        buildConfiguration({ APP_VERSION: 'v1\r\nSet-Cookie: x=1' }),
      ).toThrow(/APP_VERSION/);
    });
  });

  it('refuses to start in production without a real secret', () => {
    expect(() => buildConfiguration({ NODE_ENV: 'production' })).toThrow(
      /JWT_SECRET/,
    );
    expect(
      buildConfiguration({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) })
        .auth.cookieSecure,
    ).toBe(true);
  });
});
