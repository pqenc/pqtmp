export type Locale = 'en' | 'zh' | 'ja';

export interface Translations {
  htmlLang: string;
  pageTitle: string;
  headerBadge: string;

  myHandshakeTitle: string;
  peerHandshakeTitle: string;
  plaintextTitle: string;
  ciphertextTitle: string;
  filesTitle: string;

  btnCopy: string;
  btnCopied: string;
  btnPaste: string;
  btnNew: string;
  btnClear: string;

  myStatusHello: string;
  myStatusReplyReady: string;
  myStatusSessionActive: string;
  peerHandshakePlaceholder: string;
  plaintextPlaceholder: string;
  ciphertextPlaceholder: string;

  sasBarLabel: string;
  sasCopyTitle: string;
  statusSessionReady: string;
  statusOwnHello: string;
  statusMismatchedReply: string;
  statusInvalidPacket: string;
  statusNeedSession: string;
  statusEncrypted: (chars: number) => string;
  statusDecrypted: string;
  statusDecryptFailed: string;

  encFileDropTitle: string;
  encFileDropHint: string;
  decFileDropTitle: string;
  decFileDropHint: string;
  fileNeedSession: string;
  fileEncryptedOk: (opaqueName: string, sizeText: string) => string;
  fileDecryptedOk: (origName: string, sizeText: string) => string;
  fileEncryptFailed: string;
  fileDecryptFailed: string;

  footerNotice: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'PQTmp — Offline Ephemeral Post-Quantum Encryption',
    headerBadge: '1-RTT X-Wing (X25519 + ML-KEM-768) · Compact AES-256-GCM · Offline',

    myHandshakeTitle: 'My Handshake',
    peerHandshakeTitle: 'Peer Handshake',
    plaintextTitle: 'Plaintext',
    ciphertextTitle: 'Compact Ciphertext (PQT2)',
    filesTitle: 'Encrypted Files (Filename Hidden)',

    btnCopy: 'Copy',
    btnCopied: 'Copied',
    btnPaste: 'Paste',
    btnNew: 'New Session',
    btnClear: 'Clear',

    myStatusHello: 'HELLO · Send to peer',
    myStatusReplyReady: 'REPLY Ready · Send back to peer',
    myStatusSessionActive: 'Session Active',
    peerHandshakePlaceholder: 'Paste peer PQTMP HELLO or PQTMP REPLY here...',
    plaintextPlaceholder: 'Type or paste plaintext — encrypts into a compact PQT2 ciphertext...',
    ciphertextPlaceholder: 'Compact PQT2:... ciphertext appears here, or paste peer ciphertext to decrypt...',

    sasBarLabel: 'Session Verification Code (compare out-of-band to rule out MITM):',
    sasCopyTitle: 'Click to copy session verification code',
    statusSessionReady: 'Connected',
    statusOwnHello: 'Own HELLO pasted',
    statusMismatchedReply: 'Reply belongs to another session',
    statusInvalidPacket: 'Invalid handshake',
    statusNeedSession: 'Complete 1-RTT handshake above first',
    statusEncrypted: (chars) => `Encrypted · ${chars} chars`,
    statusDecrypted: 'Decrypted',
    statusDecryptFailed: 'Cannot decrypt',

    encFileDropTitle: 'Encrypt File',
    encFileDropHint: 'Drop or click any file → random .enc',
    decFileDropTitle: 'Decrypt .enc File',
    decFileDropHint: 'Drop or click .enc → restores filename',
    fileNeedSession: 'Complete the 1-RTT session handshake above before encrypting or decrypting files.',
    fileEncryptedOk: (opaqueName, sizeText) => `Saved ${opaqueName} (${sizeText}) — original filename encrypted inside.`,
    fileDecryptedOk: (origName, sizeText) => `Decrypted "${origName}" (${sizeText}).`,
    fileEncryptFailed: 'File encryption failed.',
    fileDecryptFailed: 'File decryption failed: wrong session or corrupted file.',

    footerNotice: "Zero network (CSP default-src 'none') · Ephemeral session keys stay in RAM only and are wiped on tab close · Compare the 12-char session code out-of-band.",
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: 'PQTmp — 离线临时抗量子加密',
    headerBadge: '一次 X-Wing 握手 · 短 AES-256-GCM 密文 · 零留痕纯离线',

    myHandshakeTitle: '我的握手码',
    peerHandshakeTitle: '对方握手码',
    plaintextTitle: '明文',
    ciphertextTitle: '短密文（PQT2）',
    filesTitle: '文件加密 / 解密（隐藏原文件名）',

    btnCopy: '复制',
    btnCopied: '已复制',
    btnPaste: '粘贴',
    btnNew: '新建会话',
    btnClear: '清空',

