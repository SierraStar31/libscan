import "./test-env";
import { test } from "node:test";
import assert from "node:assert/strict";

import { isSessionStale, signSession, readSession } from "@/lib/auth/session";

// BR-6 PRD-002 / BR-18: token yang terbit sebelum passwordChangedAt ditolak.
test("isSessionStale false bila passwordChangedAt belum diisi", () => {
  assert.equal(isSessionStale(1_000_000, null), false);
});

test("isSessionStale true bila token terbit sebelum passwordChangedAt", () => {
  const iat = 1_700_000_000; // detik
  const changed = new Date(iat * 1000 + 5_000); // 5 detik sesudahnya
  assert.equal(isSessionStale(iat, changed), true);
});

test("isSessionStale false bila token terbit sesudah passwordChangedAt", () => {
  const iat = 1_700_000_000;
  const changed = new Date(iat * 1000 - 5_000);
  assert.equal(isSessionStale(iat, changed), false);
});

test("readSession membaca sub dan iat dari token yang ditandatangani", async () => {
  const token = await signSession("user-123");
  const session = await readSession(token);
  assert.ok(session);
  assert.equal(session?.sub, "user-123");
  assert.equal(typeof session?.iat, "number");
});

test("readSession null untuk token tidak valid", async () => {
  assert.equal(await readSession("bukan-token"), null);
});
