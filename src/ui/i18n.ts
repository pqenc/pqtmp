export type Locale = 'en' | 'zh' | 'ja';

export interface Translations {
  htmlLang: string;
  pageTitle: string;
  subtitle: string;
  badgeHybrid: string;
  badgeZeroNet: string;
  idUnloaded: string;
  idUnloadedSub: string;
  idLoaded: string;
  btnClearMem: string;
  tabKeys: string;
  tabEncrypt: string;
  tabDecrypt: string;

  keysCardTitle: string;
  keysCardDesc: string;
  btnKeygen: string;
  myFpLabel: string;
  btnCopyFp: string;
  myPubLabel: string;
  btnCopyPub: string;
  btnDlPub: string;
  exportPrivLabel: string;
  exportPassPlaceholder: string;
  btnExportPriv: string;
  btnCopyPriv: string;
  btnDlPriv: string;

  importCardTitle: string;
  importCardDescBefore: string;
  importCardDescMid: string;
  importCardDescAfter: string;
  importPrivLabel: string;
  importPassPlaceholder: string;
  btnImportPriv: string;
  btnLoadKeyfile: string;

  encCardTitle: string;
  encCardDesc: string;
  encRecipientPubLabel: string;
  encFpRecognized: string;
  encPlaintextLabel: string;
  encPlaintextPlaceholder: string;
  btnEncrypt: string;
  btnClear: string;
  encCiphertextLabel: string;
  btnCopyCt: string;

  decCardTitle: string;
  decCardDescBefore: string;
  decCardDescAfter: string;
  decCiphertextLabel: string;
  btnDecrypt: string;
  decPlaintextLabel: string;
  btnCopyPt: string;

  footerTitle: string;
  footerPart1: string;
  footerPart2: string;
  footerPart3: string;
  footerPart4: string;
  footerStrong: string;
  footerPart5: string;
  footerPart6: string;

  labelFingerprint: string;
  labelPublicKey: string;
  labelPrivateKey: string;
  labelCiphertext: string;
  labelPlaintext: string;

  msgCopied: (label: string) => string;
  msgCopyFailed: (label: string) => string;
  msgPubMeta: (bytes: number, chars: number) => string;
  msgKeygenOk: (ms: number) => string;
  msgClearedMem: string;
  msgExportPassTooShort: string;
  msgExporting: string;
  msgExportOk: string;
  msgExportFail: string;
  msgLoadedKeyFile: (name: string) => string;
  msgImportNeedArmor: string;
  msgImportNeedPass: string;
  msgImporting: string;
  msgImportOk: (shortFp: string) => string;
  msgImportFail: string;
  msgEncNeedPub: string;
  msgEncNeedPlain: string;
  msgEncMeta: (chars: number, ms: number) => string;
  msgEncOk: (shortFp: string) => string;
  msgEncFail: string;
  msgDecNeedKey: string;
  msgDecNeedCt: string;
  msgDecOk: (ms: number) => string;
  msgDecFail: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'PQEnc — Offline Post-Quantum Hybrid Encryption',
    subtitle: 'Single-file offline post-quantum asymmetric encryption · Memory-only, zero network requests',
    badgeHybrid: 'X-Wing (X25519 + ML-KEM-768)',
    badgeZeroNet: 'CSP Zero-Network',
    idUnloaded: 'No private key loaded',
    idUnloadedSub: 'Generate or import a key',
    idLoaded: 'Private key in memory',
    btnClearMem: 'Clear Key',
    tabKeys: '1. My Keys',
    tabEncrypt: '2. Encrypt (Send)',
    tabDecrypt: '3. Decrypt (Receive)',

    keysCardTitle: 'Generate / View Identity',
    keysCardDesc: 'Generate a post-quantum hybrid key pair: share the public key freely online while keeping the private key strictly in memory.',
    btnKeygen: 'Generate New Key Pair',
    myFpLabel: 'My Public Key Fingerprint (verify first 16 chars via voice / out-of-band channel)',
    btnCopyFp: 'Copy Short Fingerprint',
    myPubLabel: 'My Public Key (send to others so they can encrypt to you)',
    btnCopyPub: 'Copy Public Key',
    btnDlPub: 'Download .pub',
    exportPrivLabel: 'Export Encrypted Private Key Backup (protected with scrypt + AES-256-GCM)',
    exportPassPlaceholder: 'Enter a strong passphrase to encrypt your private key backup',
    btnExportPriv: 'Export Encrypted Key',
    btnCopyPriv: 'Copy Encrypted Key',
    btnDlPriv: 'Download .key',

