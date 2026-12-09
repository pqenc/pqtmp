import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ARMOR_MESSAGE,
  ARMOR_PRIVATE_KEY,
  ARMOR_PUBLIC_KEY,
  decodeArmor,
  decryptMessage,
  encodeArmor,
  encryptMessage,
  exportPrivateKey,
  generateKeyPair,
  importPrivateKey,
  parsePublicKey,
  zeroize,
} from '../src/crypto.ts';
import { TRANSLATIONS } from '../src/ui/i18n.ts';

test('Alice -> Bob hybrid post-quantum encrypt/decrypt round-trip', () => {
  const bob = generateKeyPair();
  const messages = [
    'Hello Bob!',
    '你好 Bob！这是一条抗量子加密消息 🔐🚀\n包含多行文本和特殊符号: <>&"\'',
    'こんにちは Bob！これは耐量子ハイブリッド暗号メッセージです 🔐🇯🇵',
    'A'.repeat(64 * 1024),
  ];

  for (const plaintext of messages) {
    const armored = encryptMessage(bob.publicKeyArmor, plaintext);
    assert.ok(armored.startsWith(`-----BEGIN ${ARMOR_MESSAGE}-----`));
    assert.ok(armored.endsWith(`-----END ${ARMOR_MESSAGE}-----`));

    const decrypted = decryptMessage(bob.secretKey, armored);
    assert.equal(decrypted, plaintext);
  }
});

test('encrypting identical plaintext twice produces distinct ciphertexts', () => {
  const bob = generateKeyPair();
  const ct1 = encryptMessage(bob.publicKeyArmor, 'same message');
  const ct2 = encryptMessage(bob.publicKeyArmor, 'same message');
  assert.notEqual(ct1, ct2);
  assert.equal(decryptMessage(bob.secretKey, ct1), 'same message');
  assert.equal(decryptMessage(bob.secretKey, ct2), 'same message');
});

test('wrong private key cannot decrypt message', () => {
  const bob = generateKeyPair();
  const eve = generateKeyPair();
  const ct = encryptMessage(bob.publicKeyArmor, 'top secret');

  assert.throws(
    () => decryptMessage(eve.secretKey, ct),
    /Decryption failed/,
  );
});

test('tampering with KEM ciphertext, nonce, or AEAD body fails authentication', () => {
  const bob = generateKeyPair();
  const armored = encryptMessage(bob.publicKeyArmor, 'integrity check');
  const originalBytes = decodeArmor(ARMOR_MESSAGE, armored);

  // Positions to flip: KEM ct byte, nonce byte, encrypted body byte, GCM tag byte
  const positions = [10, 1125, 1135, originalBytes.length - 1];
  for (const pos of positions) {
    const tampered = new Uint8Array(originalBytes);
    tampered[pos] ^= 0x01;
    const tamperedArmor = encodeArmor(ARMOR_MESSAGE, tampered);
    assert.throws(
      () => decryptMessage(bob.secretKey, tamperedArmor),
      /Decryption failed/,
      `Expected failure when flipping byte at index ${pos}`,
    );
  }
});

test('public key armor parsing and fingerprint formatting', () => {
  const alice = generateKeyPair();
  assert.ok(alice.publicKeyArmor.includes(`-----BEGIN ${ARMOR_PUBLIC_KEY}-----`));
  assert.match(alice.fingerprint.short, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.match(alice.fingerprint.full, /^[0-9A-F]{64}$/);

  const parsed = parsePublicKey(`  \n${alice.publicKeyArmor}\n  `);
  assert.deepEqual(parsed.publicKey, alice.publicKey);
  assert.deepEqual(parsed.fingerprint, alice.fingerprint);
});

test('passphrase-protected private key export and import round-trip', async () => {
  const bob = generateKeyPair();
  const secretMessage = encryptMessage(bob.publicKeyArmor, 'hello after backup restore');

  // Use logN=12 in unit tests for fast execution; production defaults to logN=15
  const exported = await exportPrivateKey(bob.secretKey, 'correct-horse-battery-staple', 12);
  assert.ok(exported.includes(`-----BEGIN ${ARMOR_PRIVATE_KEY}-----`));

  const restored = await importPrivateKey(exported, 'correct-horse-battery-staple');
  assert.deepEqual(restored.secretKey, bob.secretKey);
  assert.deepEqual(restored.publicKey, bob.publicKey);
  assert.deepEqual(restored.fingerprint, bob.fingerprint);
  assert.equal(decryptMessage(restored.secretKey, secretMessage), 'hello after backup restore');

  await assert.rejects(
    () => importPrivateKey(exported, 'wrong-passphrase'),
    /wrong passphrase/,
  );

  // Tamper with exported private key
  const raw = decodeArmor(ARMOR_PRIVATE_KEY, exported);
  raw[raw.length - 1] ^= 0xff;
  await assert.rejects(
    () => importPrivateKey(encodeArmor(ARMOR_PRIVATE_KEY, raw), 'correct-horse-battery-staple'),
    /wrong passphrase or corrupted key/,
  );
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
