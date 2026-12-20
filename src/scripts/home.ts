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
    download.textContent = 'Download for ' + os;
    for (const link of installers?.querySelectorAll<HTMLElement>('[data-os]') ?? []) {
      link.classList.toggle('recommended', link.dataset.os === os);
    }
  }
}

download?.addEventListener('click', () => {
  if (installers) installers.open = true;
});

const demo = document.querySelector<HTMLElement>('#account-demo')!;
const controls = [...demo.querySelectorAll<HTMLButtonElement>('button[data-profile]')];
const rows = new Map(
  [...demo.querySelectorAll<HTMLButtonElement>('.account-row')].map(row => [row.dataset.profile!, row]),
);
const name = demo.querySelector<HTMLElement>('#active-name')!;
const type = demo.querySelector<HTMLElement>('#active-type')!;
const pose = demo.querySelector<HTMLElement>('#skin-pose')!;
const canvas = demo.querySelector<HTMLCanvasElement>('#skin-canvas')!;
const actions = demo.querySelector<HTMLElement>('#view-actions')!;
const viewerHost = demo.querySelector<HTMLElement>('#skin-preview')!;
let selected = 'oneforall';
let replaceSkin: ((skin: string) => void) | undefined;

for (const control of controls) {
  control.addEventListener('click', () => {
    const id = control.dataset.profile!;
    const row = rows.get(id)!;
    selected = id;
    name.textContent = row.dataset.name!;
    type.textContent = row.dataset.type!;
    pose.style.setProperty('--skin', 'url(' + row.dataset.skin + ')');
    replaceSkin?.(row.dataset.skin!);
    for (const button of controls) {
      button.setAttribute('aria-pressed', String(button.dataset.profile === id));
    }
  });
}

async function startViewer() {
  try {
    const { SkinViewer } = await import('skinview3d');
    const viewer = new SkinViewer({ canvas, width: 148, height: 172, zoom: 0.84 });
    viewer.controls.enablePan = false;
    viewer.controls.enableZoom = false;
    let pending: HTMLImageElement | undefined;
    replaceSkin = (skin) => {
      pose.hidden = false;
      canvas.hidden = true;
      actions.hidden = true;
      const texture = new Image();
      pending = texture;
      texture.onload = () => {
        if (pending !== texture) return;
        viewer.loadSkin(texture, { model: 'slim' });
        canvas.hidden = false;
        pose.hidden = true;
        actions.hidden = false;
      };
      texture.src = skin;
    };
    replaceSkin(rows.get(selected)!.dataset.skin!);
    demo.querySelector('#turn-skin')?.addEventListener('click', () => {
      viewer.playerObject.rotation.y += Math.PI / 6;
    });
    demo.querySelector('#zoom-out')?.addEventListener('click', () => {
      viewer.zoom = Math.max(0.64, viewer.zoom - 0.1);
    });
    demo.querySelector('#zoom-in')?.addEventListener('click', () => {
      viewer.zoom = Math.min(1.35, viewer.zoom + 0.1);
    });
    demo.querySelector('#reset-skin')?.addEventListener('click', () => {
      viewer.controls.reset();
      viewer.zoom = 0.84;
      viewer.playerObject.rotation.y = 0;
    });
  } catch {
    // The CSS preview remains available when WebGL cannot start.
  }
}

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  void startViewer();
}, { rootMargin: '120px' });
observer.observe(viewerHost);
