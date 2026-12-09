import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { ml_kem768_x25519 } from '@noble/post-quantum/hybrid.js';

export const PROTOCOL_VERSION = 0x02;

export type SessionSide = 'initiator' | 'responder';

const SIDE_BYTE: Record<SessionSide, number> = { initiator: 0x01, responder: 0x02 };
const HANDSHAKE_HELLO = 0x01;
const HANDSHAKE_REPLY = 0x02;
const KIND_TEXT = 0x01;
const KIND_FILE = 0x02;

const XWING_PK_LEN = 1216;
const XWING_SK_LEN = 32;
const XWING_CT_LEN = 1120;
const HELLO_HASH_PREFIX_LEN = 16;
const GCM_NONCE_LEN = 12;
const GCM_TAG_LEN = 16;

export const ARMOR_HELLO = 'PQTMP HELLO';
export const ARMOR_REPLY = 'PQTMP REPLY';
export const SHORT_MSG_PREFIX = 'PQT2:';

const INFO_SESSION = new TextEncoder().encode('pqtmp-v2-session');
const INFO_KEY_I_TO_R = new TextEncoder().encode('pqtmp-v2-aead|I->R');
const INFO_KEY_R_TO_I = new TextEncoder().encode('pqtmp-v2-aead|R->I');
const DOMAIN_SAS = new TextEncoder().encode('pqtmp-v2-sas');

export interface Fingerprint {
  short: string;
  full: string;
}

export interface LocalHello {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
  body: Uint8Array;
  helloHashPrefix: Uint8Array;
  armor: string;
  fingerprint: Fingerprint;
}

export interface SessionKeys {
  mySide: SessionSide;
  keyInitToResp: Uint8Array;
  keyRespToInit: Uint8Array;
  /** 48-bit (12 hex chars) Short Authentication String bound to the full X-Wing handshake. */
  sas: string;
  sasFull: string;
}

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

export function zeroize(buf: Uint8Array): void {
  buf.fill(0);
}

export function zeroizeHello(hello: LocalHello): void {
  zeroize(hello.secretKey);
}

