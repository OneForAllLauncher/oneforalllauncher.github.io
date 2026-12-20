const platformTitle = document.querySelector('#platform-title');
const download = document.querySelector('#platform-download');
const installers = document.querySelector<HTMLDetailsElement>('#installers');
const browser = navigator as Navigator & { userAgentData?: { platform: string } };
const platform = browser.userAgentData?.platform || navigator.platform;
const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

if (!mobile) {
  const os = /Win/i.test(platform) ? 'Windows'
    : /Mac/i.test(platform) ? 'macOS'
    : /Linux/i.test(platform) && !/CrOS/.test(navigator.userAgent) ? 'Linux' : '';
  if (os && platformTitle instanceof HTMLElement && download) {
    platformTitle.textContent = ' for ' + os;
    platformTitle.hidden = false;
    download.querySelector('span:last-child')!.textContent = 'Download for ' + os;
    for (const link of installers?.querySelectorAll<HTMLElement>('[data-os]') ?? []) {
      link.classList.toggle('recommended', link.dataset.os === os);
    }
  }
}

download?.addEventListener('click', () => {
  if (installers) installers.open = true;
});
