import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertDemoEnvironment, devSecret, DemoVerification, DemoSessions } from '../src/security/demo.ts';

test('refuse non-demo backend deployment', () => {
  assert.doesNotThrow(() => assertDemoEnvironment('development'));
  assert.doesNotThrow(() => assertDemoEnvironment('test'));
  assert.throws(() => assertDemoEnvironment('production'), /Production is disabled/);
  assert.throws(() => assertDemoEnvironment('staging'));
});
test('known placeholder signing keys are not used as actual keys', () => {
  const a = devSecret('replace-with-unique-jwt-secret-before-deployment');
  const b = devSecret(undefined);
  assert.equal(a.length, 96);
  assert.notEqual(a,b);
});
test('verification purpose and contact are isolated and single-use', () => {
  const store = new DemoVerification(() => 1000);
  const code = store.issue('registration','demo@example.invalid');
  assert.equal(store.consume('reset','demo@example.invalid',code),false);
  assert.equal(store.consume('registration','other@example.invalid',code),false);
  assert.equal(store.consume('registration','demo@example.invalid',code),true);
  assert.equal(store.consume('registration','demo@example.invalid',code),false);
});
test('expired OTP is rejected and repeated issuance is throttled', () => {
  let now = 1000; const store = new DemoVerification(() => now);
  const code = store.issue('reset','demo@example.invalid');
  assert.throws(() => store.issue('reset','demo@example.invalid'));
  now += 601000;
  assert.equal(store.consume('reset','demo@example.invalid',code),false);
});
test('five wrong attempts invalidate code', () => {
  const store = new DemoVerification(() => 1000);
  const code = store.issue('reset','demo@example.invalid');
  const wrong = code === '100000' ? '100001' : '100000';
  for (let i=0;i<5;i++) assert.equal(store.consume('reset','demo@example.invalid',wrong),false);
  assert.equal(store.consume('reset','demo@example.invalid',code),false);
});
test('reset grant bound to user, one-time and expires', () => {
  let now=1000; const store=new DemoVerification(()=>now);
  const token=store.grantReset('fake-id');
  assert.equal(store.consumeReset('unknown-token'),null);
  assert.equal(store.consumeReset(token),'fake-id');
  assert.equal(store.consumeReset(token),null);
  const expired=store.grantReset('fake-id');
  now+=301000; assert.equal(store.consumeReset(expired),null);
});


test('session rotation is bound to user and rejects reused refresh credentials', () => {
  const sessions=new DemoSessions(()=>1000);
  const issued=sessions.create('user-a');
  assert.equal(sessions.active(issued.sessionId,'user-a'),true);
  assert.equal(sessions.active(issued.sessionId,'user-b'),false);
  assert.equal(sessions.rotate(issued.sessionId,'user-b',issued.refreshId),null);
  const rotated=sessions.rotate(issued.sessionId,'user-a',issued.refreshId);
  assert.equal(typeof rotated,'string');
  assert.equal(sessions.rotate(issued.sessionId,'user-a',issued.refreshId),null);
  sessions.revoke(issued.sessionId);
  assert.equal(sessions.active(issued.sessionId,'user-a'),false);
});
test('password reset can revoke all user sessions and session expiry is enforced', () => {
  let now=1000;const sessions=new DemoSessions(()=>now);
  const a=sessions.create('user-a'),b=sessions.create('user-a'),c=sessions.create('user-b');
  sessions.revokeUser('user-a');
  assert.equal(sessions.active(a.sessionId,'user-a'),false);
  assert.equal(sessions.active(b.sessionId,'user-a'),false);
  assert.equal(sessions.active(c.sessionId,'user-b'),true);
  now+=7*86400000+1;assert.equal(sessions.active(c.sessionId,'user-b'),false);
});