export function zeroizeSession(session: SessionKeys): void {
  zeroize(session.keyInitToResp);
  zeroize(session.keyRespToInit);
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

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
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

export function detectHandshakeKind(input: string): 'hello' | 'reply' | null {
  const trimmed = input.trim();
  if (trimmed.includes(`-----BEGIN ${ARMOR_HELLO}-----`)) return 'hello';
  if (trimmed.includes(`-----BEGIN ${ARMOR_REPLY}-----`)) return 'reply';
  return null;
}

function computeFingerprint(data: Uint8Array): Fingerprint {
  const digest = sha256(data);
  const full = bytesToHex(digest);
  const short = `${full.slice(0, 4)}-${full.slice(4, 8)}-${full.slice(8, 12)}-${full.slice(12, 16)}`;
  return { short, full };
}

// ---------- 1-RTT Ephemeral Post-Quantum Handshake (X-Wing) ----------

function deriveSessionKeys(
  mySide: SessionSide,
  sharedSecret: Uint8Array,
  helloBody: Uint8Array,
  replyBody: Uint8Array,
): SessionKeys {
  const transcript = sha256(concatBytes(helloBody, replyBody));
  const sessionMaster = hkdf(sha256, sharedSecret, transcript, INFO_SESSION, 32);

  try {
    const keyInitToResp = hkdf(sha256, sessionMaster, transcript, INFO_KEY_I_TO_R, 32);
    const keyRespToInit = hkdf(sha256, sessionMaster, transcript, INFO_KEY_R_TO_I, 32);
    const sasHex = bytesToHex(hmac(sha256, sessionMaster, DOMAIN_SAS));
    const sas = `${sasHex.slice(0, 4)}-${sasHex.slice(4, 8)}-${sasHex.slice(8, 12)}`;
    return { mySide, keyInitToResp, keyRespToInit, sas, sasFull: sasHex };
  } finally {
    zeroize(sessionMaster);
  }
}

export function createHello(): LocalHello {
  const { publicKey, secretKey } = ml_kem768_x25519.keygen();
  const body = concatBytes(new Uint8Array([PROTOCOL_VERSION, HANDSHAKE_HELLO]), publicKey);
  const helloHashPrefix = sha256(body).slice(0, HELLO_HASH_PREFIX_LEN);

  return {
    publicKey,
    secretKey,
    body,
    helloHashPrefix,
    armor: encodeArmor(ARMOR_HELLO, body),
    fingerprint: computeFingerprint(body),
  };
}

export function respondToHello(peerHelloArmor: string): {
  replyArmor: string;
  session: SessionKeys;
  peerFingerprint: Fingerprint;
} {
  const helloBody = decodeArmor(ARMOR_HELLO, peerHelloArmor);
  if (helloBody.length !== 2 + XWING_PK_LEN) {
    throw new Error('Invalid hello packet length');
  }
  if (helloBody[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported handshake version: ${helloBody[0]}`);
  }
  if (helloBody[1] !== HANDSHAKE_HELLO) {
    throw new Error('Invalid handshake type: expected HELLO');
  }

  const peerPublicKey = helloBody.subarray(2);
  const helloHashPrefix = sha256(helloBody).subarray(0, HELLO_HASH_PREFIX_LEN);
  const { cipherText: kemCt, sharedSecret } = ml_kem768_x25519.encapsulate(peerPublicKey);

  try {
    const replyBody = concatBytes(
      new Uint8Array([PROTOCOL_VERSION, HANDSHAKE_REPLY]),
      helloHashPrefix,
      kemCt,
    );
    const session = deriveSessionKeys('responder', sharedSecret, helloBody, replyBody);

    return {
      replyArmor: encodeArmor(ARMOR_REPLY, replyBody),
      session,
      peerFingerprint: computeFingerprint(helloBody),
    };
  } finally {
    zeroize(sharedSecret);
  }
}

export function acceptReply(myHello: LocalHello, peerReplyArmor: string): SessionKeys {
  if (myHello.secretKey.length !== XWING_SK_LEN) {
    throw new Error('Invalid local ephemeral secret key');
  }

  const replyBody = decodeArmor(ARMOR_REPLY, peerReplyArmor);
  if (replyBody.length !== 2 + HELLO_HASH_PREFIX_LEN + XWING_CT_LEN) {
    throw new Error('Invalid reply packet length');
  }
  if (replyBody[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported handshake version: ${replyBody[0]}`);
  }
  if (replyBody[1] !== HANDSHAKE_REPLY) {
    throw new Error('Invalid handshake type: expected REPLY');
  }

  const replyPrefix = replyBody.subarray(2, 2 + HELLO_HASH_PREFIX_LEN);
  if (!constantTimeEqual(replyPrefix, myHello.helloHashPrefix)) {
    throw new Error('Mismatched reply: this REPLY belongs to a different HELLO session');
  }

  const kemCt = replyBody.subarray(2 + HELLO_HASH_PREFIX_LEN);
  const sharedSecret = ml_kem768_x25519.decapsulate(kemCt, myHello.secretKey);
  try {
    return deriveSessionKeys('initiator', sharedSecret, myHello.body, replyBody);
  } finally {
    zeroize(sharedSecret);
  }
}

// ---------- Compact Forward-Secret Session Messaging & File Encryption ----------

function sendKeyOf(session: SessionKeys): Uint8Array {
  return session.mySide === 'initiator' ? session.keyInitToResp : session.keyRespToInit;
}

function recvKeyOf(session: SessionKeys): Uint8Array {
  return session.mySide === 'initiator' ? session.keyRespToInit : session.keyInitToResp;
}

function expectedPeerSideByte(mySide: SessionSide): number {
  return mySide === 'initiator' ? SIDE_BYTE.responder : SIDE_BYTE.initiator;
}

function encryptSessionRaw(session: SessionKeys, kindByte: number, payload: Uint8Array): Uint8Array {
  const nonce = randomBytes(GCM_NONCE_LEN);
  const header = concatBytes(
    new Uint8Array([PROTOCOL_VERSION, SIDE_BYTE[session.mySide], kindByte]),
    nonce,
  );
  const ciphertext = gcm(sendKeyOf(session), nonce, header).encrypt(payload);
  return concatBytes(header, ciphertext);
}

function decryptSessionRaw(
  session: SessionKeys,
  expectedKindByte: number,
  packet: Uint8Array,
): Uint8Array {
  const headerLen = 3 + GCM_NONCE_LEN; // 15 bytes
  if (packet.length < headerLen + GCM_TAG_LEN) {
    throw new Error('Invalid ciphertext: payload is too short');
  }
  if (packet[0] !== PROTOCOL_VERSION) {
    throw new Error(`Unsupported message version: ${packet[0]}`);
  }
  if (packet[1] !== expectedPeerSideByte(session.mySide)) {
    throw new Error('Wrong sender: expected ciphertext from peer');
  }
  if (packet[2] !== expectedKindByte) {
    throw new Error('Payload type mismatch');
  }

  const header = packet.subarray(0, headerLen);
  const nonce = packet.subarray(3, headerLen);
  const body = packet.subarray(headerLen);

  try {
    return gcm(recvKeyOf(session), nonce, header).decrypt(body);
  } catch {
    throw new Error('Decryption failed: wrong session or tampered ciphertext');
  }
}

export function encryptSessionText(session: SessionKeys, plaintext: string): string {
  const packet = encryptSessionRaw(session, KIND_TEXT, utf8Encoder.encode(plaintext));
  return SHORT_MSG_PREFIX + bytesToBase64(packet);
}

export function decryptSessionText(session: SessionKeys, compactToken: string): string {
  const trimmed = compactToken.trim();
  if (!trimmed.startsWith(SHORT_MSG_PREFIX)) {
    throw new Error(`Invalid ciphertext prefix: expected ${SHORT_MSG_PREFIX}`);
  }
  const packet = base64ToBytes(trimmed.slice(SHORT_MSG_PREFIX.length));
  const plaintextBytes = decryptSessionRaw(session, KIND_TEXT, packet);
  return utf8Decoder.decode(plaintextBytes);
}

export function sanitizeFilename(rawName: string): string {
  // Strip directory components and control characters to prevent path traversal on download.
  const base = rawName.split(/[/\\]/).pop() ?? '';
  const cleaned = base.replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'decrypted-file';
  }
  return cleaned;
}