    myStatusHello: 'HELLO · 复制发给对方发起握手',
    myStatusReplyReady: 'REPLY 回执已生成 · 复制发回对方',
    myStatusSessionActive: '会话已建立',
    peerHandshakePlaceholder: '粘贴对方发来的 PQTMP HELLO 或 PQTMP REPLY...',
    plaintextPlaceholder: '输入或粘贴明文，自动加密同步为右侧极短的 PQT2 密文...',
    ciphertextPlaceholder: '极短的 PQT2:... 密文自动显示于此，也可直接粘贴收到的密文自动解密...',

    sasBarLabel: '会话防中间人核验码（通过语音 / 独立渠道核对一次，一致即无中间人）：',
    sasCopyTitle: '点击复制会话核验码',
    statusSessionReady: '已建立会话',
    statusOwnHello: '贴入了本方自己的 HELLO',
    statusMismatchedReply: '回执与当前会话不匹配',
    statusInvalidPacket: '握手码格式无效',
    statusNeedSession: '请先在上方完成一次握手',
    statusEncrypted: (chars) => `已加密 · ${chars} 字符`,
    statusDecrypted: '已解密',
    statusDecryptFailed: '无法解密',

    encFileDropTitle: '加密任意文件',
    encFileDropHint: '点击或拖拽文件 → 随机名 .enc',
    decFileDropTitle: '解密 .enc 文件',
    decFileDropHint: '点击或拖拽 .enc → 自动还原原文件名',
    fileNeedSession: '请先在上方完成一次会话握手，再加密或解密文件。',
    fileEncryptedOk: (opaqueName, sizeText) => `已加密下载 ${opaqueName}（${sizeText}），原文件名已隐藏在密文内。`,
    fileDecryptedOk: (origName, sizeText) => `已解密并还原文件名「${origName}」（${sizeText}）。`,
    fileEncryptFailed: '文件加密失败。',
    fileDecryptFailed: '文件解密失败：非当前会话或文件已损坏。',

    footerNotice: "零网络请求（CSP default-src 'none'）· 临时会话密钥仅存于内存，关闭页面即销毁，不留任何本地秘密 · 请通过独立渠道核对 12 位会话核验码防中间人。",
  },

  ja: {
    htmlLang: 'ja',
    pageTitle: 'PQTmp — オフライン一時耐量子暗号',
    headerBadge: '1-RTT X-Wing (X25519 + ML-KEM-768) · 短縮 AES-256-GCM · オフライン',

    myHandshakeTitle: '自分のハンドシェイク',
    peerHandshakeTitle: '相手のハンドシェイク',
    plaintextTitle: '平文',
    ciphertextTitle: '短縮暗号文（PQT2）',
    filesTitle: 'ファイル暗号化 / 復号（ファイル名秘匿）',

    btnCopy: 'コピー',
    btnCopied: 'コピー済',
    btnPaste: '貼付',
    btnNew: '新規セッション',
    btnClear: 'クリア',

    myStatusHello: 'HELLO · 相手へ送信して開始',
    myStatusReplyReady: 'REPLY 準備完了 · 相手へ返送',
    myStatusSessionActive: 'セッション確立済',
    peerHandshakePlaceholder: '相手の PQTMP HELLO または PQTMP REPLY を貼り付け...',
    plaintextPlaceholder: '平文を入力または貼り付けると、短い PQT2 暗号文へ自動同期されます...',
    ciphertextPlaceholder: '短い PQT2:... 暗号文がここに同期されます。受信した暗号文を貼ると自動復号されます...',

    sasBarLabel: 'セッション検証コード（中間者攻撃を防ぐため別経路で一度照合してください）：',
    sasCopyTitle: 'クリックしてセッション検証コードをコピー',
    statusSessionReady: '接続済',
    statusOwnHello: '自分の HELLO です',
    statusMismatchedReply: '別セッションの REPLY です',
    statusInvalidPacket: '無効なハンドシェイク',
    statusNeedSession: '先に上の 1-RTT ハンドシェイクを完了してください',
    statusEncrypted: (chars) => `暗号化済 · ${chars} 文字`,
    statusDecrypted: '復号済',
    statusDecryptFailed: '復号できません',

    encFileDropTitle: 'ファイルを暗号化',
    encFileDropHint: 'ドラッグまたはクリック → ランダム名 .enc',
    decFileDropTitle: '.enc を復号',
    decFileDropHint: 'ドラッグまたはクリック → 元のファイル名を復元',
    fileNeedSession: 'ファイルを暗号化・復号する前に、上の 1-RTT ハンドシェイクを完了してください。',
    fileEncryptedOk: (opaqueName, sizeText) => `${opaqueName}（${sizeText}）を保存しました（元のファイル名は暗号化済み）。`,
    fileDecryptedOk: (origName, sizeText) => `「${origName}」（${sizeText}）を復号して復元しました。`,
    fileEncryptFailed: 'ファイルの暗号化に失敗しました。',
    fileDecryptFailed: 'ファイルの復号に失敗しました（セッション不一致または破損）。',

    footerNotice: "外部通信ゼロ（CSP default-src 'none'）· セッション鍵はメモリ内のみでタブ終了時に消去 · 別経路で12文字のセッション検証コードを照合してください。",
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
