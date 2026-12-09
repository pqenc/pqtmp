# PQEnc

[English](./README.md) | [中文](./README.zh-CN.md) | **日本語**

**単一ファイル・外部通信ゼロ・完全オフライン動作**の耐量子ハイブリッド公開鍵暗号ツール（`dist/pqenc.html`）をビルドするための、シンプルで監査可能なリポジトリです。2×2 リアルタイム双方向同期 UI、エクスポート不可の一時メモリ秘密鍵、英/中/日 UI、システム連動ダーク／ライトテーマを備えています。

## 暗号設計（`pqenc-v1`）

すべての暗号プリミティブは監査済み・ゼロ依存の純 JS ライブラリ `@noble/*` を使用しており、ブラウザの `crypto.subtle` に依存しません（`file://` で直接ローカル実行してもモダンブラウザで安定して動作します）：

- **耐量子ハイブリッド KEM**：`X-Wing`（`X25519 + ML-KEM-768`、NIST FIPS 203 + RFC 7748 ハイブリッド鍵カプセル化、`@noble/post-quantum/hybrid` を使用）
  - 一時秘密鍵シード：32 バイト（メモリ内のみでエクスポート不可、再生成またはタブ終了時に消去）
  - 公開鍵：1,216 バイト（Base64 アーマーで約 1,624 文字）
  - KEM 暗号文オーバーヘッド：1,120 バイト
- **セッション鍵導出**：`HKDF-SHA256`（`SHA-256(kemCiphertext)` およびドメイン分離ラベル `pqenc-v1-xwing-aes256gcm` をバインド）
- **認証付き暗号化**：`AES-256-GCM`（プロトコルバージョン、KEM 暗号文、12 バイトのランダム Nonce をすべて AAD として整合性検証）
- **ブラウザ側セキュリティ境界**：厳格な CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';` により外部通信を遮断。`localStorage` や `Cookie` には一切保存しません。

## レイアウトと使い方

`dist/pqenc.html` をブラウザでオフライン実行します（**拡張機能を無効にしたシークレットウィンドウ**を推奨）：

- **左上 — 自分の公開鍵**：ページを開くと自動で鍵ペアを生成。コピーして相手へ共有し、短縮フィンガープリントを別経路で照合します。**再生成**でいつでも鍵を更新できます。
- **右上 — 相手の公開鍵**：相手の `PQENC PUBLIC KEY` を貼り付けると短縮フィンガープリントが表示されます。
- **左下 — 平文** ⇄ **右下 — 暗号文**：リアルタイム双方向同期：
  - **平文**に入力または貼り付け → 相手の公開鍵で自動暗号化し、右の**暗号文**へ同期。
  - 受信した `PQENC MESSAGE` を**暗号文**へ貼り付け → 一時秘密鍵で自動復号し、左の**平文**へ同期。

## クイックスタート

動作要件：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # ユニットテストを実行
pnpm typecheck  # TypeScript 型チェック
pnpm build      # 単一ファイル dist/pqenc.html と SHA-256 チェックサムを生成
```

## リリース成果物の検証

GitHub Releases から `pqenc.html`、`pqenc.html.sha256`、`pqenc.html.asc` をダウンロードし、チェックサム・SLSA ビルド来歴・GPG 署名を検証できます：

```bash
shasum -a 256 -c pqenc.html.sha256
gh attestation verify pqenc.html --repo pqenc/pqenc-html
gpg --verify pqenc.html.asc pqenc.html
```

## プロジェクト構成

```text
├── .github/workflows/
│   ├── ci.yml             # CI（型チェック・テスト・ビルド・チェックサム検証）
│   └── release.yml        # SLSA ビルド来歴証明付きの自動 GitHub Release
├── src/
│   ├── crypto.ts          # DOM 非依存の耐量子ハイブリッド暗号コア
│   └── ui/
│       ├── i18n.ts        # 英語 / 中国語 / 日本語 多言語辞書
│       ├── template.html  # 厳格な CSP を備えた 2×2 単一 HTML テンプレート
│       ├── styles.css     # ダーク／ライト自動追従スタイルシート
│       └── app.ts         # 双方向リアルタイム同期 UI コントローラ
├── scripts/
│   └── build.ts           # 単一ファイル dist/pqenc.html + SHA-256 ビルドスクリプト
└── test/
    └── crypto.test.ts     # Node 標準 node:test ユニットテスト
```
