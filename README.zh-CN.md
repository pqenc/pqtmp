# PQEnc

[English](./README.md) | **中文** | [日本語](./README.ja.md)

一个极简、可审计的仓库，用于构建**单文件、零网络请求、离线可运行**的后量子混合非对称加密通信 HTML 工具（`dist/pqenc.html`）——采用清爽的 2×2 实时同步四象限界面、临时内存私钥（不可导出）、内置英/中/日三语界面，并自动跟随系统深浅色模式。

## 密码学设计（`pqenc-v1`）

全部密码学原语来自经安全审计的零依赖纯 JS 库 `@noble/*`，不依赖浏览器 `crypto.subtle`（因此直接以 `file://` 本地离线打开也能在所有现代浏览器中运行）：

- **抗量子混合密钥封装（KEM）**：`X-Wing`（`X25519 + ML-KEM-768`，NIST FIPS 203 + RFC 7748 混合封装，由 `@noble/post-quantum/hybrid` 提供）
  - 临时私钥种子：32 字节（仅存于当前页面内存，不提供导出，重新生成或关闭页面即销毁）
  - 公钥：1,216 字节（Base64 Armor 约 1,624 字符）
  - KEM 密文开销：1,120 字节
- **会话密钥派生**：`HKDF-SHA256`（绑定 `SHA-256(kemCiphertext)` 与协议域分离标签 `pqenc-v1-xwing-aes256gcm`）
- **认证对称加密**：`AES-256-GCM`（将协议版本、KEM 密文与 12 字节随机 Nonce 全部作为 AAD 参与完整性认证）
- **浏览器侧安全边界**：HTML 内置严格 CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';`，物理阻断一切网络请求；绝不写入 `localStorage` / `Cookie`。

## 界面与用法

将 `dist/pqenc.html` 离线拖进浏览器打开（建议在**禁用扩展的无痕窗口**中使用）：

- **左上 — 我的公钥**：打开即自动生成密钥对，一键复制发给对方；点击短指纹标签可复制并跨渠道核对，点击 **重新生成** 可随时轮换密钥。
- **右上 — 对方公钥**：粘贴对方的 `PQENC PUBLIC KEY`，自动解析并展示对方短指纹以防中间人掉包。
- **左下 — 明文** ⇄ **右下 — 密文**：双向实时同步：
  - 在**明文框**输入或粘贴内容 → 自动使用对方公钥加密同步到右侧**密文框**；
  - 在**密文框**粘贴收到的 `PQENC MESSAGE` → 自动使用当前临时私钥解密同步到左侧**明文框**。

## 快速开始

环境要求：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # 运行单元测试
pnpm typecheck  # TypeScript 类型检查
pnpm build      # 生成单文件 dist/pqenc.html 及 SHA-256 校验文件
```

## 校验 Release 产物

从 GitHub Releases 下载 `pqenc.html`、`pqenc.html.sha256` 与 `pqenc.html.asc`，可依次校验哈希、SLSA 构建溯源证明与 GPG 签名：

```bash
shasum -a 256 -c pqenc.html.sha256
gh attestation verify pqenc.html --repo pqenc/pqenc-html
gpg --verify pqenc.html.asc pqenc.html
```

## 项目结构

```text
├── .github/workflows/
│   ├── ci.yml             # CI 类型检查、单元测试、构建与校验和验证
│   └── release.yml        # 自动发布 GitHub Release 并生成 SLSA 构建溯源证明
├── src/
│   ├── crypto.ts          # 独立、无 DOM 依赖的混合抗量子加解密核心
│   └── ui/
│       ├── i18n.ts        # 内置 英文 / 中文 / 日文 多语言词典
│       ├── template.html  # 极简 2×2 单文件 HTML 骨架（含严格 CSP）
│       ├── styles.css     # 跟随系统深浅色的样式表
│       └── app.ts         # 双向实时同步交互逻辑
├── scripts/
│   └── build.ts           # esbuild 打包内联为单文件 dist/pqenc.html 并输出 SHA-256
└── test/
    └── crypto.test.ts     # Node 原生 node:test 单元测试
```
