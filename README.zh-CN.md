# PQTmp

[English](./README.md) | **中文** | [日本語](./README.ja.md)

一个极简、可审计的仓库，用于构建**单文件、零网络请求、离线可运行、零本地秘密留痕**的后量子临时加密通信工具（`dist/pqtmp.html`）——支持 **一次 X-Wing 握手**、**极短 `PQT2:` AES-256-GCM 密文（~65 字符）**、**隐藏原文件名的文件加解密**、内置英/中/日三语界面，并自动跟随系统深浅色模式。

## 密码学设计（`pqtmp-v2`）

全部密码学原语来自经安全审计的零依赖纯 JS 库 `@noble/*`，不依赖浏览器 `crypto.subtle`（直接以 `file://` 本地离线打开即可兼容桌面与移动端所有现代浏览器）：

- **一次 1-RTT 后量子混合握手（`X-Wing`：`X25519 + ML-KEM-768`）**：
  - 任意一方打开页面复制 `PQTMP HELLO`（约 1.6 KB）发给对方；对方粘贴后自动完成一次 `X-Wing` 封装并生成 `PQTMP REPLY`（约 1.5 KB）发回。
  - 双方在内存中派生出方向独立的 256 位临时 AES 会话密钥（`keyInitToResp` / `keyRespToInit`），同时生成 **12 位（48-bit）会话防中间人核验码（`SAS`）**——双方通过语音或独立渠道核对一次，一致即可确认无中间人。
- **极短前向保密密文（`PQT2:...`）与隐藏文件名文件加解密**：
  - 握手完成后，后续所有文字和文件都直接走内存临时会话密钥的 `AES-256-GCM`：短消息密文仅 **约 65 字符**（单行 `PQT2:...` 格式），不再需要每条都带 1,500+ 字符的 KEM 密文头。
  - 文件加密将 `[文件名长度 || UTF-8 原文件名 || 文件内容]` 整体打包进 `AES-256-GCM`，下载为随机混淆名（`pqt-xxxxxxxx.enc`），解密时自动还原原文件名（带路径穿越清洗）。
  - 所有临时密钥仅存于内存，点 **新建会话** 或关闭标签页即清零，本地绝不留存任何私钥文件。
- **浏览器侧安全边界**：严格 CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none';`，不写 `localStorage` / `Cookie`。

## 快速开始

环境要求：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # 运行单元测试
pnpm typecheck  # TypeScript 类型检查
pnpm build      # 生成单文件 dist/pqtmp.html 及 SHA-256 校验文件
```

## 校验 Release 产物

```bash
shasum -a 256 -c pqtmp.html.sha256
gh attestation verify pqtmp.html --repo pqenc/pqtmp
gpg --verify pqtmp.html.asc pqtmp.html
```
