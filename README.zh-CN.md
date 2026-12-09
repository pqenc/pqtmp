# PQEnc

[English](./README.md) | **中文** | [日本語](./README.ja.md)

一个极简、可审计的仓库，用于构建**单文件、零网络请求、离线可运行**的后量子混合非对称加密通信 HTML 工具（`dist/pqenc.html`，内置英文 / 中文 / 日文界面）。

## 密码学设计（`pqenc-v1`）

全部密码学原语来自经安全审计的零依赖纯 JS 库 `@noble/*`，不依赖浏览器 `crypto.subtle`（因此直接以 `file://` 本地离线打开也能在所有现代浏览器中运行）：

- **抗量子混合密钥封装（KEM）**：`X-Wing`（`X25519 + ML-KEM-768`，NIST FIPS 203 + RFC 7748 混合封装，由 `@noble/post-quantum/hybrid` 提供）
  - 私钥种子：32 字节
  - 公钥：1,216 字节（Base64 Armor 约 1,624 字符）
  - KEM 密文开销：1,120 字节
- **会话密钥派生**：`HKDF-SHA256`（绑定 `SHA-256(kemCiphertext)` 与协议域分离标签 `pqenc-v1-xwing-aes256gcm`）
- **认证对称加密**：`AES-256-GCM`（将协议版本、KEM 密文与 12 字节随机 Nonce 全部作为 AAD 参与完整性认证）
- **私钥备份保护**：`scrypt (N=32768, r=8, p=1)` + `AES-256-GCM` 口令加密导出为 `.key` 文件
- **浏览器侧安全边界**：HTML 内置严格 CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';`，物理阻断一切网络请求；不写入 `localStorage` / `Cookie`，关闭标签页即销毁内存私钥。

## 快速开始

环境要求：Node `>= 26`、pnpm `>= 12`。

```bash
pnpm install
pnpm test       # 运行单元测试
pnpm typecheck  # TypeScript 类型检查
pnpm build      # 生成单文件 dist/pqenc.html 及 SHA-256 校验文件
```

构建完成后，将 `dist/pqenc.html` 直接拖进浏览器（建议在**禁用扩展的无痕窗口**下离线打开）即可使用。

## 不可靠互联网下的推荐通信流程

1. **分发与校验工具**：从 GitHub Releases 下载 `pqenc.html` 与 `pqenc.html.sha256`（或本地构建），通过独立渠道核对哈希值、SLSA 构建溯源证明与 GPG 签名：
   ```bash
   shasum -a 256 -c pqenc.html.sha256
   gh attestation verify pqenc.html --repo pqenc/pqenc-html
   # 可选：若 Release 附带维护者 GPG 签名，可同步验签
   gpg --verify pqenc.html.asc pqenc.html
   ```
2. **交换与核对公钥**：双方各自离线生成密钥对，在任意聊天软件里互发 `PQENC PUBLIC KEY`，再通过多渠道核对页面显示的 16 位公钥短指纹（例如 `A7F2-91C4-3E0B-88D1`）。
3. **加密通信**：在离线页面中用对方公钥加密消息，把生成的 `PQENC MESSAGE` 直接复制粘贴到微信、邮件或任何不可靠渠道发送。

## 项目结构

```text
├── .github/workflows/
│   ├── ci.yml             # CI 类型检查、单元测试、构建与校验和验证
│   └── release.yml        # 自动发布 GitHub Release 并生成 SLSA 构建溯源证明
├── src/
│   ├── crypto.ts          # 独立、无 DOM 依赖的混合抗量子加解密核心
│   └── ui/
│       ├── i18n.ts        # 内置 英文 / 中文 / 日文 多语言词典
│       ├── template.html  # 单文件 HTML 骨架（含严格 CSP）
│       ├── styles.css     # 样式表
│       └── app.ts         # 浏览器交互逻辑
├── scripts/
│   └── build.ts           # esbuild 打包内联为单文件 dist/pqenc.html 并输出 SHA-256
└── test/
    └── crypto.test.ts     # Node 原生 node:test 单元测试
```
