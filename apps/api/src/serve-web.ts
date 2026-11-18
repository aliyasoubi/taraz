import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { join, relative, sep } from 'node:path';

/**
 * Only what Angular builds carries a content hash in its name
 * (`chunk-s10Qs-8_.js`, `styles-XJWCIVBS.css`, fonts under `media/`), and only
 * at those two places, so exactly those may be cached for good. Everything
 * else revalidates: `index.html` and the dictionary, or a deploy would not
 * reach a phone that has the app open.
 */
export const HASHED_ASSET =
  /^\/(media\/)?[^/]+-[A-Za-z0-9_-]{8}\.(js|css|woff2)$/;

/** A request for a file (it has an extension), not for one of the app's routes. */
export const FILE_REQUEST = /\/[^/]*\.[A-Za-z0-9]+$/;

/**
 * In production the API also serves the built web app, so both share one
 * origin: the session cookie stays same-site and no CORS is needed. Any other
 * path outside `/api` is one of the app's routes and gets `index.html` — but a
 * missing file is a 404, never the page: a tab from before a deploy asking for
 * a chunk that is gone must fail as a missing script, which the web app
 * notices and reloads for (core/version/stale-chunk.ts).
 */
export function serveWeb(app: NestExpressApplication, dir: string): void {
  const index = join(dir, 'index.html');
  app.useStaticAssets(dir, {
    index: false,
    setHeaders: (res: Response, path: string) => {
      const served = '/' + relative(dir, path).split(sep).join('/');
      res.setHeader(
        'Cache-Control',
        HASHED_ASSET.test(served)
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      );
    },
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    if (FILE_REQUEST.test(req.path)) {
      res.status(404).end();
      return;
    }
    res.sendFile(index);
  });
}
