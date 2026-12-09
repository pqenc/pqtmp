import {
  decryptMessage,
  encryptMessage,
  generateKeyPair,
  parsePublicKey,
  zeroize,
  type KeyPair,
} from '../crypto.ts';
import {
  detectInitialLocale,
  TRANSLATIONS,
  type Locale,
  type Translations,
} from './i18n.ts';

let myKeyPair: KeyPair | null = null;
let peerPubArmor: string | null = null;
let currentLocale: Locale = detectInitialLocale();
let lastEditSource: 'plaintext' | 'ciphertext' | null = null;
let isSyncing = false;
let plainTimer: number | undefined;
let cipherTimer: number | undefined;

type PillKind = 'ok' | 'warn' | 'err';
const pillState = new Map<string, { kind: PillKind; render: (tr: Translations) => string; title?: string }>();
const copyTimers = new WeakMap<HTMLButtonElement, number>();

function t(): Translations {
  return TRANSLATIONS[currentLocale];
}

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: #${id}`);
  return el as T;
}

function setPill(id: string, kind: PillKind, render: (tr: Translations) => string, title?: string): void {
  pillState.set(id, { kind, render, title });
  const el = $(id);
  el.className = `pill ${kind}`;
  el.textContent = render(t());
  el.title = title ?? '';
}

function clearPill(id: string): void {
  pillState.delete(id);
  const el = $(id);
  el.className = 'pill hidden';
  el.textContent = '';
  el.title = '';
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function flashCopied(btn: HTMLButtonElement): void {
  const prevTimer = copyTimers.get(btn);
  if (prevTimer !== undefined) window.clearTimeout(prevTimer);
  btn.textContent = t().btnCopied;
  const timer = window.setTimeout(() => {
    copyTimers.delete(btn);
    btn.textContent = t().btnCopy;
  }, 1400);
  copyTimers.set(btn, timer);
}

function renderMyKey(): void {
  if (!myKeyPair) return;
  const myPubEl = $<HTMLTextAreaElement>('my-pub');
  const myFpEl = $<HTMLButtonElement>('my-fp');

  myPubEl.value = myKeyPair.publicKeyArmor;
  myFpEl.textContent = myKeyPair.fingerprint.short;
  myFpEl.title = `${t().fpCopyTitle}\nSHA-256: ${myKeyPair.fingerprint.full}`;
}

function regenerateKeyPair(): void {
  if (myKeyPair) {
    zeroize(myKeyPair.secretKey);
  }
  myKeyPair = generateKeyPair();
  renderMyKey();

  // If current plaintext was decrypted using the old private key, clear stale content.
  if (lastEditSource === 'ciphertext') {
    isSyncing = true;
    $<HTMLTextAreaElement>('plaintext').value = '';
    $<HTMLTextAreaElement>('ciphertext').value = '';
    isSyncing = false;
    lastEditSource = null;
    clearPill('plain-status');
    clearPill('cipher-status');
  }
}

function parsePeerKeyInput(): void {
  const raw = $<HTMLTextAreaElement>('peer-pub').value.trim();
  if (!raw) {
    peerPubArmor = null;
    clearPill('peer-status');
    return;
  }

  try {
    const { fingerprint } = parsePublicKey(raw);
    peerPubArmor = raw;
    const fp = fingerprint;
    setPill('peer-status', 'ok', () => fp.short, `SHA-256: ${fp.full}`);
  } catch {
    peerPubArmor = null;
    setPill('peer-status', 'err', (tr) => tr.statusInvalidKey);
  }
}

function syncFromPlaintext(): void {
  if (isSyncing) return;
  lastEditSource = 'plaintext';

  const plain = $<HTMLTextAreaElement>('plaintext').value;
  const cipherEl = $<HTMLTextAreaElement>('ciphertext');

  clearPill('plain-status');

  if (!plain) {
    isSyncing = true;
    cipherEl.value = '';
    isSyncing = false;
    clearPill('cipher-status');
    return;
  }

  if (!peerPubArmor) {
    isSyncing = true;
    cipherEl.value = '';
    isSyncing = false;
    setPill('cipher-status', 'warn', (tr) => tr.statusNeedPeerKey);
    return;
  }

  try {
    const armored = encryptMessage(peerPubArmor, plain);
    isSyncing = true;
    cipherEl.value = armored;
    isSyncing = false;
    setPill('cipher-status', 'ok', (tr) => tr.statusEncrypted);
  } catch {
    isSyncing = true;
    cipherEl.value = '';
    isSyncing = false;
    setPill('cipher-status', 'err', (tr) => tr.statusInvalidKey);
  }
}

function syncFromCiphertext(): void {
  if (isSyncing) return;
  lastEditSource = 'ciphertext';

  const cipher = $<HTMLTextAreaElement>('ciphertext').value.trim();
  const plainEl = $<HTMLTextAreaElement>('plaintext');

  clearPill('cipher-status');

  if (!cipher) {
    isSyncing = true;
    plainEl.value = '';
    isSyncing = false;
    clearPill('plain-status');
    return;
  }

  if (!myKeyPair) return;

  try {
    const decrypted = decryptMessage(myKeyPair.secretKey, cipher);
    isSyncing = true;
    plainEl.value = decrypted;
    isSyncing = false;
    setPill('plain-status', 'ok', (tr) => tr.statusDecrypted);
  } catch {
    isSyncing = true;
    plainEl.value = '';
    isSyncing = false;
    clearPill('plain-status');
    setPill('cipher-status', 'err', (tr) => tr.statusDecryptFailed);
  }
}

function applyLocale(locale: Locale): void {
  currentLocale = locale;
  const tr = TRANSLATIONS[locale];

  document.documentElement.lang = tr.htmlLang;
  document.title = tr.pageTitle;

  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === locale);
  });

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as keyof Translations | undefined;
    if (!key) return;
    el.textContent = tr[key];
  });

  document.querySelectorAll<HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder as keyof Translations | undefined;
    if (!key) return;
    el.placeholder = tr[key];
  });

  renderMyKey();

  for (const [id, entry] of pillState.entries()) {
    const el = $(id);
    el.className = `pill ${entry.kind}`;
    el.textContent = entry.render(tr);
    el.title = entry.title ?? '';
  }
}

