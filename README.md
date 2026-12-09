# PQEnc

**English** | [中文](./README.zh-CN.md) | [日本語](./README.ja.md)

A minimal, auditable repository that builds a **single-file, zero-network, offline-capable** HTML tool (`dist/pqenc.html`) for post-quantum hybrid asymmetric encrypted communication — featuring a clean 2×2 live-synced layout, ephemeral memory-only private keys, built-in EN/ZH/JA UI, and automatic system dark/light theme.

## Cryptographic Design (`pqenc-v1`)

All cryptographic primitives come from audited, zero-dependency pure JS `@noble/*` libraries without relying on browser `crypto.subtle` (so opening `pqenc.html` directly over `file://` works reliably across modern browsers):

- **Post-Quantum Hybrid KEM**: `X-Wing` (`X25519 + ML-KEM-768`, NIST FIPS 203 + RFC 7748 hybrid encapsulation via `@noble/post-quantum/hybrid`)
  - Ephemeral private key seed: 32 bytes (memory-only, non-exportable, wiped on tab close or regeneration)
  - Public key: 1,216 bytes (~1,624 chars in Base64 armor)
  - KEM ciphertext overhead: 1,120 bytes
- **Session Key Derivation**: `HKDF-SHA256` (bound to `SHA-256(kemCiphertext)` and domain separation label `pqenc-v1-xwing-aes256gcm`)
- **Authenticated Encryption**: `AES-256-GCM` (authenticating protocol version, KEM ciphertext, and 12-byte random nonce as AAD)
- **Browser Security Boundary**: Enforces strict CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';` to block all external network requests; keys and plaintext are never written to `localStorage` or `Cookie`.

## Layout & Usage

Open `dist/pqenc.html` offline in a browser (recommended: an **incognito window with extensions disabled**):

- **Top-Left — My Public Key**: Generated automatically on open. Copy to share with your peer, click the short fingerprint badge to copy/verify out-of-band, or click **New** to rotate keys.
- **Top-Right — Peer Public Key**: Paste your peer's `PQENC PUBLIC KEY` and verify its short fingerprint badge.
- **Bottom-Left — Plaintext** ⇄ **Bottom-Right — Ciphertext**: Live bidirectional sync:
  - Type or paste into **Plaintext** → automatically encrypts to **Ciphertext** using the peer's public key.
  - Paste a received `PQENC MESSAGE` into **Ciphertext** → automatically decrypts to **Plaintext** using your ephemeral private key.

## Quick Start

Requirements: Node `>= 26`, pnpm `>= 12`.

```bash
pnpm install
pnpm test       # Run unit tests
pnpm typecheck  # TypeScript type checking
pnpm build      # Build single-file dist/pqenc.html and SHA-256 checksum
```

## Verify Release Artifacts

Download `pqenc.html`, `pqenc.html.sha256`, and `pqenc.html.asc` from GitHub Releases, then verify checksum, SLSA provenance, and GPG signature:

```bash
shasum -a 256 -c pqenc.html.sha256
gh attestation verify pqenc.html --repo pqenc/pqenc-html
gpg --verify pqenc.html.asc pqenc.html
```

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml             # CI typecheck, tests, build, and checksum check
│   └── release.yml        # Automated GitHub Release with SLSA provenance attestation
├── src/
│   ├── crypto.ts          # Standalone, DOM-free hybrid post-quantum crypto core
│   └── ui/
│       ├── i18n.ts        # Built-in EN / ZH / JA translations
│       ├── template.html  # Minimal 2×2 HTML shell with strict CSP
│       ├── styles.css     # Dark / light system-adaptive stylesheet
│       └── app.ts         # Bidirectional live-sync UI controller
├── scripts/
│   └── build.ts           # Bundles into single-file dist/pqenc.html + SHA-256
└── test/
    └── crypto.test.ts     # Native Node node:test unit tests
```
