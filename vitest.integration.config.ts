import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

// The app's .env.local, handed to the test workers. Never printed.
// (Next's loadEnvConfig skips .env.local when NODE_ENV=test, so parse it directly.)
const envFile = path.join(__dirname, ".env.local");
const env = fs.existsSync(envFile) ? (parseEnv(fs.readFileSync(envFile, "utf8")) as Record<string, string>) : {};

/**
 * Integration tests against the linked Supabase project. They create
 * throwaway users/workspaces (…@example.com), exercise the real data layer and
 * RLS, then delete everything they created.  Run: npm run test:integration
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "server-only": path.resolve(__dirname, "tests/stubs/empty.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    env,
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
