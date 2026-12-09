# PQTmp

**English** | [中文](./README.zh-CN.md) | [日本語](./README.ja.md)

A minimal, auditable repository that builds a **single-file, zero-network, offline-capable** HTML tool (`dist/pqtmp.html`) for ephemeral post-quantum hybrid encrypted communication — featuring a **1-RTT X-Wing handshake**, **compact `PQT2:` AES-256-GCM ciphertexts (~65 chars)**, **hidden-filename file encryption**, built-in EN/ZH/JA UI, and automatic system dark/light theme.

## Cryptographic Design (`pqtmp-v2`)

All cryptographic primitives come from audited, zero-dependency pure JS `@noble/*` libraries without relying on browser `crypto.subtle` (so opening `pqtmp.html` directly over `file://` works reliably across modern desktop and mobile browsers):

- **1-RTT Post-Quantum Hybrid Handshake (`X-Wing`: `X25519 + ML-KEM-768`)**:
  - Either party opens `pqtmp.html` and sends `PQTMP HELLO` (~1.6 KB); the peer pastes it to encapsulate a fresh `X-Wing` secret and send back `PQTMP REPLY` (~1.5 KB).
  - Both derive identical RAM-only directional 256-bit AES session keys (`keyInitToResp` / `keyRespToInit`) via `HKDF-SHA256` bound to the full handshake transcript, plus a **48-bit (12-char) Session Verification Code (`SAS`)** to compare out-of-band against MITM attacks.
- **Compact Forward-Secret Text (`PQT2:...`) & Hidden-Filename Files**:
  - After the single handshake, every text message encrypts directly with `AES-256-GCM` using the RAM-only directional session key — short messages are only **~65 characters** instead of ~1,580 characters.
  - Files pack `[filenameLen || UTF-8 filename || raw bytes]` inside `AES-256-GCM`, download as opaque random names (`pqt-xxxxxxxx.enc`), and restore the sanitized original filename on decryption.
  - All ephemeral keys live strictly in RAM and are zeroized on tab close or clicking **New Session** (zero local secret files left behind).
- **Browser Security Boundary**: Strict CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none';`, zero `localStorage` / `Cookie`.

## Quick Start

Requirements: Node `>= 26`, pnpm `>= 12`.

```bash
pnpm install
pnpm test       # Run unit tests
pnpm typecheck  # TypeScript type checking
pnpm build      # Build single-file dist/pqtmp.html and SHA-256 checksum
```

## Verify Release Artifacts

```bash
shasum -a 256 -c pqtmp.html.sha256
gh attestation verify pqtmp.html --repo pqenc/pqtmp
gpg --verify pqtmp.html.asc pqtmp.html
```
