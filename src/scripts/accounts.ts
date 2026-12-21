const demo = document.querySelector<HTMLElement>('#account-demo')!;
const accounts = [...demo.querySelectorAll<HTMLElement>('.account-row')].map(row => ({
  row,
  id: row.dataset.profile!,
  select: row.querySelector<HTMLButtonElement>('.account-select')!,
  label: row.querySelector<HTMLElement>('.account-name')!,
  badge: row.querySelector<HTMLElement>('.default-badge')!,
  name: row.querySelector<HTMLElement>('.account-name')!.textContent!,
  provider: row.querySelector<HTMLElement>('.account-provider')!.textContent!,
  skin: row.dataset.skin!,
  still: row.dataset.still!,
}));
type Account = typeof accounts[number];

const name = demo.querySelector<HTMLElement>('#active-name')!;
const provider = demo.querySelector<HTMLElement>('#active-type')!;
const frame = demo.querySelector<HTMLElement>('#model-frame')!;
const canvas = demo.querySelector<HTMLCanvasElement>('#skin-canvas')!;
const still = demo.querySelector<HTMLImageElement>('#skin-still')!;
const noModel = demo.querySelector<HTMLElement>('#no-model')!;
const retry = demo.querySelector<HTMLButtonElement>('#retry-preview')!;
const previewStatus = demo.querySelector<HTMLElement>('#preview-status')!;
const rotateHint = demo.querySelector<HTMLElement>('#rotate-hint')!;
const status = demo.querySelector<HTMLElement>('#account-status')!;
const empty = demo.querySelector<HTMLElement>('#accounts-empty')!;
const images = new Map<string, Promise<HTMLImageElement>>();
let active = accounts.find(account => account.row.dataset.default === 'true');
let viewer: Awaited<ReturnType<typeof import('./player-preview')['createPlayerPreview']>> | undefined;
let selection = 0;

function getImage(url: string) {
  const cached = images.get(url);
  if (cached) return cached;
  const image = new Image();
  image.src = url;
  const loaded = image.decode().then(() => image).catch(error => {
    images.delete(url);
    throw error;
  });
  images.set(url, loaded);
  return loaded;
}

function showStill() {
  still.hidden = !active;
  canvas.hidden = true;
  rotateHint.hidden = true;
  canvas.removeAttribute('tabindex');
}

async function showModel() {
  const request = ++selection;
  if (!active) {
    showStill();
    return;
  }
  still.src = active.still;
  showStill();
  if (!viewer) return;
  try {
    const texture = await getImage(active.skin);
    if (request !== selection) return;
    if (!viewer.show(texture)) {
      previewFailed();
      return;
    }
    canvas.tabIndex = 0;
    still.hidden = true;
    rotateHint.hidden = false;
    retry.hidden = true;
    previewStatus.hidden = true;
  } catch {
    if (request === selection) previewFailed();
  }
}

function selectAccount(account: Account | undefined) {
  const changed = active !== account;
  active = account;
  for (const entry of accounts) {
    const selected = entry === active;
    entry.select.setAttribute('aria-pressed', String(selected));
    entry.row.dataset.default = String(selected);
    entry.badge.hidden = !selected;
  }
  name.textContent = active?.name ?? 'No active account';
  provider.textContent = active?.provider ?? 'Add an account to start playing';
  noModel.hidden = Boolean(active);
  empty.hidden = accounts.some(entry => !entry.row.hidden);
  if (changed) void showModel();
}

const dialog = demo.querySelector<HTMLDialogElement>('#account-dialog')!;
const form = demo.querySelector<HTMLFormElement>('#account-form')!;
const field = demo.querySelector<HTMLElement>('#dialog-field')!;
const username = demo.querySelector<HTMLInputElement>('#demo-username')!;
const title = demo.querySelector<HTMLElement>('#dialog-title')!;
const description = demo.querySelector<HTMLElement>('#dialog-description')!;
const confirm = demo.querySelector<HTMLButtonElement>('#dialog-confirm')!;
const warning = demo.querySelector<HTMLElement>('#offline-warning')!;
let pendingAction: { account: Account; mode: 'add' | 'rename' | 'token' | 'proxy' } | undefined;

