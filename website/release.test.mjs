import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchLatestRelease, releaseData } from './release.mjs';

function fixture(tag = 'v9.8.7') {
  const names = ['Windows-Setup.exe', 'Windows-Portable.exe', 'macOS-arm64.dmg']
    .map((suffix) => 'Find-a-Note-' + tag.slice(1) + '-' + suffix);
  return {
    tag_name: tag, draft: false, prerelease: false,
    assets: [...names, 'SHA256SUMS.txt'].map((name) => ({
      name, state: 'uploaded', size: 12,
      browser_download_url: 'https://github.com/pembrock/find-a-note/releases/download/' + tag + '/' + name,
    })),
  };
}

test('derives all four links from a new stable release', async () => {
  const data = await fetchLatestRelease('fake-token', async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/pembrock/find-a-note/releases/latest');
    assert.equal(options.headers.Authorization, 'Bearer fake-token');
    return new Response(JSON.stringify(fixture()));
  });
  assert.equal(data.tag, 'v9.8.7');
  assert.deepEqual(Object.values(data).slice(1), fixture().assets.map((asset) => asset.browser_download_url));
});

test('rejects drafts, pre-releases, and invalid tags', () => {
  for (const change of [{ draft: true }, { prerelease: true }, { tag_name: 'v9.8.7-rc.1' }]) {
    assert.throws(() => releaseData({ ...fixture(), ...change }), /stable/);
  }
});

test('rejects missing, duplicate, unfinished, and mismatched assets', () => {
  for (const mutate of [
    (assets) => assets.pop(), (assets) => assets.push(assets[0]),
    (assets) => { assets[0].state = 'new'; }, (assets) => { assets[0].size = 0; },
    (assets) => { assets[0].browser_download_url = assets[0].browser_download_url.replace('v9.8.7', 'v9.8.6'); },
  ]) {
    const release = fixture();
    mutate(release.assets);
    assert.throws(() => releaseData(release), /invalid GitHub release asset/);
  }
});

test('fails on GitHub API errors instead of building stale URLs', async () => {
  await assert.rejects(fetchLatestRelease(undefined, async () => new Response(null, { status: 503 })), /HTTP 503/);
});
