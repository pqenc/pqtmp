import {
  decryptMessage,
  encryptMessage,
  exportPrivateKey,
  generateKeyPair,
  importPrivateKey,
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

let activeKeyPair: KeyPair | null = null;
let currentLocale: Locale = detectInitialLocale();
let lastEncStats: { chars: number; ms: number } | null = null;

type StatusType = 'ok' | 'err' | 'info';
const activeStatuses = new Map<string, { type: StatusType; render: (t: Translations) => string }>();

function t(): Translations {
  return TRANSLATIONS[currentLocale];
}

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: #${id}`);
  return el;
}

function showStatus(id: string, type: StatusType, render: (tr: Translations) => string): void {
  activeStatuses.set(id, { type, render });
  const el = $(id);
  el.className = `status show ${type}`;
  el.textContent = render(t());
}

function clearStatus(id: string): void {
  activeStatuses.delete(id);
  const el = $(id);
  el.className = 'status';
  el.textContent = '';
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
    if (typeof val === 'string') {
      el.textContent = val;
    }
  });

  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder as keyof Translations | undefined;
    if (!key) return;
    const val = tr[key];
    if (typeof val === 'string') {
      el.placeholder = val;
    }
  });

  renderIdentity();

  if (lastEncStats) {
    $('enc-meta').textContent = tr.msgEncMeta(lastEncStats.chars, lastEncStats.ms);
  }

  for (const [id, entry] of activeStatuses.entries()) {
    const el = $(id);
    el.className = `status show ${entry.type}`;
    el.textContent = entry.render(tr);
  }
}

async function copyText(
  text: string,
  statusId: string,
  getLabel: (tr: Translations) => string,
): Promise<void> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showStatus(statusId, 'ok', (tr) => tr.msgCopied(getLabel(tr)));
  } catch {
    showStatus(statusId, 'err', (tr) => tr.msgCopyFailed(getLabel(tr)));
  }
}

function downloadText(filename: string, content: string): void {
  const blob = new Blob([content + '\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function renderIdentity(): void {
  const tr = t();
  const dot = $('id-dot');
  const label = $('id-label');
  const fp = $('id-fp');
  const clearBtn = $('btn-clear-mem');
  const activeSection = $('active-key-section');

  if (!activeKeyPair) {
    dot.classList.remove('active');
    label.textContent = tr.idUnloaded;
    fp.textContent = tr.idUnloadedSub;
    clearBtn.classList.add('hidden');
    activeSection.classList.add('hidden');
    ($('my-pubkey') as HTMLTextAreaElement).value = '';
    ($('exported-priv') as HTMLTextAreaElement).value = '';
    $('exported-priv-wrap').classList.add('hidden');
    return;
  }

  dot.classList.add('active');
  label.textContent = tr.idLoaded;
  fp.textContent = activeKeyPair.fingerprint.short;
  clearBtn.classList.remove('hidden');
  activeSection.classList.remove('hidden');

  $('my-fp-short').textContent = activeKeyPair.fingerprint.short;
  $('my-fp-full').textContent = `SHA-256: ${activeKeyPair.fingerprint.full}`;
  ($('my-pubkey') as HTMLTextAreaElement).value = activeKeyPair.publicKeyArmor;
  $('my-pub-meta').textContent = tr.msgPubMeta(
    activeKeyPair.publicKey.length,
    activeKeyPair.publicKeyArmor.length,
  );
}

function setActiveKeyPair(next: KeyPair | null): void {
  if (activeKeyPair) {
    zeroize(activeKeyPair.secretKey);
  }
  activeKeyPair = next;
  renderIdentity();
}

function initLanguageSwitcher(): void {
  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang as Locale | undefined;
      if (lang && lang in TRANSLATIONS) {
        applyLocale(lang);
      }
    });
  });
}

function initTabs(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
  const panels = document.querySelectorAll<HTMLElement>('.panel');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      panels.forEach((p) => p.classList.toggle('active', p.id === `panel-${target}`));
    });
  });
}

