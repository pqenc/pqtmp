import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { ml_kem768_x25519 } from '@noble/post-quantum/hybrid.js';

export const PROTOCOL_VERSION = 0x01;

const XWING_PK_LEN = 1216;
const XWING_SK_LEN = 32;
const XWING_CT_LEN = 1120;

const GCM_NONCE_LEN = 12;
const GCM_TAG_LEN = 16;
const SCRYPT_SALT_LEN = 16;
const DEFAULT_SCRYPT_LOG_N = 15; // N = 32768
const MIN_SCRYPT_LOG_N = 12;
const MAX_SCRYPT_LOG_N = 20;

const HKDF_INFO = new TextEncoder().encode('pqenc-v1-xwing-aes256gcm');

export const ARMOR_PUBLIC_KEY = 'PQENC PUBLIC KEY';
export const ARMOR_PRIVATE_KEY = 'PQENC PRIVATE KEY';
export const ARMOR_MESSAGE = 'PQENC MESSAGE';

export interface Fingerprint {
  short: string;
  full: string;
}

export interface KeyPair {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
  publicKeyArmor: string;
  fingerprint: Fingerprint;
}

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

export function zeroize(buf: Uint8Array): void {
  buf.fill(0);
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex.toUpperCase();
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const cleaned = b64.replace(/\s+/g, '');
  if (cleaned.length === 0 || cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    throw new Error('Invalid Base64 data');
  }
  const binary = atob(cleaned);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function encodeArmor(label: string, data: Uint8Array): string {
  const b64 = bytesToBase64(data);
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

export function decodeArmor(expectedLabel: string, input: string): Uint8Array {
  const trimmed = input.trim();
  const beginMarker = `-----BEGIN ${expectedLabel}-----`;
  const endMarker = `-----END ${expectedLabel}-----`;

  const startIdx = trimmed.indexOf(beginMarker);
  const endIdx = trimmed.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error(`Invalid armor format: expected ${expectedLabel}`);
  }

  const body = trimmed.slice(startIdx + beginMarker.length, endIdx);
  return base64ToBytes(body);
}

export function computePublicKeyFingerprint(publicKey: Uint8Array): Fingerprint {
  if (publicKey.length !== XWING_PK_LEN) {
    throw new Error(`Invalid public key length: expected ${XWING_PK_LEN} bytes`);
  }
  const packet = concatBytes(new Uint8Array([PROTOCOL_VERSION]), publicKey);
  const digest = sha256(packet);
  const full = bytesToHex(digest);
  const short = `${full.slice(0, 4)}-${full.slice(4, 8)}-${full.slice(8, 12)}-${full.slice(12, 16)}`;
  return { short, full };
}

export function formatPublicKey(publicKey: Uint8Array): string {
  if (publicKey.length !== XWING_PK_LEN) {
    throw new Error(`Invalid public key length: expected ${XWING_PK_LEN} bytes`);
  }
  const packet = concatBytes(new Uint8Array([PROTOCOL_VERSION]), publicKey);
  return encodeArmor(ARMOR_PUBLIC_KEY, packet);
}

export function parsePublicKey(publicKeyArmor: string): {
  publicKey: Uint8Array;
  fingerprint: Fingerprint;
} {
  const packet = decodeArmor(ARMOR_PUBLIC_KEY, publicKeyArmor);
  if (packet.length !== 1 + XWING_PK_LEN) {
    throw new Error(`Invalid public key packet length: expected ${1 + XWING_PK_LEN} bytes`);
  }
  if (packet[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported public key version: ${packet[0]}`);
  }
  const publicKey = packet.slice(1);
  return {
    publicKey,
    fingerprint: computePublicKeyFingerprint(publicKey),
  };
}

export function generateKeyPair(): KeyPair {
  const { publicKey, secretKey } = ml_kem768_x25519.keygen();
  return {
    publicKey,
    secretKey,
    publicKeyArmor: formatPublicKey(publicKey),
    fingerprint: computePublicKeyFingerprint(publicKey),
  };
}

export function deriveKeyPairFromSecret(secretKey: Uint8Array): KeyPair {
  if (secretKey.length !== XWING_SK_LEN) {
    throw new Error(`Invalid secret key length: expected ${XWING_SK_LEN} bytes`);
  }
  const skCopy = new Uint8Array(secretKey);
  const publicKey = ml_kem768_x25519.getPublicKey(skCopy);
  return {
    publicKey,
    secretKey: skCopy,
    publicKeyArmor: formatPublicKey(publicKey),
    fingerprint: computePublicKeyFingerprint(publicKey),
  };
}

export async function exportPrivateKey(
  secretKey: Uint8Array,
  passphrase: string,
  logN = DEFAULT_SCRYPT_LOG_N,
): Promise<string> {
  if (secretKey.length !== XWING_SK_LEN) {
    throw new Error(`Invalid secret key length: expected ${XWING_SK_LEN} bytes`);
  }
  if (!passphrase || passphrase.length === 0) {
    throw new Error('Passphrase is required to export private key');
  }
  if (!Number.isInteger(logN) || logN < MIN_SCRYPT_LOG_N || logN > MAX_SCRYPT_LOG_N) {
    throw new Error(`Invalid scrypt logN parameter: ${logN}`);
  }

  const salt = randomBytes(SCRYPT_SALT_LEN);
  const nonce = randomBytes(GCM_NONCE_LEN);
  const header = concatBytes(new Uint8Array([PROTOCOL_VERSION, logN]), salt, nonce);

  const kdfKey = await scryptAsync(utf8Encoder.encode(passphrase), salt, {
    N: 1 << logN,
    r: 8,
    p: 1,
    dkLen: 32,
  });

  try {
    const encrypted = gcm(kdfKey, nonce, header).encrypt(secretKey);
    return encodeArmor(ARMOR_PRIVATE_KEY, concatBytes(header, encrypted));
  } finally {
    zeroize(kdfKey);
  }
}

export async function importPrivateKey(
  privateKeyArmor: string,
  passphrase: string,
): Promise<KeyPair> {
  if (!passphrase || passphrase.length === 0) {
    throw new Error('Passphrase is required to unlock private key');
  }

  const packet = decodeArmor(ARMOR_PRIVATE_KEY, privateKeyArmor);
  const headerLen = 2 + SCRYPT_SALT_LEN + GCM_NONCE_LEN; // 30 bytes
  const expectedLen = headerLen + XWING_SK_LEN + GCM_TAG_LEN; // 78 bytes

  if (packet.length !== expectedLen) {
    throw new Error('Invalid encrypted private key length');
  }
  if (packet[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported private key version: ${packet[0]}`);
  }

  const logN = packet[1];
  if (logN < MIN_SCRYPT_LOG_N || logN > MAX_SCRYPT_LOG_N) {
    throw new Error(`Unsupported scrypt cost parameter: ${logN}`);
  }

  const header = packet.subarray(0, headerLen);
  const salt = packet.subarray(2, 2 + SCRYPT_SALT_LEN);
  const nonce = packet.subarray(2 + SCRYPT_SALT_LEN, headerLen);
  const ciphertext = packet.subarray(headerLen);

  const kdfKey = await scryptAsync(utf8Encoder.encode(passphrase), salt, {
    N: 1 << logN,
    r: 8,
    p: 1,
    dkLen: 32,
  });

  try {
    let secretKey: Uint8Array;
    try {
      secretKey = gcm(kdfKey, nonce, header).decrypt(ciphertext);
    } catch {
      throw new Error('Failed to unlock private key: wrong passphrase or corrupted key');
    }
    const kp = deriveKeyPairFromSecret(secretKey);
    zeroize(secretKey);
    return kp;
  } finally {
    zeroize(kdfKey);
  }
}

export function encryptMessage(recipientPublicKeyArmor: string, plaintext: string): string {
  const { publicKey } = parsePublicKey(recipientPublicKeyArmor);
  const { cipherText: kemCiphertext, sharedSecret } = ml_kem768_x25519.encapsulate(publicKey);

  const aeadKey = hkdf(sha256, sharedSecret, sha256(kemCiphertext), HKDF_INFO, 32);
  zeroize(sharedSecret);

  try {
    const nonce = randomBytes(GCM_NONCE_LEN);
    const header = concatBytes(new Uint8Array([PROTOCOL_VERSION]), kemCiphertext, nonce);
    const plaintextBytes = utf8Encoder.encode(plaintext);
    const ciphertext = gcm(aeadKey, nonce, header).encrypt(plaintextBytes);
    return encodeArmor(ARMOR_MESSAGE, concatBytes(header, ciphertext));
  } finally {
    zeroize(aeadKey);
  }
}

export function decryptMessage(secretKey: Uint8Array, messageArmor: string): string {
  if (secretKey.length !== XWING_SK_LEN) {
    throw new Error(`Invalid secret key length: expected ${XWING_SK_LEN} bytes`);
  }

  const packet = decodeArmor(ARMOR_MESSAGE, messageArmor);
  const headerLen = 1 + XWING_CT_LEN + GCM_NONCE_LEN; // 1133 bytes

  if (packet.length < headerLen + GCM_TAG_LEN) {
    throw new Error('Invalid ciphertext: message is too short');
  }
  if (packet[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported message version: ${packet[0]}`);
  }

  const header = packet.subarray(0, headerLen);
  const kemCiphertext = packet.subarray(1, 1 + XWING_CT_LEN);
  const nonce = packet.subarray(1 + XWING_CT_LEN, headerLen);
  const body = packet.subarray(headerLen);

  const sharedSecret = ml_kem768_x25519.decapsulate(kemCiphertext, secretKey);
  const aeadKey = hkdf(sha256, sharedSecret, sha256(kemCiphertext), HKDF_INFO, 32);
  zeroize(sharedSecret);

  try {
    let plaintextBytes: Uint8Array;
    try {
      plaintextBytes = gcm(aeadKey, nonce, header).decrypt(body);
    } catch {
      throw new Error('Decryption failed: wrong private key or tampered message');
    }
    return utf8Decoder.decode(plaintextBytes);
  } finally {
    zeroize(aeadKey);
  }
}
