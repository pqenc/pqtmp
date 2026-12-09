import {
  acceptReply,
  createHello,
  decryptSessionFile,
  decryptSessionText,
  detectHandshakeKind,
  encryptSessionFile,
  encryptSessionText,
  respondToHello,
  zeroizeHello,
  zeroizeSession,
  type LocalHello,
  type SessionKeys,
} from '../crypto.ts';
import {
  detectInitialLocale,
  TRANSLATIONS,
  type Locale,
  type Translations,
} from './i18n.ts';

let localHello: LocalHello | null = null;
let activeSession: SessionKeys | null = null;
let myHandshakeMode: 'hello' | 'reply' | 'active' = 'hello';
let currentLocale: Locale = detectInitialLocale();
let lastEditSource: 'plaintext' | 'ciphertext' | null = null;
let isSyncing = false;
let plainSyncSeq = 0;
let cipherSyncSeq = 0;
let plainTimer: number | undefined;
let cipherTimer: number | undefined;

type PillKind = 'ok' | 'info' | 'warn' | 'err';
const pillState = new Map<string, { kind: PillKind; render: (tr: Translations) => string; title?: string }>();
let fileStatusState: { kind: PillKind; render: (tr: Translations) => string } | null = null;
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

function setFileStatus(kind: PillKind, render: (tr: Translations) => string): void {
  fileStatusState = { kind, render };
  const el = $('file-status');
  el.className = `file-msg ${kind}`;
  el.textContent = render(t());
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

function downloadBlob(filename: string, bytes: Uint8Array): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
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

function renderSasBar(): void {
  const bar = $('sas-bar');
  const codeBtn = $<HTMLButtonElement>('sas-code');
  if (activeSession) {
    bar.classList.remove('hidden');
    codeBtn.textContent = activeSession.sas;
    codeBtn.title = `${t().sasCopyTitle}\nFull SAS: ${activeSession.sasFull}`;
  } else {
    bar.classList.add('hidden');
    codeBtn.textContent = '';
    codeBtn.title = '';
  }
}

function replaceActiveSession(next: SessionKeys | null): void {
  if (activeSession) {
    zeroizeSession(activeSession);
  }
  activeSession = next;
  renderSasBar();
}

function renderMyHandshakeStatus(): void {
  if (myHandshakeMode === 'hello') {
    setPill('my-hs-status', 'info', (tr) => tr.myStatusHello);
  } else if (myHandshakeMode === 'reply') {
    setPill('my-hs-status', 'ok', (tr) => tr.myStatusReplyReady);
  } else {
    setPill('my-hs-status', 'ok', (tr) => tr.myStatusSessionActive);
  }
}

function startNewSession(): void {
  if (localHello) {
    zeroizeHello(localHello);
  }
  replaceActiveSession(null);
  localHello = createHello();
  myHandshakeMode = 'hello';

  $<HTMLTextAreaElement>('my-hs').value = localHello.armor;
  $<HTMLTextAreaElement>('peer-hs').value = '';
  renderMyHandshakeStatus();
  clearPill('peer-hs-status');

  window.clearTimeout(plainTimer);
  window.clearTimeout(cipherTimer);
  plainSyncSeq++;
  cipherSyncSeq++;
  isSyncing = true;
  $<HTMLTextAreaElement>('plaintext').value = '';
  $<HTMLTextAreaElement>('ciphertext').value = '';
  isSyncing = false;
  lastEditSource = null;
  clearPill('plain-status');
  clearPill('cipher-status');
}

function handlePeerHandshakeInput(): void {
  const raw = $<HTMLTextAreaElement>('peer-hs').value.trim();
  if (!raw) {
    replaceActiveSession(null);
    clearPill('peer-hs-status');
    if (localHello) {
      myHandshakeMode = 'hello';
      $<HTMLTextAreaElement>('my-hs').value = localHello.armor;
      renderMyHandshakeStatus();
    }
    return;
  }

  const kind = detectHandshakeKind(raw);
  try {
    if (kind === 'hello') {
      if (localHello && raw === localHello.armor.trim()) {
        throw new Error('OWN_HELLO');
      }
      const { replyArmor, session } = respondToHello(raw);
      replaceActiveSession(session);
      myHandshakeMode = 'reply';
      $<HTMLTextAreaElement>('my-hs').value = replyArmor;
      renderMyHandshakeStatus();
      setPill('peer-hs-status', 'ok', (tr) => tr.statusSessionReady);
    } else if (kind === 'reply') {
      if (!localHello) {
        throw new Error('No pending local HELLO');
      }
      const session = acceptReply(localHello, raw);
      replaceActiveSession(session);
      myHandshakeMode = 'active';
      renderMyHandshakeStatus();
      setPill('peer-hs-status', 'ok', (tr) => tr.statusSessionReady);
    } else {
      throw new Error('Invalid handshake packet');
    }

    if ($<HTMLTextAreaElement>('plaintext').value && lastEditSource !== 'ciphertext') {
      const seq = ++plainSyncSeq;
      syncFromPlaintext(seq);
    } else if ($<HTMLTextAreaElement>('ciphertext').value.trim() && lastEditSource === 'ciphertext') {
      const seq = ++cipherSyncSeq;
      syncFromCiphertext(seq);
    }
  } catch (err) {
    replaceActiveSession(null);
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'OWN_HELLO') {
      setPill('peer-hs-status', 'err', (tr) => tr.statusOwnHello);
    } else if (msg.includes('Mismatched reply')) {
      setPill('peer-hs-status', 'err', (tr) => tr.statusMismatchedReply);
    } else {
      setPill('peer-hs-status', 'err', (tr) => tr.statusInvalidPacket);
    }
  }
}