function initKeysTab(): void {
  $('btn-keygen').addEventListener('click', () => {
    clearStatus('keys-status');
    const t0 = performance.now();
    const kp = generateKeyPair();
    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    setActiveKeyPair(kp);
    ($('exported-priv') as HTMLTextAreaElement).value = '';
    $('exported-priv-wrap').classList.add('hidden');
    showStatus('keys-status', 'ok', (tr) => tr.msgKeygenOk(elapsed));
  });

  $('btn-clear-mem').addEventListener('click', () => {
    setActiveKeyPair(null);
    ($('dec-plaintext') as HTMLTextAreaElement).value = '';
    $('dec-output-wrap').classList.add('hidden');
    showStatus('keys-status', 'info', (tr) => tr.msgClearedMem);
  });

  $('btn-copy-fp').addEventListener('click', () => {
    if (activeKeyPair) {
      void copyText(activeKeyPair.fingerprint.short, 'keys-status', (tr) => tr.labelFingerprint);
    }
  });

  $('btn-copy-pub').addEventListener('click', () => {
    if (activeKeyPair) {
      void copyText(activeKeyPair.publicKeyArmor, 'keys-status', (tr) => tr.labelPublicKey);
    }
  });

  $('btn-dl-pub').addEventListener('click', () => {
    if (activeKeyPair) {
      const tag = activeKeyPair.fingerprint.short.slice(0, 9).toLowerCase();
      downloadText(`pqenc-${tag}.pub`, activeKeyPair.publicKeyArmor);
    }
  });

  $('btn-export-priv').addEventListener('click', async () => {
    if (!activeKeyPair) return;
    const passInput = $('export-pass') as HTMLInputElement;
    const passphrase = passInput.value;
    if (passphrase.length < 8) {
      showStatus('keys-status', 'err', (tr) => tr.msgExportPassTooShort);
      return;
    }
    const btn = $('btn-export-priv') as HTMLButtonElement;
    btn.disabled = true;
    showStatus('keys-status', 'info', (tr) => tr.msgExporting);
    try {
      const armored = await exportPrivateKey(activeKeyPair.secretKey, passphrase);
      ($('exported-priv') as HTMLTextAreaElement).value = armored;
      $('exported-priv-wrap').classList.remove('hidden');
      passInput.value = '';
      showStatus('keys-status', 'ok', (tr) => tr.msgExportOk);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      showStatus('keys-status', 'err', (tr) => (detail ? `${tr.msgExportFail} (${detail})` : tr.msgExportFail));
    } finally {
      btn.disabled = false;
    }
  });

  $('btn-copy-priv').addEventListener('click', () => {
    const val = ($('exported-priv') as HTMLTextAreaElement).value;
    if (val) void copyText(val, 'keys-status', (tr) => tr.labelPrivateKey);
  });

  $('btn-dl-priv').addEventListener('click', () => {
    const val = ($('exported-priv') as HTMLTextAreaElement).value;
    if (val && activeKeyPair) {
      const tag = activeKeyPair.fingerprint.short.slice(0, 9).toLowerCase();
      downloadText(`pqenc-${tag}.key`, val);
    }
  });

  $('btn-load-keyfile').addEventListener('click', () => {
    ($('file-key-input') as HTMLInputElement).click();
  });

  $('file-key-input').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    ($('import-priv') as HTMLTextAreaElement).value = text.trim();
    input.value = '';
    const fileName = file.name;
    showStatus('import-status', 'info', (tr) => tr.msgLoadedKeyFile(fileName));
  });

  $('btn-import-priv').addEventListener('click', async () => {
    const armor = ($('import-priv') as HTMLTextAreaElement).value;
    const passInput = $('import-pass') as HTMLInputElement;
    const passphrase = passInput.value;

    if (!armor.trim()) {
      showStatus('import-status', 'err', (tr) => tr.msgImportNeedArmor);
      return;
    }
    if (!passphrase) {
      showStatus('import-status', 'err', (tr) => tr.msgImportNeedPass);
      return;
    }

    const btn = $('btn-import-priv') as HTMLButtonElement;
    btn.disabled = true;
    showStatus('import-status', 'info', (tr) => tr.msgImporting);
    try {
      const kp = await importPrivateKey(armor, passphrase);
      setActiveKeyPair(kp);
      passInput.value = '';
      const shortFp = kp.fingerprint.short;
      showStatus('import-status', 'ok', (tr) => tr.msgImportOk(shortFp));
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      showStatus('import-status', 'err', (tr) => (detail ? `${tr.msgImportFail} (${detail})` : tr.msgImportFail));
    } finally {
      btn.disabled = false;
    }
  });
}