export function encryptSessionFile(
  session: SessionKeys,
  filename: string,
  fileBytes: Uint8Array,
): { encryptedBytes: Uint8Array; downloadFilename: string } {
  const safeName = sanitizeFilename(filename);
  const nameBytes = utf8Encoder.encode(safeName);
  if (nameBytes.length > 0xffff) {
    throw new Error('Filename is too long');
  }

  const nameLenBuf = new Uint8Array(2);
  nameLenBuf[0] = (nameBytes.length >>> 8) & 0xff;
  nameLenBuf[1] = nameBytes.length & 0xff;

  const payload = concatBytes(nameLenBuf, nameBytes, fileBytes);
  const encryptedBytes = encryptSessionRaw(session, KIND_FILE, payload);
  const opaqueTag = bytesToHex(randomBytes(4)).toLowerCase();

  return {
    encryptedBytes,
    downloadFilename: `pqt-${opaqueTag}.enc`,
  };
}

export function decryptSessionFile(
  session: SessionKeys,
  encryptedBytes: Uint8Array,
): { filename: string; fileBytes: Uint8Array } {
  const payload = decryptSessionRaw(session, KIND_FILE, encryptedBytes);
  if (payload.length < 2) {
    throw new Error('Corrupted file payload: missing filename header');
  }

  const nameLen = (payload[0] << 8) | payload[1];
  if (2 + nameLen > payload.length) {
    throw new Error('Corrupted file payload: truncated filename');
  }

  const rawName = utf8Decoder.decode(payload.subarray(2, 2 + nameLen));
  const filename = sanitizeFilename(rawName);
  const fileBytes = payload.slice(2 + nameLen);

  return { filename, fileBytes };
}