function syncFromPlaintext(seq: number): void {
  if (isSyncing || seq !== plainSyncSeq) return;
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

  if (!activeSession) {
    isSyncing = true;
    cipherEl.value = '';
    isSyncing = false;
    setPill('cipher-status', 'warn', (tr) => tr.statusNeedSession);
    return;
  }

  try {
    const token = encryptSessionText(activeSession, plain);
    isSyncing = true;
    cipherEl.value = token;
    isSyncing = false;
    const len = token.length;
    setPill('cipher-status', 'ok', (tr) => tr.statusEncrypted(len));
  } catch {
    isSyncing = true;
    cipherEl.value = '';
    isSyncing = false;
    setPill('cipher-status', 'err', (tr) => tr.statusDecryptFailed);
  }
}

function syncFromCiphertext(seq: number): void {
  if (isSyncing || seq !== cipherSyncSeq) return;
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

  if (!activeSession) {
    isSyncing = true;
    plainEl.value = '';
    isSyncing = false;
    clearPill('plain-status');
    setPill('cipher-status', 'warn', (tr) => tr.statusNeedSession);
    return;
  }

  try {
    const decrypted = decryptSessionText(activeSession, cipher);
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

async function handleEncryptFile(file: File): Promise<void> {
  if (!activeSession) {
    setFileStatus('warn', (tr) => tr.fileNeedSession);
    return;
  }
  try {
    const buf = await file.arrayBuffer();
    const { encryptedBytes, downloadFilename } = encryptSessionFile(
      activeSession,
      file.name,
      new Uint8Array(buf),
    );
    downloadBlob(downloadFilename, encryptedBytes);
    const sizeText = formatSize(encryptedBytes.byteLength);
    setFileStatus('ok', (tr) => tr.fileEncryptedOk(downloadFilename, sizeText));
  } catch {
    setFileStatus('err', (tr) => tr.fileEncryptFailed);
  }
}

async function handleDecryptFile(file: File): Promise<void> {
  if (!activeSession) {
    setFileStatus('warn', (tr) => tr.fileNeedSession);
    return;
  }
  try {
    const buf = await file.arrayBuffer();
    const { filename, fileBytes } = decryptSessionFile(activeSession, new Uint8Array(buf));
    downloadBlob(filename, fileBytes);
    const sizeText = formatSize(fileBytes.byteLength);
    setFileStatus('ok', (tr) => tr.fileDecryptedOk(filename, sizeText));
  } catch {
    setFileStatus('err', (tr) => tr.fileDecryptFailed);
  }
}

function wireDropZone(
  dropId: string,
  inputId: string,
  handler: (file: File) => Promise<void>,
): void {
  const drop = $(dropId);
  const input = $<HTMLInputElement>(inputId);

  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void handler(file);
  });

  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    const file = e.dataTransfer?.files?.[0];
    if (file) void handler(file);
  });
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
    const val = tr[key];
    if (typeof val === 'string') el.textContent = val;
  });

  document.querySelectorAll<HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder as keyof Translations | undefined;
    if (!key) return;
    const val = tr[key];
    if (typeof val === 'string') el.placeholder = val;
  });

  renderSasBar();

  for (const [id, entry] of pillState.entries()) {
    const el = $(id);
    el.className = `pill ${entry.kind}`;
    el.textContent = entry.render(tr);
    el.title = entry.title ?? '';
  }

  if (fileStatusState) {
    const el = $('file-status');
    el.className = `file-msg ${fileStatusState.kind}`;
    el.textContent = fileStatusState.render(tr);
  }
}