function initEncryptTab(): void {
  const pubInput = $('enc-recipient-pub') as HTMLTextAreaElement;
  const fpBox = $('enc-fp-box');
  const fpShort = $('enc-fp-short');
  const fpFull = $('enc-fp-full');

  pubInput.addEventListener('input', () => {
    const raw = pubInput.value.trim();
    if (!raw) {
      fpBox.classList.add('hidden');
      clearStatus('enc-status');
      return;
    }
    try {
      const { fingerprint } = parsePublicKey(raw);
      fpShort.textContent = fingerprint.short;
      fpFull.textContent = `SHA-256: ${fingerprint.full}`;
      fpBox.classList.remove('hidden');
      clearStatus('enc-status');
    } catch {
      fpBox.classList.add('hidden');
    }
  });

  $('btn-encrypt').addEventListener('click', () => {
    clearStatus('enc-status');
    const pubArmor = pubInput.value.trim();
    const plaintext = ($('enc-plaintext') as HTMLTextAreaElement).value;

    if (!pubArmor) {
      showStatus('enc-status', 'err', (tr) => tr.msgEncNeedPub);
      return;
    }
    if (!plaintext) {
      showStatus('enc-status', 'err', (tr) => tr.msgEncNeedPlain);
      return;
    }

    try {
      const t0 = performance.now();
      const { fingerprint } = parsePublicKey(pubArmor);
      const armored = encryptMessage(pubArmor, plaintext);
      const elapsed = Math.max(1, Math.round(performance.now() - t0));

      ($('enc-ciphertext') as HTMLTextAreaElement).value = armored;
      $('enc-output-wrap').classList.remove('hidden');
      lastEncStats = { chars: armored.length, ms: elapsed };
      $('enc-meta').textContent = t().msgEncMeta(armored.length, elapsed);
      const shortFp = fingerprint.short;
      showStatus('enc-status', 'ok', (tr) => tr.msgEncOk(shortFp));
    } catch (err) {
      $('enc-output-wrap').classList.add('hidden');
      lastEncStats = null;
      const detail = err instanceof Error ? err.message : '';
      showStatus('enc-status', 'err', (tr) => (detail ? `${tr.msgEncFail} (${detail})` : tr.msgEncFail));
    }
  });

  $('btn-copy-ct').addEventListener('click', () => {
    const val = ($('enc-ciphertext') as HTMLTextAreaElement).value;
    if (val) void copyText(val, 'enc-status', (tr) => tr.labelCiphertext);
  });

  $('btn-enc-clear').addEventListener('click', () => {
    ($('enc-plaintext') as HTMLTextAreaElement).value = '';
    ($('enc-ciphertext') as HTMLTextAreaElement).value = '';
    $('enc-output-wrap').classList.add('hidden');
    lastEncStats = null;
    clearStatus('enc-status');
  });
}

function initDecryptTab(): void {
  $('btn-decrypt').addEventListener('click', () => {
    clearStatus('dec-status');
    if (!activeKeyPair) {
      showStatus('dec-status', 'err', (tr) => tr.msgDecNeedKey);
      return;
    }

    const ct = ($('dec-ciphertext') as HTMLTextAreaElement).value.trim();
    if (!ct) {
      showStatus('dec-status', 'err', (tr) => tr.msgDecNeedCt);
      return;
    }

    try {
      const t0 = performance.now();
      const plaintext = decryptMessage(activeKeyPair.secretKey, ct);
      const elapsed = Math.max(1, Math.round(performance.now() - t0));

      ($('dec-plaintext') as HTMLTextAreaElement).value = plaintext;
      $('dec-output-wrap').classList.remove('hidden');
      showStatus('dec-status', 'ok', (tr) => tr.msgDecOk(elapsed));
    } catch (err) {
      ($('dec-plaintext') as HTMLTextAreaElement).value = '';
      $('dec-output-wrap').classList.add('hidden');
      const detail = err instanceof Error ? err.message : '';
      showStatus('dec-status', 'err', (tr) => (detail ? `${tr.msgDecFail} (${detail})` : tr.msgDecFail));
    }
  });

  $('btn-copy-pt').addEventListener('click', () => {
    const val = ($('dec-plaintext') as HTMLTextAreaElement).value;
    if (val) void copyText(val, 'dec-status', (tr) => tr.labelPlaintext);
  });

  $('btn-dec-clear').addEventListener('click', () => {
    ($('dec-ciphertext') as HTMLTextAreaElement).value = '';
    ($('dec-plaintext') as HTMLTextAreaElement).value = '';
    $('dec-output-wrap').classList.add('hidden');
    clearStatus('dec-status');
  });
}

window.addEventListener('beforeunload', () => {
  if (activeKeyPair) {
    zeroize(activeKeyPair.secretKey);
    activeKeyPair = null;
  }
});

initLanguageSwitcher();
initTabs();
initKeysTab();
initEncryptTab();
initDecryptTab();
applyLocale(currentLocale);
