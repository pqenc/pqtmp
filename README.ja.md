# PQTmp

[English](./README.md) | [中文](./README.zh-CN.md) | **日本語**

**単一ファイル・外部通信ゼロ・ローカル秘密残存なし**の耐量子一時暗号通信ツール（`dist/pqtmp.html`）をビルドする最小構成リポジトリです。**1-RTT X-Wing ハンドシェイク**、**短い `PQT2:` AES-256-GCM 暗号文（約 65 文字）**、**ファイル名秘匿ファイル暗号化**、英/中/日 UI、ダーク／ライト自動追従を備えています。

## 暗号設計（`pqtmp-v2`）

すべての暗号プリミティブは監査済み・ゼロ依存の純 JS ライブラリ `@noble/*` を使用し、`crypto.subtle` に依存しないため、デスクトップ・モバイルのモダンブラウザで `file://` のまま動作します：

- **1-RTT 耐量子ハイブリッドハンドシェイク（`X-Wing`：`X25519 + ML-KEM-768`）**：
  - どちら側からでも開始可能：`PQTMP HELLO` を送信し、相手が `PQTMP REPLY` を返送することでメモリ上に方向別の 256 ビット一時 AES セッション鍵と **12 文字（48-bit）セッション検証コード（`SAS`）** を確立します。
  - 別経路で 12 文字の検証コードを一度照合することで中間者攻撃を排除できます。
- **短縮暗号文（`PQT2:...`）＆ファイル名秘匿暗号化**：
  - ハンドシェイク後のテキストは直接一時 AES-256-GCM で暗号化されるため、短いメッセージは **約 65 文字** に収まります。
  - ファイルは元のファイル名ごと暗号化してランダム名（`pqt-xxxxxxxx.enc`）で保存し、復号時に安全な元のファイル名を復元します。
  - すべての鍵はメモリ内のみで、タブを閉じると消去されます。
- **ブラウザ保護**：厳格な CSP（`default-src 'none'`）、`localStorage` / `Cookie` 不使用。

## クイックスタート

動作要件：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # ユニットテストを実行
pnpm typecheck  # TypeScript 型チェック
pnpm build      # 単一ファイル dist/pqtmp.html と SHA-256 チェックサムを生成
```

## リリース成果物の検証

```bash
shasum -a 256 -c pqtmp.html.sha256
gh attestation verify pqtmp.html --repo pqenc/pqtmp
gpg --verify pqtmp.html.asc pqtmp.html
```