function init(): void {
  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang as Locale | undefined;
      if (lang && lang in TRANSLATIONS) {
        applyLocale(lang);
      }
    });
  });

  // Top-Left: My Public Key
  $<HTMLButtonElement>('btn-new-key').addEventListener('click', regenerateKeyPair);
  $<HTMLButtonElement>('btn-copy-my-pub').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (myKeyPair && await copyToClipboard(myKeyPair.publicKeyArmor)) {
      flashCopied(btn);
    }
  });
  $<HTMLButtonElement>('my-fp').addEventListener('click', async () => {
    if (!myKeyPair) return;
    const fpEl = $<HTMLButtonElement>('my-fp');
    if (await copyToClipboard(myKeyPair.fingerprint.short)) {
      fpEl.textContent = t().btnCopied;
      window.setTimeout(() => {
        if (myKeyPair) fpEl.textContent = myKeyPair.fingerprint.short;
      }, 1200);
    }
  });

  // Top-Right: Peer Public Key
  const peerPubEl = $<HTMLTextAreaElement>('peer-pub');
  const handlePeerChange = (): void => {
    parsePeerKeyInput();
    if (peerPubArmor && $<HTMLTextAreaElement>('plaintext').value && lastEditSource !== 'ciphertext') {
      syncFromPlaintext();
    } else if (!peerPubArmor && lastEditSource === 'plaintext' && $<HTMLTextAreaElement>('plaintext').value) {
      syncFromPlaintext();
    }
  };
  peerPubEl.addEventListener('input', handlePeerChange);

  $<HTMLButtonElement>('btn-paste-peer-pub').addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          peerPubEl.value = text.trim();
          handlePeerChange();
          return;
        }
      }
    } catch {
      // Clipboard read may be unavailable on file://; focus so user can paste manually.
    }
    peerPubEl.focus();
  });

  $<HTMLButtonElement>('btn-clear-peer-pub').addEventListener('click', () => {
    peerPubEl.value = '';
    handlePeerChange();
  });

  // Bottom-Left: Plaintext -> Ciphertext live sync
  const plainEl = $<HTMLTextAreaElement>('plaintext');
  plainEl.addEventListener('input', () => {
    if (isSyncing) return;
    window.clearTimeout(plainTimer);
    plainTimer = window.setTimeout(syncFromPlaintext, 60);
  });

  $<HTMLButtonElement>('btn-copy-plain').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (await copyToClipboard(plainEl.value)) {
      flashCopied(btn);
    }
  });

  $<HTMLButtonElement>('btn-clear-plain').addEventListener('click', () => {
    window.clearTimeout(plainTimer);
    window.clearTimeout(cipherTimer);
    isSyncing = true;
    plainEl.value = '';
    $<HTMLTextAreaElement>('ciphertext').value = '';
    isSyncing = false;
    lastEditSource = null;
    clearPill('plain-status');
    clearPill('cipher-status');
  });

  // Bottom-Right: Ciphertext -> Plaintext live sync
  const cipherEl = $<HTMLTextAreaElement>('ciphertext');
  cipherEl.addEventListener('input', () => {
    if (isSyncing) return;
    window.clearTimeout(cipherTimer);
    cipherTimer = window.setTimeout(syncFromCiphertext, 40);
  });

  $<HTMLButtonElement>('btn-copy-cipher').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (await copyToClipboard(cipherEl.value)) {
      flashCopied(btn);
    }
  });

  $<HTMLButtonElement>('btn-clear-cipher').addEventListener('click', () => {
    window.clearTimeout(plainTimer);
    window.clearTimeout(cipherTimer);
    isSyncing = true;
    cipherEl.value = '';
    plainEl.value = '';
    isSyncing = false;
    lastEditSource = null;
    clearPill('plain-status');
    clearPill('cipher-status');
  });

  window.addEventListener('beforeunload', () => {
    if (myKeyPair) {
      zeroize(myKeyPair.secretKey);
      myKeyPair = null;
    }
  });

  regenerateKeyPair();
  applyLocale(currentLocale);
}

init();
