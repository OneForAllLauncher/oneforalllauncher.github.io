import { desktopPlatform } from './platform';

const platform = desktopPlatform(navigator);
const title = document.querySelector<HTMLElement>('#platform-title');
const button = document.querySelector<HTMLAnchorElement>('#platform-download');

if (platform && title && button) {
  title.textContent = ' for ' + platform.label;
  title.hidden = false;
  button.href = '/downloads/#' + platform.id;
  button.querySelector('span:last-child')!.textContent = 'Download for ' + platform.label;
}
