// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { fileURLToPath } from "node:url";
import webConfig from "../web/vite.config";

// Workflow tests live beside the API tests and use the web app's dependencies.
const webModules = fileURLToPath(new URL("../web/node_modules/", import.meta.url));

export default {
  ...webConfig,
  root: fileURLToPath(new URL("..", import.meta.url)),
  resolve: {
    alias: [{
      find: /^(vitest|react(?:\/.*)?|@testing-library\/(?:react|user-event)|@junctura\/health-ui)$/,
      replacement: `${webModules}$1`,
    }],
  },
  test: { include: ["tests/insurance-workflow.test.tsx"] },
};