    importCardTitle: 'Import Encrypted Private Key',
    importCardDescBefore: 'Paste a previously exported ',
    importCardDescMid: ' block or open a local ',
    importCardDescAfter: ' file, then unlock it with your passphrase.',
    importPrivLabel: 'Encrypted Private Key',
    importPassPlaceholder: 'Enter private key passphrase',
    btnImportPriv: 'Unlock & Load',
    btnLoadKeyfile: 'Open .key File',

    encCardTitle: 'Encrypt Message for Recipient',
    encCardDesc: 'Paste the recipient public key, verify its short fingerprint to prevent MITM substitution, then encrypt your message.',
    encRecipientPubLabel: 'Recipient Public Key (PQENC PUBLIC KEY)',
    encFpRecognized: 'Recipient fingerprint detected (verify with recipient before sending):',
    encPlaintextLabel: 'Plaintext Message',
    encPlaintextPlaceholder: 'Enter confidential message...',
    btnEncrypt: 'Encrypt Message',
    btnClear: 'Clear',
    encCiphertextLabel: 'Ciphertext Output (safe to copy & paste over email, chat, or any untrusted channel)',
    btnCopyCt: 'Copy Ciphertext',

    decCardTitle: 'Decrypt Received Message',
    decCardDescBefore: 'Paste the received ',
    decCardDescAfter: ' block below to decrypt and verify integrity using the private key loaded in memory.',
    decCiphertextLabel: 'Ciphertext (PQENC MESSAGE)',
    btnDecrypt: 'Decrypt Message',
    decPlaintextLabel: 'Decrypted Plaintext (AES-256-GCM integrity verified)',
    btnCopyPt: 'Copy Plaintext',

    footerTitle: 'Security Notice:',
    footerPart1: ' This page enforces a strict CSP (',
    footerPart2: ') that blocks all network requests. Keys and plaintext are never written to ',
    footerPart3: ' or ',
    footerPart4: ' and are cleared when the tab closes. For best security, open this file offline in an ',
    footerStrong: 'incognito window with extensions disabled',
    footerPart5: ', and verify both the file ',
    footerPart6: ' hash and recipient fingerprint via an independent channel.',

    labelFingerprint: 'short fingerprint',
    labelPublicKey: 'public key',
    labelPrivateKey: 'encrypted private key',
    labelCiphertext: 'ciphertext',
    labelPlaintext: 'plaintext',

    msgCopied: (label) => `Copied ${label} to clipboard.`,
    msgCopyFailed: (label) => `Clipboard copy failed. Please select and copy the ${label} manually.`,
    msgPubMeta: (bytes, chars) => `${bytes} bytes / ${chars} chars`,
    msgKeygenOk: (ms) => `Generated X-Wing (X25519 + ML-KEM-768) key pair in ${ms} ms. Export an encrypted backup if you plan to reuse it.`,
    msgClearedMem: 'Cleared private key and decrypted plaintext from memory.',
    msgExportPassTooShort: 'Please enter a passphrase of at least 8 characters to protect your private key backup.',
    msgExporting: 'Encrypting private key with scrypt + AES-256-GCM...',
    msgExportOk: 'Encrypted private key backup generated. Store it safely and remember your passphrase.',
    msgExportFail: 'Failed to export private key.',
    msgLoadedKeyFile: (name) => `Loaded file "${name}". Enter your passphrase to unlock.`,
    msgImportNeedArmor: 'Please paste an encrypted private key or select a .key file first.',
    msgImportNeedPass: 'Please enter the private key passphrase.',
    msgImporting: 'Verifying passphrase and unlocking private key...',
    msgImportOk: (shortFp) => `Unlocked successfully! Active fingerprint: ${shortFp}`,
    msgImportFail: 'Failed to unlock private key.',
    msgEncNeedPub: 'Please paste the recipient public key first.',
    msgEncNeedPlain: 'Please enter a plaintext message to encrypt.',
    msgEncMeta: (chars, ms) => `${chars} chars · ${ms} ms`,
    msgEncOk: (shortFp) => `Encrypted successfully for recipient ${shortFp}. Ready to copy and send.`,
    msgEncFail: 'Encryption failed.',
    msgDecNeedKey: 'No private key loaded. Generate or import your private key in "1. My Keys" first.',
    msgDecNeedCt: 'Please paste the ciphertext message to decrypt.',
    msgDecOk: (ms) => `Decrypted and integrity-verified in ${ms} ms.`,
    msgDecFail: 'Decryption failed.',
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: 'PQEnc — 离线抗量子混合加密通信',
    subtitle: '单文件离线抗量子非对称加密工具 · 仅存于内存，不产生任何网络请求',
    badgeHybrid: 'X-Wing (X25519 + ML-KEM-768)',
    badgeZeroNet: 'CSP 零联网',
    idUnloaded: '未载入私钥',
    idUnloadedSub: '请生成或导入密钥',
    idLoaded: '私钥已载入内存',
    btnClearMem: '清除私钥',
    tabKeys: '1. 我的密钥',
    tabEncrypt: '2. 加密消息（发给对方）',
    tabDecrypt: '3. 解密消息（解开收到的）',

