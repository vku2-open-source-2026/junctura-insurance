// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
// Storage guard: this Tier 3 app keeps its business records on the Junctura DX-OS
// Tier 1 record store through @junctura/server-client. Server code must not use
// SQLite or write host files, except in tests.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const FORBIDDEN = /node:sqlite|DatabaseSync|better-sqlite3|writeFile|appendFile|createWriteStream/;
const TEST_PATH = /(^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[^/]+$/;

const listed = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "server"], { encoding: "utf8" });
assert.equal(listed.status, 0, "git ls-files failed: run inside the repository");
const files = [...new Set(listed.stdout.split("\0").filter(Boolean))]
  .filter(file => existsSync(file) && !TEST_PATH.test(file));

const violations = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r\n|\n|\r/);
  for (const [index, line] of lines.entries()) {
    if (FORBIDDEN.test(line)) violations.push(`${file}:${index + 1}: ${line.trim()}`);
  }
}

if (violations.length > 0) {
  console.error("Local storage is not allowed in server/; keep records on Junctura DX-OS Tier 1:");
  for (const violation of violations) console.error(`  ${violation}`);
  process.exitCode = 1;
} else {
  console.log(`Storage guard passed: ${files.length} server files scanned`);
}
