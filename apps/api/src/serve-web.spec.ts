import { INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';

import { HASHED_ASSET, serveWeb } from './serve-web';

@Module({})
class NoRoutes {}

describe('serveWeb', () => {
  let dir: string;
  let app: INestApplication<App>;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'taraz-web-'));
    mkdirSync(join(dir, 'media'));
    mkdirSync(join(dir, 'i18n'));
    writeFileSync(join(dir, 'index.html'), '<app-root></app-root>');
    writeFileSync(join(dir, 'chunk-s10Qs-8_.js'), 'export {};');
    writeFileSync(join(dir, 'media', 'Vazirmatn-FD-Bold-MNAQCZM4.woff2'), '');
    writeFileSync(join(dir, 'i18n', 'fa.json'), '{}');
    const nest = await NestFactory.create<NestExpressApplication>(NoRoutes, {
      logger: false,
    });
    serveWeb(nest, dir);
    await nest.init();
    app = nest as INestApplication<App>;
  });

  afterAll(async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('answers each of the app’s routes with the page, never cached', async () => {
    for (const path of ['/', '/month', '/patients/3f1c']) {
      const res = await request(app.getHttpServer()).get(path).expect(200);
      expect(res.text).toContain('<app-root');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('caches the hashed bundles and fonts for good', async () => {
    for (const path of [
      '/chunk-s10Qs-8_.js',
      '/media/Vazirmatn-FD-Bold-MNAQCZM4.woff2',
    ]) {
      const res = await request(app.getHttpServer()).get(path).expect(200);
      expect(res.headers['cache-control']).toContain('immutable');
    }
  });

  it('revalidates the dictionary, so a deploy reaches an open app', async () => {
    const res = await request(app.getHttpServer())
      .get('/i18n/fa.json')
      .expect(200);
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('answers 404 for a chunk a deploy took away, not the page', async () => {
    const res = await request(app.getHttpServer())
      .get('/chunk-GONEGONE.js')
      .expect(404);
    expect(res.text).not.toContain('<app-root');
  });

  it('treats only a hash at the top or under media/ as one', () => {
    expect(HASHED_ASSET.test('/styles-XJWCIVBS.css')).toBe(true);
    expect(HASHED_ASSET.test('/i18n/something-ABCDEFGH.js')).toBe(false);
    expect(HASHED_ASSET.test('/favicon.svg')).toBe(false);
  });
});