    keysCardTitle: '生成 / 查看当前身份',
    keysCardDesc: '生成一对混合抗量子密钥：公钥可放心在互联网公开传播，私钥仅保存在当前页面内存中。',
    btnKeygen: '生成新密钥对',
    myFpLabel: '我的公钥指纹（请通过语音 / 多平台与对方核对前 16 位）',
    btnCopyFp: '复制短指纹',
    myPubLabel: '我的公钥（发给对方用于加密）',
    btnCopyPub: '复制公钥',
    btnDlPub: '下载 .pub 文件',
    exportPrivLabel: '导出加密私钥备份（使用 scrypt + AES-256-GCM 口令保护）',
    exportPassPlaceholder: '输入强口令用于加密私钥备份',
    btnExportPriv: '生成加密私钥',
    btnCopyPriv: '复制加密私钥',
    btnDlPriv: '下载 .key 文件',

    importCardTitle: '导入已有加密私钥',
    importCardDescBefore: '粘贴之前导出的 ',
    importCardDescMid: ' 文本，或选择本地 ',
    importCardDescAfter: ' 文件并输入口令解锁。',
    importPrivLabel: '加密私钥文本',
    importPassPlaceholder: '输入私钥保护口令',
    btnImportPriv: '解锁载入',
    btnLoadKeyfile: '选择 .key 文件',

    encCardTitle: '用对方公钥加密消息',
    encCardDesc: '粘贴接收方的公钥，先核对其短指纹确认无中间人掉包，再加密明文。',
    encRecipientPubLabel: '接收方公钥（PQENC PUBLIC KEY）',
    encFpRecognized: '已识别接收方公钥指纹（请确认与对方一致）：',
    encPlaintextLabel: '要发送的明文消息',
    encPlaintextPlaceholder: '输入需要保密的消息内容...',
    btnEncrypt: '抗量子加密',
    btnClear: '清空',
    encCiphertextLabel: '密文输出（可直接复制到微信 / 邮件 / 聊天软件发送）',
    btnCopyCt: '复制密文',

    decCardTitle: '使用当前私钥解密消息',
    decCardDescBefore: '将收到的 ',
    decCardDescAfter: ' 密文粘贴到下方，使用已载入内存的私钥解密并校验完整性。',
    decCiphertextLabel: '收到的密文（PQENC MESSAGE）',
    btnDecrypt: '解密消息',
    decPlaintextLabel: '解密结果（已通过 AES-256-GCM 完整性校验）',
    btnCopyPt: '复制明文',

    footerTitle: '安全提示：',
    footerPart1: '本页面通过 CSP 策略（',
    footerPart2: '）强制阻断一切外部网络请求，私钥与明文绝不写入 ',
    footerPart3: ' 或 ',
    footerPart4: '，关闭标签页即销毁。建议在',
    footerStrong: '禁用扩展的无痕窗口',
    footerPart5: '下离线打开使用；首次通信前，请通过多渠道核对本 HTML 文件的 ',
    footerPart6: ' 哈希及对方公钥短指纹。',

    labelFingerprint: '公钥短指纹',
    labelPublicKey: '公钥',
    labelPrivateKey: '加密私钥',
    labelCiphertext: '密文',
    labelPlaintext: '明文',

