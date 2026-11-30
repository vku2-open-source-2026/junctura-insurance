// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { appendRecord, listRecords, storeUnavailable } from "../server/records.mjs";
import { memoryClient } from "./helpers.mjs";

test("record lists follow the v2 cursor until the last page", async () => {
  const client = memoryClient({ pageSize: 2 });
  for (const claimId of ["HS-1", "HS-2", "HS-3", "HS-4", "HS-5"]) await client.createRecord("checks", { claimId, at: "2026-11-01T00:00:00.000Z" });
  const records = await listRecords(client, "checks");
  assert.deepEqual(records.map(record => record.claimId), ["HS-1", "HS-2", "HS-3", "HS-4", "HS-5"]);
  assert.equal(records[0].id, "r-1");
});

test("a repeated cursor stops the list instead of looping forever", async () => {
  const calls = [];
  const client = {
    async request(path) {
      calls.push(path);
      return { ok: true, json: async () => ({ items: [{ id: "r-1", data: { claimId: "HS-1" } }], nextCursor: "same" }) };
    },
  };
  assert.deepEqual((await listRecords(client, "checks")).map(record => record.claimId), ["HS-1"]);
  assert.equal(calls.length, 2);
});

test("appends carry an idempotency key and the record body DX-OS 0.3 expects", async () => {
  const client = memoryClient();
  await appendRecord(client, "checks", { claimId: "HS-1", matches: true });
  const [request] = client.requests;
  assert.equal(request.method, "POST");
  assert.equal(request.path, "/v2/data/checks");
  assert.deepEqual(request.json, { data: { claimId: "HS-1", matches: true } });
  assert.match(request.idempotencyKey, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepEqual(client.records.map(record => record.data), [{ claimId: "HS-1", matches: true }]);
});

test("a failed append or list is reported as the record store being unavailable", async () => {
  const failingAppend = { request: async () => ({ ok: false }) };
  await assert.rejects(appendRecord(failingAppend, "checks", { claimId: "HS-1" }), { status: 503, code: "store-unavailable" });
  const failingList = { request: async () => ({ ok: false }) };
  await assert.rejects(listRecords(failingList, "checks"), { status: 503, code: "store-unavailable" });
  assert.equal(storeUnavailable().code, "store-unavailable");
});
