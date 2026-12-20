export function desktopPlatform(browser: Navigator & { userAgentData?: { platform: string } }) {
  const platform = browser.userAgentData?.platform || browser.platform;
  const mobile = /Android|iPhone|iPad|iPod|CrOS/i.test(browser.userAgent)
    || (browser.platform === 'MacIntel' && browser.maxTouchPoints > 1);

  if (mobile) return undefined;
  if (/Win/i.test(platform)) return { label: 'Windows', id: 'windows' } as const;
  if (/Mac/i.test(platform)) return { label: 'macOS', id: 'macos' } as const;
  if (/Linux/i.test(platform)) return { label: 'Linux', id: 'linux' } as const;
}
