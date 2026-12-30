import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";

import { promoteNextForCopy } from "../loans/reservation-queue.service";

type Calls = {
  reservationFind: any[];
  reservationUpdate: any[];
  copyUpdate: any[];
};

function fakeTx(state: {
  next?: { id: string } | null;
  claimed?: number;
}) {
  const calls: Calls = {
    reservationFind: [],
    reservationUpdate: [],
    copyUpdate: [],
  };
  const tx = {
    reservation: {
      findFirst: async (args: any) => {
        calls.reservationFind.push(args);
        return state.next ?? null;
      },
      updateMany: async (args: any) => {
        calls.reservationUpdate.push(args);
        return { count: state.claimed ?? 1 };
      },
    },
    bookCopy: {
      updateMany: async (args: any) => {
        calls.copyUpdate.push(args);
        return { count: 1 };
      },
    },
  };
  return { tx: tx as any, calls };
}

// BR-07: bila ada reservasi WAITING, eksemplar ditahan (RESERVED) untuk reservasi tertua.
test("promoteNextForCopy menahan eksemplar untuk reservasi WAITING tertua", async () => {
  const { tx, calls } = fakeTx({ next: { id: "res-1" } });

  const promoted = await promoteNextForCopy(tx, "book-1", "copy-1");

  assert.equal(promoted, "res-1");
  assert.equal(calls.reservationFind.length, 1);
  assert.deepEqual(calls.reservationFind[0].orderBy, [
    { createdAt: "asc" },
    { id: "asc" },
  ]);
  assert.equal(calls.reservationFind[0].where.status, "WAITING");

  const resUpdate = calls.reservationUpdate[0];
  assert.equal(resUpdate.where.id, "res-1");
  assert.equal(resUpdate.where.status, "WAITING");
  assert.equal(resUpdate.data.status, "READY");
  assert.equal(resUpdate.data.copyId, "copy-1");
  assert.ok(resUpdate.data.readyAt instanceof Date);
  assert.ok(resUpdate.data.expiresAt instanceof Date);

  const copyUpdate = calls.copyUpdate[0];
  assert.equal(copyUpdate.where.id, "copy-1");
  assert.equal(copyUpdate.where.status, "AVAILABLE");
  assert.equal(copyUpdate.data.status, "RESERVED");
});

// BR-06: bila tidak ada antrean, eksemplar kembali AVAILABLE.
test("promoteNextForCopy mengembalikan eksemplar ke AVAILABLE bila antrean kosong", async () => {
  const { tx, calls } = fakeTx({ next: null });

  const promoted = await promoteNextForCopy(tx, "book-1", "copy-1");

  assert.equal(promoted, null);
  assert.equal(calls.reservationUpdate.length, 0);
  const copyUpdate = calls.copyUpdate[0];
  assert.equal(copyUpdate.where.id, "copy-1");
  assert.equal(copyUpdate.data.status, "AVAILABLE");
});

// PRD-008 FR-7: bila reservasi sudah diambil transaksi lain, jangan tahan eksemplar.
test("promoteNextForCopy tidak menahan eksemplar bila reservasi sudah diklaim transaksi lain", async () => {
  const { tx, calls } = fakeTx({ next: { id: "res-1" }, claimed: 0 });

  const promoted = await promoteNextForCopy(tx, "book-1", "copy-1");

  assert.equal(promoted, null);
  assert.equal(calls.copyUpdate.length, 0);
});
