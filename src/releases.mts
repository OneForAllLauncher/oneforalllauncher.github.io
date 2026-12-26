const repository = 'OneForAllLauncher/OneForAllLauncher';
export const github = 'https://github.com/' + repository;
export const latest = github + '/releases/latest';
export const installHelp = github + '/blob/main/docs/installation-troubleshooting.md';

type ReleaseAsset = { name: string; browser_download_url: string; size: number; state: string };
type Release = { tag_name: string; draft: boolean; prerelease: boolean; assets: ReleaseAsset[] };

interface Download {
  label: string;
  details: string;
  icon: string;
  suffix?: string;
  url?: string;
  soon?: boolean;
}

interface Platform {
  id: string;
  label: string;
  downloads: Download[];
}

// Published OneClient 2.16.0 downloads.json and release assets define the
// baseline. Upstream aliases and automatic-update metadata aren't separate builds.
// https://github.com/Polyfrost/OneLauncher/releases/tag/oneclient-2.16.0
const platforms: Platform[] = [
  {
    id: 'windows', label: 'Windows', downloads: [
      { label: 'Installer', details: '.exe, x64', icon: 'download-01', suffix: 'windows_x86_64.exe' },
      { label: 'Installer', details: '.exe, ARM64', icon: 'download-01', suffix: 'windows_aarch64.exe' },
      { label: 'Command line', details: '.exe, x64', icon: 'terminal', suffix: 'windows_x86_64_cli.exe' },
      { label: 'Command line', details: '.exe, ARM64', icon: 'terminal', suffix: 'windows_aarch64_cli.exe' },
    ],
  },
  {
    id: 'linux', label: 'Linux', downloads: [
      { label: 'AppImage', details: '.AppImage, x64', icon: 'folder-download', suffix: 'linux_x86_64.AppImage' },
      { label: 'Debian / Ubuntu', details: '.deb, x64', icon: 'cube-01', suffix: 'linux_x86_64.deb' },
      { label: 'Fedora / openSUSE', details: '.rpm, x64', icon: 'cube-01', suffix: 'linux_x86_64.rpm' },
      { label: 'Flatpak', details: '.flatpak bundle, x64', icon: 'layers-three-01', suffix: 'linux_x86_64.flatpak' },
      { label: 'Command line', details: 'Binary, x64', icon: 'terminal', suffix: 'linux_x86_64_cli' },
      { label: 'Nix', details: 'Flake, x86_64-linux', icon: 'code-snippet-02', url: github + '/blob/main/flake.nix' },
      { label: 'Arch (source)', details: 'AUR', icon: 'code-snippet-02', soon: true },
      { label: 'Arch (prebuilt)', details: 'AUR', icon: 'cube-01', soon: true },
      { label: 'Fedora COPR', details: 'Package repository', icon: 'layers-three-01' },
    ],
  },
  {
    id: 'macos', label: 'macOS', downloads: [
      { label: 'Disk image', details: '.dmg, Apple Silicon', icon: 'download-01', suffix: 'darwin_aarch64.dmg' },
      { label: 'Disk image', details: '.dmg, Intel', icon: 'download-01', suffix: 'darwin_x86_64.dmg' },
      { label: 'App bundle', details: '.app.tar.gz, Apple Silicon', icon: 'file-02', suffix: 'darwin_aarch64.app.tar.gz' },
      { label: 'App bundle', details: '.app.tar.gz, Intel', icon: 'file-02', suffix: 'darwin_x86_64.app.tar.gz' },
      { label: 'Command line', details: 'Binary, Apple Silicon', icon: 'terminal', suffix: 'darwin_aarch64_cli' },
      { label: 'Command line', details: 'Binary, Intel', icon: 'terminal', suffix: 'darwin_x86_64_cli' },
    ],
  },
];

async function fetchRelease(): Promise<Release | undefined> {
  try {
    const response = await fetch('https://api.github.com/repos/' + repository + '/releases/latest', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;
    const release = await response.json() as Release;
    if (release.draft !== false || release.prerelease !== false ||
        !/^oneforall-\d+\.\d+\.\d+(?:\+[a-zA-Z0-9.-]+)?$/.test(release.tag_name) ||
        !Array.isArray(release.assets)) return;
    return release;
  } catch {
    return;
  }
}

export async function fetchDownloads() {
  const release = await fetchRelease();
  const version = release?.tag_name.replace(/^oneforall-/, '');
  const tag = release ? encodeURIComponent(release.tag_name) : undefined;
  const releasePage = tag ? `${github}/releases/tag/${tag}` : latest;
  const releaseDownloads = tag ? `${github}/releases/download/${tag}/` : undefined;
  const assets = release?.assets.filter(asset =>
    releaseDownloads && asset.state === 'uploaded' && asset.size > 0 &&
    asset.browser_download_url === releaseDownloads + encodeURIComponent(asset.name)
  ) ?? [];

  return {
    version,
    releasePage,
    checksums: assets.find(asset => asset.name === 'SHA256SUMS.txt')?.browser_download_url,
    platforms: platforms.map(platform => ({
      ...platform,
      downloads: platform.downloads.map(download => {
        const asset = download.suffix && assets.find(candidate =>
          candidate.name === `OneForAllLauncher_${version?.replaceAll('+', '_')}_${download.suffix}`);
        return {
          ...download,
          url: asset ? asset.browser_download_url : download.url,
          unavailable: !version && Boolean(download.suffix) ? 'Release data unavailable' : 'Unavailable',
        };
      }),
    })),
  };
}

export async function requireCompleteDownloads() {
  const downloads = await fetchDownloads();
  if (!downloads.version) throw new Error('Could not verify the latest stable launcher release.');

  const missing = downloads.platforms.flatMap(platform =>
    platform.downloads.filter(item => item.suffix && !item.url).map(item => item.suffix));
  if (!downloads.checksums) missing.push('SHA256SUMS.txt');
  if (missing.length) {
    throw new Error(`Release ${downloads.version} is incomplete. Missing: ${missing.join(', ')}`);
  }
  return downloads;
}
