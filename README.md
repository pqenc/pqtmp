# PQEnc

**English** | [中文](./README.zh-CN.md) | [日本語](./README.ja.md)

A minimal, auditable repository that builds a **single-file, zero-network, offline-capable** HTML tool (`dist/pqenc.html`) for post-quantum hybrid asymmetric encrypted communication (with built-in English, Chinese, and Japanese UI).

## Cryptographic Design (`pqenc-v1`)

All cryptographic primitives come from audited, zero-dependency pure JS `@noble/*` libraries without relying on browser `crypto.subtle` (so opening `pqenc.html` directly over `file://` works reliably across modern browsers):

- **Post-Quantum Hybrid KEM**: `X-Wing` (`X25519 + ML-KEM-768`, NIST FIPS 203 + RFC 7748 hybrid encapsulation via `@noble/post-quantum/hybrid`)
  - Private key seed: 32 bytes
  - Public key: 1,216 bytes (~1,624 chars in Base64 armor)
  - KEM ciphertext overhead: 1,120 bytes
- **Session Key Derivation**: `HKDF-SHA256` (bound to `SHA-256(kemCiphertext)` and domain separation label `pqenc-v1-xwing-aes256gcm`)
- **Authenticated Encryption**: `AES-256-GCM` (authenticating protocol version, KEM ciphertext, and 12-byte random nonce as AAD)
- **Private Key Backup**: Passphrase-encrypted export using `scrypt (N=32768, r=8, p=1)` + `AES-256-GCM` (`.key`)
- **Browser Security Boundary**: Enforces strict CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';` to block all external network requests; keys and plaintext are never written to `localStorage` or `Cookie` and are cleared when the tab closes.

## Quick Start

Requirements: Node `>= 26`, pnpm `>= 12`.

```bash
pnpm install
pnpm test       # Run unit tests
pnpm typecheck  # TypeScript type checking
pnpm build      # Build single-file dist/pqenc.html and SHA-256 checksum
```

Open `dist/pqenc.html` directly in a browser (recommended: an **incognito window with extensions disabled**, offline).

## Recommended Workflow Over Untrusted Networks

1. **Distribute & Verify the Tool**: Download `pqenc.html` and `pqenc.html.sha256` from GitHub Releases (or build locally), and verify both the checksum and SLSA build provenance via an independent channel:
   ```bash
   shasum -a 256 -c pqenc.html.sha256
   gh attestation verify pqenc.html --repo pqenc/pqenc-html
   # Optional: verify the maintainer's detached GPG signature if provided
   gpg --verify pqenc.html.asc pqenc.html
   ```
2. **Exchange & Verify Public Keys**: Both parties generate key pairs offline, exchange `PQENC PUBLIC KEY` blocks over any messaging channel, and verify the 16-character short fingerprint (e.g., `A7F2-91C4-3E0B-88D1`) out-of-band (voice call, multiple independent platforms, or shared private memory).
3. **Communicate**: Encrypt plaintext using the recipient's public key and copy-paste the resulting `PQENC MESSAGE` block over email, chat, or any untrusted transport.

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml             # CI typecheck, tests, build, and checksum check
│   └── release.yml        # Automated GitHub Release with SLSA provenance attestation
├── src/
│   ├── crypto.ts          # Standalone, DOM-free hybrid post-quantum crypto core
│   └── ui/
│       ├── i18n.ts        # Built-in EN / ZH / JA translations
│       ├── template.html  # Single-file HTML shell with strict CSP
│       ├── styles.css     # Stylesheet
│       └── app.ts         # Browser UI controller
├── scripts/
│   └── build.ts           # Bundles into single-file dist/pqenc.html + SHA-256
└── test/
    └── crypto.test.ts     # Native Node node:test unit tests
```
