import { desktopPlatform } from './platform';

const platform = desktopPlatform(navigator);
const groups = document.querySelector('#download-platforms');
if (platform && groups) {
  const selected = groups.querySelector('#' + platform.id);
  if (selected) groups.prepend(selected);
}

const toast = document.querySelector<HTMLElement>('#download-toast')!;
for (const card of document.querySelectorAll<HTMLButtonElement>('[data-download-soon]')) {
  card.removeAttribute('title');
  const show = () => { toast.textContent = 'soon™'; };
  const dismiss = () => {
    if (!card.matches(':hover, :focus-within')) toast.textContent = '';
  };
  card.addEventListener('pointerenter', show);
  card.addEventListener('pointerleave', dismiss);
  card.addEventListener('focus', show);
  card.addEventListener('blur', dismiss);
  card.addEventListener('click', show);
}