    msgCopied: (label) => `已复制${label}`,
    msgCopyFailed: (label) => `复制失败，请手动全选复制${label}`,
    msgPubMeta: (bytes, chars) => `${bytes} 字节 / ${chars} 字符`,
    msgKeygenOk: (ms) => `已生成 X-Wing (X25519 + ML-KEM-768) 密钥对（耗时 ${ms} ms）。如需长期使用，请尽快导出加密私钥备份。`,
    msgClearedMem: '已从内存清除私钥与解密明文。',
    msgExportPassTooShort: '请至少输入 8 位强口令来保护私钥备份。',
    msgExporting: '正在使用 scrypt + AES-256-GCM 加密私钥...',
    msgExportOk: '加密私钥备份已生成，请妥善保存并牢记口令。',
    msgExportFail: '导出失败。',
    msgLoadedKeyFile: (name) => `已读取文件 ${name}，请输入口令解锁。`,
    msgImportNeedArmor: '请先粘贴加密私钥或选择 .key 文件。',
    msgImportNeedPass: '请输入私钥保护口令。',
    msgImporting: '正在验证口令并解锁私钥...',
    msgImportOk: (shortFp) => `解锁成功！当前身份指纹：${shortFp}`,
    msgImportFail: '解锁失败。',
    msgEncNeedPub: '请先粘贴接收方公钥。',
    msgEncNeedPlain: '请输入要加密的明文消息。',
    msgEncMeta: (chars, ms) => `${chars} 字符 · 耗时 ${ms} ms`,
    msgEncOk: (shortFp) => `加密成功（接收方指纹 ${shortFp}），可复制密文发送。`,
    msgEncFail: '加密失败。',
    msgDecNeedKey: '尚未载入私钥，请先在“1. 我的密钥”中生成或导入你的私钥。',
    msgDecNeedCt: '请粘贴收到的密文。',
    msgDecOk: (ms) => `解密并校验完整性通过（耗时 ${ms} ms）。`,
    msgDecFail: '解密失败。',
  },

  ja: {
    htmlLang: 'ja',
    pageTitle: 'PQEnc — オフライン耐量子ハイブリッド暗号通信',
    subtitle: '単一HTMLオフライン耐量子公開鍵暗号ツール · メモリ内完結・外部通信ゼロ',
    badgeHybrid: 'X-Wing (X25519 + ML-KEM-768)',
    badgeZeroNet: 'CSP 通信遮断',
    idUnloaded: '秘密鍵未読込',
    idUnloadedSub: '鍵を生成またはインポート',
    idLoaded: '秘密鍵をメモリに読込済',
    btnClearMem: '秘密鍵を消去',
    tabKeys: '1. マイ鍵',
    tabEncrypt: '2. 暗号化（送信）',
    tabDecrypt: '3. 復号（受信）',

    keysCardTitle: '鍵ペアの生成・確認',
    keysCardDesc: '耐量子ハイブリッド鍵ペアを生成します。公開鍵はインターネット上で自由に共有でき、秘密鍵はこのタブのメモリ内にのみ保持されます。',
    btnKeygen: '新しい鍵ペアを生成',
    myFpLabel: '自分の公開鍵フィンガープリント（音声通話や別経路で先頭16文字を照合してください）',
    btnCopyFp: '短縮指紋をコピー',
    myPubLabel: '自分の公開鍵（相手が暗号化するために共有）',
    btnCopyPub: '公開鍵をコピー',
    btnDlPub: '.pub をダウンロード',
    exportPrivLabel: '暗号化済み秘密鍵バックアップ出力（scrypt + AES-256-GCM で保護）',
    exportPassPlaceholder: '秘密鍵バックアップを保護する強力なパスフレーズを入力',
    btnExportPriv: '暗号化秘密鍵を生成',
    btnCopyPriv: '暗号化秘密鍵をコピー',
    btnDlPriv: '.key をダウンロード',

    importCardTitle: '暗号化済み秘密鍵のインポート',
    importCardDescBefore: '以前エクスポートした ',
    importCardDescMid: ' テキストを貼り付けるか、ローカルの ',
    importCardDescAfter: ' ファイルを選択してパスフレーズで復号します。',
    importPrivLabel: '暗号化済み秘密鍵テキスト',
    importPassPlaceholder: '秘密鍵のパスフレーズを入力',
    btnImportPriv: 'ロック解除して読込',
    btnLoadKeyfile: '.key ファイルを選択',

    encCardTitle: '相手の公開鍵でメッセージを暗号化',
    encCardDesc: '受信者の公開鍵を貼り付け、中間者攻撃を防ぐため短縮フィンガープリントを照合してから暗号化してください。',
    encRecipientPubLabel: '受信者の公開鍵（PQENC PUBLIC KEY）',
    encFpRecognized: '受信者の公開鍵フィンガープリント（送信前に本人と一致確認してください）：',
    encPlaintextLabel: '送信する平文メッセージ',
    encPlaintextPlaceholder: '秘匿したいメッセージを入力...',
    btnEncrypt: '耐量子暗号化',
    btnClear: 'クリア',
    encCiphertextLabel: '暗号文出力（メール・チャット等の任意の経路でコピー＆ペースト可能）',
    btnCopyCt: '暗号文をコピー',

    decCardTitle: '現在の秘密鍵でメッセージを復号',
    decCardDescBefore: '受信した ',
    decCardDescAfter: ' を下に貼り付け、メモリ上の秘密鍵で復号および改ざん検証を行います。',
    decCiphertextLabel: '受信した暗号文（PQENC MESSAGE）',
    btnDecrypt: 'メッセージを復号',
    decPlaintextLabel: '復号結果（AES-256-GCM 整合性検証済み）',
    btnCopyPt: '平文をコピー',

    footerTitle: 'セキュリティに関する注意：',
    footerPart1: 'このページは厳格な CSP（',
    footerPart2: '）によりすべての外部通信を遮断します。秘密鍵や平文は ',
    footerPart3: ' や ',
    footerPart4: ' には一切保存されず、タブを閉じると消去されます。',
    footerStrong: '拡張機能を無効にしたシークレットウィンドウ',
    footerPart5: 'でオフライン実行し、初回通信前に別経路でこのHTMLの ',
    footerPart6: ' ハッシュと相手の短縮フィンガープリントを照合してください。',

    labelFingerprint: '短縮フィンガープリント',
    labelPublicKey: '公開鍵',
    labelPrivateKey: '暗号化秘密鍵',
    labelCiphertext: '暗号文',
    labelPlaintext: '平文',

    msgCopied: (label) => `${label}をクリップボードにコピーしました。`,
    msgCopyFailed: (label) => `コピーに失敗しました。手動で${label}を選択してコピーしてください。`,
    msgPubMeta: (bytes, chars) => `${bytes} バイト / ${chars} 文字`,
    msgKeygenOk: (ms) => `X-Wing (X25519 + ML-KEM-768) 鍵ペアを生成しました（${ms} ms）。継続利用する場合は暗号化バックアップを保存してください。`,
    msgClearedMem: 'メモリから秘密鍵と復号済み平文を消去しました。',
    msgExportPassTooShort: '秘密鍵バックアップの保護には8文字以上の強力なパスフレーズを入力してください。',
    msgExporting: 'scrypt + AES-256-GCM で秘密鍵を暗号化しています...',
    msgExportOk: '暗号化済み秘密鍵バックアップを生成しました。安全に保管し、パスフレーズを忘れないでください。',
    msgExportFail: '秘密鍵のエクスポートに失敗しました。',
    msgLoadedKeyFile: (name) => `ファイル「${name}」を読み込みました。パスフレーズを入力して解除してください。`,
    msgImportNeedArmor: '暗号化済み秘密鍵を貼り付けるか、.key ファイルを選択してください。',
    msgImportNeedPass: '秘密鍵のパスフレーズを入力してください。',
    msgImporting: 'パスフレーズを検証し、秘密鍵を復号しています...',
    msgImportOk: (shortFp) => `ロック解除に成功しました。現在のフィンガープリント：${shortFp}`,
    msgImportFail: '秘密鍵のロック解除に失敗しました。',
    msgEncNeedPub: '先に受信者の公開鍵を貼り付けてください。',
    msgEncNeedPlain: '暗号化する平文メッセージを入力してください。',
    msgEncMeta: (chars, ms) => `${chars} 文字 · ${ms} ms`,
    msgEncOk: (shortFp) => `暗号化が完了しました（受信者指紋 ${shortFp}）。コピーして送信できます。`,
    msgEncFail: '暗号化に失敗しました。',
    msgDecNeedKey: '秘密鍵が読み込まれていません。「1. マイ鍵」で生成またはインポートしてください。',
    msgDecNeedCt: '復号する暗号文を貼り付けてください。',
    msgDecOk: (ms) => `復号および整合性検証に成功しました（${ms} ms）。`,
    msgDecFail: '復号に失敗しました。',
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
