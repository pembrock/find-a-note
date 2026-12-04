const repository = 'pembrock/find-a-note';
const endpoint = 'https://api.github.com/repos/' + repository + '/releases/latest';
const suffixes = {
  setup: 'Windows-Setup.exe',
  portable: 'Windows-Portable.exe',
  mac: 'macOS-arm64.dmg',
  checksums: 'SHA256SUMS.txt',
};

export function releaseData(release) {
  const tag = release?.tag_name;
  if (typeof tag !== 'string' || !/^v\d+\.\d+\.\d+$/.test(tag) ||
      release.draft !== false || release.prerelease !== false || !Array.isArray(release.assets)) {
    throw new Error('GitHub did not return a stable Find a Note release');
  }
  const result = { tag };
  for (const [key, suffix] of Object.entries(suffixes)) {
    const name = key === 'checksums' ? suffix : 'Find-a-Note-' + tag.slice(1) + '-' + suffix;
    const url = `https://github.com/${repository}/releases/download/${tag}/${name}`;
    const matches = release.assets.filter((asset) => asset?.name === name);
    if (matches.length !== 1 || matches[0].state !== 'uploaded' ||
        !Number.isSafeInteger(matches[0].size) || matches[0].size <= 0 ||
        matches[0].browser_download_url !== url) {
      throw new Error('Missing or invalid GitHub release asset: ' + name);
    }
    result[key] = url;
  }
  return result;
}

export async function fetchLatestRelease(token, fetchImpl = fetch) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetchImpl(endpoint, {
    headers, redirect: 'error', signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error('GitHub latest release request failed (HTTP ' + response.status + ')');
  return releaseData(await response.json());
}