function init(): void {
  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang as Locale | undefined;
      if (lang && lang in TRANSLATIONS) applyLocale(lang);
    });
  });

  $<HTMLButtonElement>('sas-code').addEventListener('click', async () => {
    if (!activeSession) return;
    const btn = $<HTMLButtonElement>('sas-code');
    if (await copyToClipboard(activeSession.sas)) {
      btn.textContent = t().btnCopied;
      window.setTimeout(() => {
        if (activeSession) btn.textContent = activeSession.sas;
      }, 1200);
    }
  });

  $<HTMLButtonElement>('btn-new-session').addEventListener('click', startNewSession);
  $<HTMLButtonElement>('btn-copy-my-hs').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (await copyToClipboard($<HTMLTextAreaElement>('my-hs').value)) {
      flashCopied(btn);
    }
  });

  const peerHsEl = $<HTMLTextAreaElement>('peer-hs');
  peerHsEl.addEventListener('input', handlePeerHandshakeInput);

  $<HTMLButtonElement>('btn-paste-peer-hs').addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          peerHsEl.value = text.trim();
          handlePeerHandshakeInput();
          return;
        }
      }
    } catch {
      // Clipboard read may be unavailable on file://; focus for manual paste.
    }
    peerHsEl.focus();
  });

  $<HTMLButtonElement>('btn-clear-peer-hs').addEventListener('click', () => {
    peerHsEl.value = '';
    handlePeerHandshakeInput();
  });

  const plainEl = $<HTMLTextAreaElement>('plaintext');
  plainEl.addEventListener('input', () => {
    if (isSyncing) return;
    const seq = ++plainSyncSeq;
    window.clearTimeout(plainTimer);
    plainTimer = window.setTimeout(() => syncFromPlaintext(seq), 50);
  });

  $<HTMLButtonElement>('btn-copy-plain').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (await copyToClipboard(plainEl.value)) {
      flashCopied(btn);
    }
  });

  const clearBothText = (): void => {
    window.clearTimeout(plainTimer);
    window.clearTimeout(cipherTimer);
    plainSyncSeq++;
    cipherSyncSeq++;
    isSyncing = true;
    plainEl.value = '';
    $<HTMLTextAreaElement>('ciphertext').value = '';
    isSyncing = false;
    lastEditSource = null;
    clearPill('plain-status');
    clearPill('cipher-status');
  };

  $<HTMLButtonElement>('btn-clear-plain').addEventListener('click', clearBothText);

  const cipherEl = $<HTMLTextAreaElement>('ciphertext');
  cipherEl.addEventListener('input', () => {
    if (isSyncing) return;
    const seq = ++cipherSyncSeq;
    window.clearTimeout(cipherTimer);
    cipherTimer = window.setTimeout(() => syncFromCiphertext(seq), 40);
  });

  $<HTMLButtonElement>('btn-copy-cipher').addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (await copyToClipboard(cipherEl.value)) {
      flashCopied(btn);
    }
  });

  $<HTMLButtonElement>('btn-clear-cipher').addEventListener('click', clearBothText);

  wireDropZone('enc-file-drop', 'enc-file-input', handleEncryptFile);
  wireDropZone('dec-file-drop', 'dec-file-input', handleDecryptFile);

  window.addEventListener('beforeunload', () => {
    if (localHello) {
      zeroizeHello(localHello);
      localHello = null;
    }
    if (activeSession) {
      zeroizeSession(activeSession);
      activeSession = null;
    }
  });

  startNewSession();
  applyLocale(currentLocale);
}

init();
