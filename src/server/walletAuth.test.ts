import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Wallet } from 'ethers';
import { createWalletAuthService, normalizeWalletAddress } from './walletAuth';

test('normalizeWalletAddress validates and EIP-55 checksums valid addresses', () => {
  const w = Wallet.createRandom();
  assert.equal(normalizeWalletAddress(w.address.toLowerCase()), w.address);
  assert.equal(normalizeWalletAddress('not-an-address'), null);
  assert.equal(normalizeWalletAddress(12345), null);
});

test('wallet auth issues nonce, verifies ECDSA signature, rejects replay/mismatch, and revokes on logout', async () => {
  let clock = 1_700_000_000_000;
  const auth = createWalletAuthService({
    secret: crypto.randomBytes(32),
    now: () => clock,
  });

  const signer = Wallet.createRandom();
  const impostor = Wallet.createRandom();

  // 1. Issue nonce
  const challenge = auth.issueNonce({ address: signer.address.toLowerCase(), chainId: 56, domain: 'Slime Defense' });
  assert.equal(challenge.ok, true);
  if (!challenge.ok) return;
  assert.equal(challenge.address, signer.address);
  assert.ok(challenge.message.includes(challenge.nonce));
  assert.ok(challenge.message.includes('Chain ID: 56'));

  // 2. Wrong signer fails (consumes nonce to prevent brute replay)
  const badSig = await impostor.signMessage(challenge.message);
  const badVerify = auth.verifyAndIssueSession({
    address: signer.address,
    signature: badSig,
    nonce: challenge.nonce,
  });
  assert.equal(badVerify.ok, false);
  if (!badVerify.ok) {
    assert.equal(badVerify.status, 401);
  }

  // 3. Reusing consumed nonce even with valid signature fails (anti-replay)
  const realSigOldNonce = await signer.signMessage(challenge.message);
  const replayVerify = auth.verifyAndIssueSession({
    address: signer.address,
    signature: realSigOldNonce,
    nonce: challenge.nonce,
  });
  assert.equal(replayVerify.ok, false);

  // 4. Fresh nonce + real signature succeeds and returns Bearer session
  const challenge2 = auth.issueNonce({ address: signer.address, chainId: 137 });
  assert.equal(challenge2.ok, true);
  if (!challenge2.ok) return;

  const sig2 = await signer.signMessage(challenge2.message);
  const okVerify = auth.verifyAndIssueSession({
    address: signer.address,
    signature: sig2,
    nonce: challenge2.nonce,
    providerName: 'MetaMask',
    mode: 'injected',
  });
  assert.equal(okVerify.ok, true);
  if (!okVerify.ok) return;

  assert.equal(okVerify.session.address, signer.address);
  assert.equal(okVerify.session.chainId, 137);
  assert.equal(okVerify.session.providerName, 'MetaMask');

  const verifiedSession = auth.verifyBearerHeader(`Bearer ${okVerify.token}`);
  assert.ok(verifiedSession);
  assert.equal(verifiedSession?.address, signer.address);

  // 5. Logout revokes Bearer token immediately
  const revoked = auth.revokeBearerHeader(`Bearer ${okVerify.token}`);
  assert.equal(revoked, true);
  assert.equal(auth.verifyBearerHeader(`Bearer ${okVerify.token}`), null);

  // 6. Expired nonce fails
  const challenge3 = auth.issueNonce({ address: signer.address, chainId: 1 });
  assert.equal(challenge3.ok, true);
  if (!challenge3.ok) return;
  clock += 6 * 60 * 1000;
  const sig3 = await signer.signMessage(challenge3.message);
  const expiredVerify = auth.verifyAndIssueSession({
    address: signer.address,
    signature: sig3,
    nonce: challenge3.nonce,
  });
  assert.equal(expiredVerify.ok, false);
});
