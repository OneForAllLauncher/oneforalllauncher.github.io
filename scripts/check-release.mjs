import { appendFileSync } from 'node:fs';
import { requireCompleteDownloads } from '../src/releases.mts';

let publish = true;
if (process.env.GITHUB_EVENT_NAME === 'schedule') {
  const release = await requireCompleteDownloads();
  const response = await fetch('https://oneforalllauncher.github.io/downloads/', {
    signal: AbortSignal.timeout(10000),
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!response.ok) throw new Error(`Could not check the live Downloads page: HTTP ${response.status}`);

  const page = await response.text();
  publish = !page.includes(`href="${release.releasePage}"`);
  console.log(publish ? `Refreshing Downloads for ${release.version}.` : `Downloads already serves ${release.version}.`);
}

appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\n`);
