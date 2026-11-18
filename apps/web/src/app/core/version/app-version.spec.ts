import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { AppVersion, stampedVersion } from './app-version';

function page(meta: string): Document {
  return new DOMParser().parseFromString(`<html><head>${meta}</head></html>`, 'text/html');
}

describe('stampedVersion', () => {
  it('reads the release stamped into index.html', () => {
    expect(stampedVersion(page('<meta name="app-version" content="v1.2.0" />'))).toBe('v1.2.0');
  });

  it('is dev for a build nobody stamped', () => {
    expect(stampedVersion(page(''))).toBe('dev');
    expect(stampedVersion(page('<meta name="app-version" content="" />'))).toBe('dev');
  });
});

describe('AppVersion', () => {
  const service = () => TestBed.inject(AppVersion);

  it('stays quiet while the server runs the same release', () => {
    const version = service();
    version.noticeServer(version.running);
    version.noticeServer(null);
    expect(version.updateReady()).toBe(false);
  });

  it('offers the update once another release answers', () => {
    const version = service();
    version.noticeServer('v9.9.9');
    expect(version.updateReady()).toBe(true);
    version.noticeServer(version.running);
    expect(version.updateReady()).toBe(true);
  });
});