function openDialog(account: Account, mode: 'add' | 'rename' | 'token' | 'proxy') {
  const editable = mode === 'rename' || (mode === 'add' && account.id === 'offline');
  pendingAction = { account, mode };
  title.textContent = mode === 'rename' ? 'Change username'
    : mode === 'token' ? 'Edit Minecraft Token'
    : mode === 'proxy' ? 'Connection proxy'
    : account.id === 'offline' ? 'Add offline account' : 'Add ' + account.provider;
  description.textContent = editable ? '3–16 characters. Use letters, numbers, or underscores.'
    : mode === 'add' ? 'Use the sample account ' + account.name + ' to preview this sign-in flow.'
    : 'This preview uses the sample connection for ' + account.name + '.';
  confirm.textContent = mode === 'add' ? 'Add account' : 'Save';
  field.hidden = !editable;
  username.disabled = !editable;
  username.value = account.name;
  warning.hidden = mode !== 'rename' || account.id !== 'offline';
  dialog.showModal();
}

for (const account of accounts) {
  account.select.addEventListener('click', () => selectAccount(account));
  account.row.querySelector('[data-action="rename"]')?.addEventListener('click', () => {
    openDialog(account, account.id === 'minecraft-token' ? 'token' : 'rename');
  });
  account.row.querySelector('[data-action="proxy"]')?.addEventListener('click', () => openDialog(account, 'proxy'));
  account.row.querySelector('[data-action="remove"]')?.addEventListener('click', () => {
    const remaining = accounts.find(entry => entry !== account && !entry.row.hidden && entry.id === 'oneforall')
      ?? accounts.find(entry => entry !== account && !entry.row.hidden);
    account.row.hidden = true;
    selectAccount(account === active ? remaining : active);
    const focus = remaining?.select ?? demo.querySelector<HTMLButtonElement>('[data-add]');
    focus?.focus({ preventScroll: true });
    status.textContent = `${account.name} removed from the demo.`;
  });
  const refresh = account.row.querySelector<HTMLButtonElement>('[data-action="refresh"]');
  refresh?.addEventListener('click', () => {
    refresh.setAttribute('aria-busy', 'true');
    window.setTimeout(() => {
      refresh.removeAttribute('aria-busy');
      status.textContent = `${account.name} refreshed in the demo.`;
    }, 800);
  });
}

for (const button of demo.querySelectorAll<HTMLButtonElement>('[data-add]')) {
  button.addEventListener('click', () => {
    const account = accounts.find(entry => entry.id === button.dataset.add);
    if (account) openDialog(account, 'add');
  });
}

demo.querySelector('#cancel-dialog')?.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!pendingAction) return;
  const { account, mode } = pendingAction;
  if (!username.disabled) {
    account.name = username.value;
    account.label.textContent = account.name;
  }
  if (mode === 'add') {
    account.row.hidden = false;
    selectAccount(account);
  } else {
    selectAccount(active);
  }
  status.textContent = mode === 'add' ? `${account.name} is active.` : 'Demo account changes saved.';
  dialog.close();
});

function previewFailed() {
  showStill();
  if (!active) return;
  retry.hidden = false;
  previewStatus.textContent = '3D preview unavailable. Showing the skin still.';
  previewStatus.hidden = false;
}

let loading = false;
async function initViewer() {
  if (loading) return;
  loading = true;
  retry.disabled = true;
  try {
    if (!viewer) {
      const { createPlayerPreview } = await import('./player-preview');
      viewer = await createPlayerPreview(canvas, available => {
        if (available) void showModel();
        else previewFailed();
      });
    }
    await showModel();
  } catch {
    previewFailed();
  } finally {
    loading = false;
    retry.disabled = false;
  }
}

retry.addEventListener('click', () => void initViewer());
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    void initViewer();
  }, { rootMargin: '120px' });
  observer.observe(frame);
} else {
  void initViewer();
}
