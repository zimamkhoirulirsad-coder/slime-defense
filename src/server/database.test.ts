import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Wallet } from 'ethers';
import { ADMIN_FEATURES } from '../components/admin/featureCatalog';
import { createDatabaseService } from './database';
import { createWalletAuthService } from './walletAuth';

test('admin feature catalog defines exactly 100 unique numbered features (#001-#100)', () => {
  assert.equal(ADMIN_FEATURES.length, 100);
  const ids = new Set(ADMIN_FEATURES.map((f) => f.id));
  assert.equal(ids.size, 100);
  for (let i = 1; i <= 100; i++) {
    assert.ok(ids.has(i), `Missing feature #${i}`);
  }
});

test('database service seeds demo data, runs integrity check, and previews tables', () => {
  const db = createDatabaseService(() => 'test_fp_1234');
  db.seedSampleData('test-runner');
  const st = db.getState();

  assert.ok(Object.keys(st.players).length >= 3);
  assert.ok(st.withdrawals.length >= 2);
  assert.ok(st.battleRuns.length >= 2);

  const check = db.runIntegrityCheck();
  assert.equal(check.ok, true);
  assert.equal(check.issues.length, 0);

  const preview = db.safeTablePreview('slime_catalog', 5);
  assert.ok(Array.isArray(preview) && preview.length > 0);
});

test('walletAuth supports session listing, single kick, revoke all, and secret rotation', async () => {
  const auth = createWalletAuthService({ secret: crypto.randomBytes(32) });
  const w = Wallet.createRandom();
  const ch = auth.issueNonce({ address: w.address, chainId: 1 });
  assert.equal(ch.ok, true);
  if (!ch.ok) return;

  const sig = await w.signMessage(ch.message);
  const verified = auth.verifyAndIssueSession({
    address: w.address,
    signature: sig,
    nonce: ch.nonce,
    providerName: 'MetaMask',
    mode: 'injected',
  });
  assert.equal(verified.ok, true);
  if (!verified.ok) return;

  const sessions = auth.listActiveSessions();
  assert.equal(sessions.length, 1);

  assert.equal(auth.revokeSessionById(sessions[0].jti), true);
  assert.equal(auth.listActiveSessions().length, 0);
  assert.equal(auth.verifyBearerHeader(`Bearer ${verified.token}`), null);

  const fp1 = auth.getSecretFingerprint();
  const fp2 = auth.rotateSigningSecret();
  assert.notEqual(fp1, fp2);
});

test('setPlayerUsernameOnce enforces one-time lock and case-insensitive uniqueness', async () => {
  const db = createDatabaseService(() => 'test_fp_username');
  const w1 = Wallet.createRandom().address;
  const w2 = Wallet.createRandom().address;
  const suffix = Math.floor(Math.random() * 100000);
  const name1 = `Drg_${suffix}`;
  const name2 = `Frs_${suffix}`;

  const first = await db.setPlayerUsernameOnce(w1, name1);
  assert.equal(first.ok, true);
  assert.equal(first.profile?.nickname, name1);

  const secondTry = await db.setPlayerUsernameOnce(w1, 'AnotherName');
  assert.equal(secondTry.ok, false);
  assert.equal(secondTry.status, 409);

  const duplicate = await db.setPlayerUsernameOnce(w2, name1.toLowerCase());
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.status, 409);

  const uniqueOther = await db.setPlayerUsernameOnce(w2, name2);
  assert.equal(uniqueOther.ok, true);
  assert.equal(uniqueOther.profile?.nickname, name2);
});
