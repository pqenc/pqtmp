import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  acceptReply,
  ARMOR_HELLO,
  ARMOR_REPLY,
  createHello,
  decodeArmor,
  decryptSessionFile,
  decryptSessionText,
  detectHandshakeKind,
  encodeArmor,
  encryptSessionFile,
  encryptSessionText,
  respondToHello,
  sanitizeFilename,
  SHORT_MSG_PREFIX,
  zeroize,
  zeroizeHello,
  zeroizeSession,
} from '../src/crypto.ts';
import { TRANSLATIONS } from '../src/ui/i18n.ts';

test('1-RTT ephemeral X-Wing handshake derives matching directional keys and 48-bit SAS', () => {
  const aliceHello = createHello();
  assert.equal(detectHandshakeKind(aliceHello.armor), 'hello');

  const bob = respondToHello(aliceHello.armor);
  assert.equal(detectHandshakeKind(bob.replyArmor), 'reply');

  const aliceSession = acceptReply(aliceHello, bob.replyArmor);

  assert.deepEqual(aliceSession.keyInitToResp, bob.session.keyInitToResp);
  assert.deepEqual(aliceSession.keyRespToInit, bob.session.keyRespToInit);
  assert.equal(aliceSession.sas, bob.session.sas);
  assert.match(aliceSession.sas, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);

  zeroizeHello(aliceHello);
  zeroizeSession(aliceSession);
  zeroizeSession(bob.session);
});

test('handshake rejects mismatched replies and detects MITM via SAS divergence', () => {
  const aliceHello1 = createHello();
  const aliceHello2 = createHello();
  const bobResp1 = respondToHello(aliceHello1.armor);

  // Reply for HELLO #1 cannot be accepted for HELLO #2
  assert.throws(
    () => acceptReply(aliceHello2, bobResp1.replyArmor),
    /Mismatched reply/,
  );

  // Simulated active MITM: Eve responds to Alice and initiates to Bob separately -> SAS diverges
  const eveRespToAlice = respondToHello(aliceHello1.armor);
  const aliceSess = acceptReply(aliceHello1, eveRespToAlice.replyArmor);
  const eveHelloToBob = createHello();
  const bobRespToEve = respondToHello(eveHelloToBob.armor);
  assert.notEqual(aliceSess.sas, bobRespToEve.session.sas);

  // Corrupted armor lengths rejected
  const rawHello = decodeArmor(ARMOR_HELLO, aliceHello1.armor);
  assert.throws(
    () => respondToHello(encodeArmor(ARMOR_HELLO, rawHello.subarray(0, 100))),
    /Invalid hello packet length/,
  );
  const rawReply = decodeArmor(ARMOR_REPLY, bobResp1.replyArmor);
  assert.throws(
    () => acceptReply(aliceHello1, encodeArmor(ARMOR_REPLY, rawReply.subarray(0, 100))),
    /Invalid reply packet length/,
  );
});

test('compact PQT2 text ciphertexts are short, bidirectional, tamper-proof, and forward-secret', () => {
  const aliceHello = createHello();
  const bob = respondToHello(aliceHello.armor);
  const aliceSession = acceptReply(aliceHello, bob.replyArmor);
  const bobSession = bob.session;

  const shortMsg = '晚上吃啥';
  const compactCt = encryptSessionText(aliceSession, shortMsg);
  assert.ok(compactCt.startsWith(SHORT_MSG_PREFIX));
  // 15B header + 12B UTF-8 + 16B tag = 43B -> 60 chars Base64 + 5 chars prefix = 65 chars
  assert.ok(compactCt.length <= 70, `Expected <= 70 chars, got ${compactCt.length}`);
  assert.equal(decryptSessionText(bobSession, compactCt), shortMsg);

  const replyMsg = 'Hello Alice! 🍜 こんにちは';
  const replyCt = encryptSessionText(bobSession, replyMsg);
  assert.equal(decryptSessionText(aliceSession, replyCt), replyMsg);

  // Reflection: Alice cannot decrypt her own outgoing ciphertext
  assert.throws(() => decryptSessionText(aliceSession, compactCt), /Wrong sender/);

  // Another session cannot decrypt messages from this session
  const otherHello = createHello();
  const otherBob = respondToHello(otherHello.armor);
  assert.throws(() => decryptSessionText(otherBob.session, compactCt), /Decryption failed/);

  // Tamper check
  const badToken =
    compactCt.slice(0, -2) + (compactCt.at(-2) === 'A' ? 'B' : 'A') + compactCt.at(-1);
  assert.throws(() => decryptSessionText(bobSession, badToken), /Decryption failed|Invalid Base64/);
});

test('encrypted files hide original filename and restore it cleanly on decryption', () => {
  const aliceHello = createHello();
  const bob = respondToHello(aliceHello.armor);
  const aliceSession = acceptReply(aliceHello, bob.replyArmor);
  const bobSession = bob.session;

  const content = new Uint8Array(randomBytes(4096));
  const originalName = '2026 机密文件 🔐 日本語.pdf';

  const { encryptedBytes, downloadFilename } = encryptSessionFile(aliceSession, originalName, content);
  assert.match(downloadFilename, /^pqt-[0-9a-f]{8}\.enc$/);
  assert.ok(!downloadFilename.includes('机密'));
  assert.ok(!downloadFilename.includes('.pdf'));

  const restored = decryptSessionFile(bobSession, encryptedBytes);
  assert.equal(restored.filename, originalName);
  assert.deepEqual(restored.fileBytes, content);

  // Tampered file fails GCM authentication
  const tampered = new Uint8Array(encryptedBytes);
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(() => decryptSessionFile(bobSession, tampered), /Decryption failed/);
});

test('filename sanitization prevents path traversal', () => {
  assert.equal(sanitizeFilename('../../etc/passwd'), 'passwd');
  assert.equal(sanitizeFilename('C:\\Users\\secret\\report.docx'), 'report.docx');
  assert.equal(sanitizeFilename('..'), 'decrypted-file');
  assert.equal(sanitizeFilename('   '), 'decrypted-file');
});

test('zeroize wipes sensitive buffer', () => {
  const buf = new Uint8Array([1, 2, 3, 4, 255]);
  zeroize(buf);
  assert.deepEqual(buf, new Uint8Array([0, 0, 0, 0, 0]));
});

test('i18n dictionaries cover all locales and all template keys', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(Object.keys(TRANSLATIONS.zh).sort(), enKeys);
  assert.deepEqual(Object.keys(TRANSLATIONS.ja).sort(), enKeys);

  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const templateHtml = readFileSync(path.resolve(testDir, '../src/ui/template.html'), 'utf8');
  const attrMatches = templateHtml.matchAll(/data-i18n(?:-placeholder)?="([^"]+)"/g);

  for (const match of attrMatches) {
    const key = match[1];
    assert.ok(key in TRANSLATIONS.en, `Missing i18n key in template.html: ${key}`);
  }
});
