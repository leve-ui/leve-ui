import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getLocale,
  isLocale,
  LOCALE_NAMES,
  LOCALE_REVIEWED,
  localePathSegment,
  localeRouteDir,
  localizeHref,
  matchLocale,
  OG_LOCALES,
  SOURCE_LOCALE,
  stripLocale,
} from '../../src/i18n/locales.ts';

describe('matchLocale', () => {
  it('matches exact or base locale in preference order', () => {
    assert.equal(matchLocale(['ja-JP', 'en-US']), 'ja');
    assert.equal(matchLocale(['fr-FR', 'ja']), 'ja');
    assert.equal(matchLocale(['en-GB', 'ja-JP']), 'en');
  });

  it('matches Simplified Chinese tags without swallowing Traditional Chinese', () => {
    for (const tag of [
      'zh-CN',
      'zh-cn',
      'zh_CN',
      'zh-Hans',
      'zh-Hans-CN',
      'zh-Hans-SG',
      'zh-SG',
      'zh-MY',
      'zh',
    ]) {
      assert.equal(matchLocale([tag]), 'zh-CN', `expected ${tag} to match zh-CN`);
    }

    assert.equal(matchLocale(['fr-FR', 'zh-Hans']), 'zh-CN');
    assert.equal(matchLocale(['ja-JP', 'zh-CN']), 'ja');
    assert.equal(matchLocale(['zh-TW', 'ja-JP']), 'ja');
    assert.equal(matchLocale(['zh-Hant', 'zh-Hans']), 'zh-CN');

    for (const tag of ['zh-TW', 'zh-Hant', 'zh-Hant-TW', 'zh-HK', 'zh-MO']) {
      assert.equal(matchLocale([tag]), SOURCE_LOCALE, `expected ${tag} not to match zh-CN`);
    }
  });

  it('falls back to SOURCE_LOCALE when no language matches', () => {
    assert.equal(matchLocale(['fr-FR', 'de-DE']), SOURCE_LOCALE);
    assert.equal(matchLocale([]), SOURCE_LOCALE);
  });
});

describe('locale metadata and isLocale', () => {
  it('keeps isLocale strict on canonical BCP-47 identifiers', () => {
    assert.equal(isLocale('en'), true);
    assert.equal(isLocale('ja'), true);
    assert.equal(isLocale('zh-CN'), true);
    assert.equal(isLocale('zh-cn'), false);
    assert.equal(isLocale('zh-TW'), false);
    assert.equal(isLocale('zh'), false);
  });

  it('defines metadata for Simplified Chinese as unreviewed', () => {
    assert.equal(OG_LOCALES['zh-CN'], 'zh_CN');
    assert.equal(LOCALE_NAMES['zh-CN'], '简体中文');
    assert.equal(LOCALE_REVIEWED['zh-CN'], false);
  });
});

describe('localizeHref', () => {
  it('serves the default locale at root without a prefix', () => {
    assert.equal(localizeHref('/', 'en'), '/');
    assert.equal(localizeHref('/components/dialog/', 'en'), '/components/dialog/');
  });

  it('prefixes non-default locales with lowercase segments', () => {
    assert.equal(localizeHref('/', 'ja'), '/ja/');
    assert.equal(localizeHref('/components/dialog/', 'ja'), '/ja/components/dialog/');
    assert.equal(localizeHref('/', 'zh-CN'), '/zh-cn/');
    assert.equal(localizeHref('/components/dialog/', 'zh-CN'), '/zh-cn/components/dialog/');
  });

  it('preserves external links and already-localized hrefs', () => {
    assert.equal(localizeHref('https://example.com', 'ja'), 'https://example.com');
    assert.equal(localizeHref('/ja/overview/', 'ja'), '/ja/overview/');
    assert.equal(localizeHref('/zh-cn/overview/', 'zh-CN'), '/zh-cn/overview/');
    assert.equal(localizeHref('/zh-CN/overview/', 'zh-CN'), '/zh-CN/overview/');
  });
});

describe('getLocale / stripLocale / localePathSegment / localeRouteDir', () => {
  it('detects and strips locale prefixes case-insensitively', () => {
    assert.equal(getLocale('/'), 'en');
    assert.equal(getLocale('/components/dialog/'), 'en');
    assert.equal(getLocale('/ja/'), 'ja');
    assert.equal(getLocale('/ja/components/dialog/'), 'ja');
    assert.equal(getLocale('/zh-cn/'), 'zh-CN');
    assert.equal(getLocale('/zh-cn/components/dialog/'), 'zh-CN');
    assert.equal(getLocale('/zh-CN/components/dialog/'), 'zh-CN');
    assert.equal(getLocale('/zh-cn-other/'), 'en');

    assert.equal(stripLocale('/'), '/');
    assert.equal(stripLocale('/components/dialog/'), '/components/dialog/');
    assert.equal(stripLocale('/ja/'), '/');
    assert.equal(stripLocale('/ja/components/dialog/'), '/components/dialog/');
    assert.equal(stripLocale('/zh-cn/'), '/');
    assert.equal(stripLocale('/zh-cn/components/dialog/'), '/components/dialog/');
    assert.equal(stripLocale('/zh-CN/components/dialog/'), '/components/dialog/');
    assert.equal(stripLocale('/zh-cn-other/'), '/zh-cn-other/');
  });

  it('maps locales to URL path segments and route directory names', () => {
    assert.equal(localePathSegment('en'), 'en');
    assert.equal(localePathSegment('ja'), 'ja');
    assert.equal(localePathSegment('zh-CN'), 'zh-cn');

    assert.equal(localeRouteDir('en'), '(en)');
    assert.equal(localeRouteDir('ja'), 'ja');
    assert.equal(localeRouteDir('zh-CN'), 'zh-cn');
  });
});
