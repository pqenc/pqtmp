# PQEnc

[English](./README.md) | [中文](./README.zh-CN.md) | **日本語**

**単一ファイル・外部通信ゼロ・完全オフライン動作**の耐量子ハイブリッド公開鍵暗号ツール（`dist/pqenc.html`、英語・中国語・日本語 UI 内蔵）をビルドするための、シンプルで監査可能なリポジトリです。

## 暗号設計（`pqenc-v1`）

すべての暗号プリミティブは監査済み・ゼロ依存の純 JS ライブラリ `@noble/*` を使用しており、ブラウザの `crypto.subtle` に依存しません（`file://` で直接ローカル実行してもモダンブラウザで安定して動作します）：

- **耐量子ハイブリッド KEM**：`X-Wing`（`X25519 + ML-KEM-768`、NIST FIPS 203 + RFC 7748 ハイブリッド鍵カプセル化、`@noble/post-quantum/hybrid` を使用）
  - 秘密鍵シード：32 バイト
  - 公開鍵：1,216 バイト（Base64 アーマーで約 1,624 文字）
  - KEM 暗号文オーバーヘッド：1,120 バイト
- **セッション鍵導出**：`HKDF-SHA256`（`SHA-256(kemCiphertext)` およびドメイン分離ラベル `pqenc-v1-xwing-aes256gcm` をバインド）
- **認証付き暗号化**：`AES-256-GCM`（プロトコルバージョン、KEM 暗号文、12 バイトのランダム Nonce をすべて AAD として整合性検証）
- **秘密鍵バックアップ保護**：`scrypt (N=32768, r=8, p=1)` + `AES-256-GCM` によるパスフレーズ暗号化エクスポート（`.key`）
- **ブラウザ側セキュリティ境界**：厳格な CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';` により外部通信を遮断。秘密鍵や平文は `localStorage` や `Cookie` に保存せず、タブを閉じるとメモリから消去されます。

## クイックスタート

動作要件：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # ユニットテストを実行
pnpm typecheck  # TypeScript 型チェック
pnpm build      # 単一ファイル dist/pqenc.html と SHA-256 チェックサムを生成
```

ビルド後、`dist/pqenc.html` をブラウザで直接開いて使用できます（**拡張機能を無効にしたシークレットウィンドウ**でのオフライン実行を推奨）。

## 信頼できないインターネット上での推奨運用フロー

1. **ツールの配布と検証**：GitHub Releases から `pqenc.html` と `pqenc.html.sha256` をダウンロード（またはローカルでビルド）し、別経路でチェックサムと SLSA ビルド来歴証明を検証します：
   ```bash
   shasum -a 256 -c pqenc.html.sha256
   gh attestation verify pqenc.html --repo pqenc/pqenc-html
   # 任意：リリースに GPG 署名が添付されている場合
   gpg --verify pqenc.html.asc pqenc.html
   ```
2. **公開鍵の交換と照合**：双方でオフラインにて鍵ペアを生成し、任意のチャットやメールで `PQENC PUBLIC KEY` を交換した後、音声通話や複数の独立プラットフォームなど別経路で 16 文字の短縮フィンガープリント（例：`A7F2-91C4-3E0B-88D1`）を照合します。
3. **暗号化通信**：オフラインのページ上で相手の公開鍵を使って暗号化し、生成された `PQENC MESSAGE` をメールやチャットなど任意の経路でコピー＆ペーストして送信します。

## プロジェクト構成

```text
├── .github/workflows/
│   ├── ci.yml             # CI（型チェック・テスト・ビルド・チェックサム検証）
│   └── release.yml        # SLSA ビルド来歴証明付きの自動 GitHub Release
├── src/
│   ├── crypto.ts          # DOM 非依存の耐量子ハイブリッド暗号コア
│   └── ui/
│       ├── i18n.ts        # 英語 / 中国語 / 日本語 多言語辞書
│       ├── template.html  # 厳格な CSP を備えた単一 HTML テンプレート
│       ├── styles.css     # スタイルシート
│       └── app.ts         # ブラウザ UI コントローラ
├── scripts/
│   └── build.ts           # 単一ファイル dist/pqenc.html + SHA-256 ビルドスクリプト
└── test/
    └── crypto.test.ts     # Node 標準 node:test ユニットテスト
```
