// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { appendRecord, listRecords, storeUnavailable } from "./records.mjs";

/**
 * An append-only collection on the Junctura record store. Only the listed fields are stored.
 * Logs can opt in to returning core record IDs on reads.
 */
export function createEventLog({ client, collection, fields, key = "claimId", includeRecordId = false }) {
  const pick = source => Object.fromEntries(fields.map(field => [field, source?.[field]]).filter(([, value]) => value !== undefined));
  return Object.freeze({
    async add(entry) {
      const record = pick(entry);
      try {
        await appendRecord(client, collection, record);
      } catch {
        throw storeUnavailable();
      }
      return record;
    },
    async list() {
      try {
        return (await listRecords(client, collection))
          .filter(entry => typeof entry.at === "string" && typeof entry[key] === "string")
          .map(entry => includeRecordId ? { ...pick(entry), recordId: entry.id } : pick(entry))
          .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
      } catch {
        throw storeUnavailable();
      }
    },
  });
}

/** Junctura calls this insurer made. Never holds treatment data: the answer is only yes or no. */
export const createCallLog = ({ client }) => createEventLog({
  client, collection: "call-log", fields: ["capability", "purpose", "outcome", "claimId", "assessor", "assessorName", "at"],
});

/** The newest yes/no match result per claim, kept so the queue can show it. */
export const createChecks = ({ client }) => createEventLog({
  client, collection: "checks", includeRecordId: true, fields: ["claimId", "matches", "checkedAt", "assessor", "assessorName", "at"],
});

/** Decisions on claims: accepted, rejected or explanation requested, always with a reason. */
export const createDecisions = ({ client }) => createEventLog({
  client, collection: "decisions", includeRecordId: true, fields: ["claimId", "kind", "reason", "amountVnd", "assessor", "assessorName", "at"],
});

/** Payment batches: the accepted claims paid together, with the total. */
export const createSettlements = ({ client }) => createEventLog({
  client, collection: "settlements", key: "settlementId",
  fields: ["settlementId", "claimIds", "count", "totalVnd", "createdBy", "createdByName", "at"],
});
