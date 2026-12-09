export type Locale = 'en' | 'zh' | 'ja';

export interface Translations {
  htmlLang: string;
  pageTitle: string;
  headerBadge: string;

  myPubTitle: string;
  peerPubTitle: string;
  plaintextTitle: string;
  ciphertextTitle: string;

  btnCopy: string;
  btnCopied: string;
  btnPaste: string;
  btnNew: string;
  btnClear: string;

  peerPubPlaceholder: string;
  plaintextPlaceholder: string;
  ciphertextPlaceholder: string;

  fpCopyTitle: string;
  statusInvalidKey: string;
  statusNeedPeerKey: string;
  statusEncrypted: string;
  statusDecrypted: string;
  statusDecryptFailed: string;

  footerNotice: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'PQEnc — Offline Post-Quantum Encryption',
    headerBadge: 'X-Wing (X25519 + ML-KEM-768) · AES-256-GCM · Offline',

    myPubTitle: 'My Public Key',
    peerPubTitle: 'Peer Public Key',
    plaintextTitle: 'Plaintext',
    ciphertextTitle: 'Ciphertext',

    btnCopy: 'Copy',
    btnCopied: 'Copied',
    btnPaste: 'Paste',
    btnNew: 'New',
    btnClear: 'Clear',

    peerPubPlaceholder: 'Paste peer PQENC PUBLIC KEY here...',
    plaintextPlaceholder: 'Type or paste plaintext here — automatically encrypted to ciphertext...',
    ciphertextPlaceholder: 'Encrypted output appears here, or paste received PQENC MESSAGE to decrypt...',

    fpCopyTitle: 'Click to copy short fingerprint',
    statusInvalidKey: 'Invalid key',
    statusNeedPeerKey: 'Need peer public key',
    statusEncrypted: 'Encrypted',
    statusDecrypted: 'Decrypted',
    statusDecryptFailed: 'Cannot decrypt',

    footerNotice: "Zero network (CSP default-src 'none') · Ephemeral private key stays in memory only and is wiped on tab close · Verify fingerprints out-of-band.",
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: 'PQEnc — 离线抗量子加密',
    headerBadge: 'X-Wing (X25519 + ML-KEM-768) · AES-256-GCM · 纯离线',

    myPubTitle: '我的公钥',
    peerPubTitle: '对方公钥',
    plaintextTitle: '明文',
    ciphertextTitle: '密文',

    btnCopy: '复制',
    btnCopied: '已复制',
    btnPaste: '粘贴',
    btnNew: '重新生成',
    btnClear: '清空',

    peerPubPlaceholder: '粘贴对方的 PQENC PUBLIC KEY...',
    plaintextPlaceholder: '输入或粘贴明文，自动加密同步到右侧密文框...',
    ciphertextPlaceholder: '加密结果自动显示于此，也可直接粘贴收到的 PQENC MESSAGE 自动解密...',

    fpCopyTitle: '点击复制短指纹',
    statusInvalidKey: '公钥格式无效',
    statusNeedPeerKey: '请先填入对方公钥',
    statusEncrypted: '已加密',
    statusDecrypted: '已解密',
    statusDecryptFailed: '无法解密',

    footerNotice: "零网络请求（CSP default-src 'none'）· 临时私钥仅存于内存且不可导出，关闭页面即销毁 · 请通过独立渠道核对公钥短指纹。",
  },

  ja: {
    htmlLang: 'ja',
    pageTitle: 'PQEnc — オフライン耐量子暗号',
    headerBadge: 'X-Wing (X25519 + ML-KEM-768) · AES-256-GCM · オフライン',

    myPubTitle: '自分の公開鍵',
    peerPubTitle: '相手の公開鍵',
    plaintextTitle: '平文',
    ciphertextTitle: '暗号文',

    btnCopy: 'コピー',
    btnCopied: 'コピー済',
    btnPaste: '貼付',
    btnNew: '再生成',
    btnClear: 'クリア',

    peerPubPlaceholder: '相手の PQENC PUBLIC KEY を貼り付け...',
    plaintextPlaceholder: '平文を入力または貼り付けると、右の暗号文へ自動同期されます...',
    ciphertextPlaceholder: '暗号文がここに同期されます。受信した PQENC MESSAGE を貼り付けると自動復号されます...',

    fpCopyTitle: 'クリックして短縮フィンガープリントをコピー',
    statusInvalidKey: '無効な公開鍵',
    statusNeedPeerKey: '相手の公開鍵が必要',
    statusEncrypted: '暗号化済',
    statusDecrypted: '復号済',
    statusDecryptFailed: '復号できません',

    footerNotice: "外部通信ゼロ（CSP default-src 'none'）· 一時秘密鍵はメモリ内のみでエクスポート不可、タブを閉じると消去 · 別経路で指紋を照合してください。",
  },
};

export function detectInitialLocale(): Locale {
  const langs = typeof navigator !== 'undefined'
    ? (navigator.languages?.length ? navigator.languages : [navigator.language])
    : [];
  for (const raw of langs) {
    const lang = (raw || '').toLowerCase();
    if (lang.startsWith('zh')) return 'zh';
    if (lang.startsWith('ja')) return 'ja';
    if (lang.startsWith('en')) return 'en';
  }
  return 'en';
}
