const repository = 'OneForAllLauncher/OneForAllLauncher';
export const github = 'https://github.com/' + repository;
export const latest = github + '/releases/latest';

const installers = [
  ['Windows', 'x86_64.exe', 'Windows x64'],
  ['Windows', 'aarch64.exe', 'Windows ARM64'],
  ['macOS', 'aarch64.dmg', 'macOS Apple Silicon'],
  ['macOS', 'x86_64.dmg', 'macOS Intel'],
  ['Linux', 'x86_64.AppImage', 'Linux x64 AppImage'],
  ['Linux', 'x86_64.deb', 'Linux x64 DEB'],
  ['Linux', 'x86_64.rpm', 'Linux x64 RPM'],
  ['Linux', 'x86_64.flatpak', 'Linux x64 Flatpak'],
] as const;

type ReleaseAsset = { name: string; browser_download_url: string };

export async function fetchInstallers() {
  try {
    const response = await fetch('https://api.github.com/repos/' + repository + '/releases/latest', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return [];
    const release = await response.json() as { assets: ReleaseAsset[] };
    return installers.flatMap(([os, suffix, label]) => {
      const asset = release.assets.find(candidate =>
        candidate.name.startsWith('OneForAllLauncher_')
        && candidate.name.endsWith('_' + os.toLowerCase().replace('macos', 'darwin') + '_' + suffix)
        && candidate.browser_download_url.startsWith(github + '/releases/download/'));
      return asset ? [{ os, label, url: asset.browser_download_url }] : [];
    });
  } catch {
    return [];
  }
}
