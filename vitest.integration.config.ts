import { fileURLToPath } from "node:url";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

const migrationsPath = fileURLToPath(new URL("./drizzle/migrations", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    cloudflareTest(async () => ({
      miniflare: {
        compatibilityDate: "2026-08-15",
        compatibilityFlags: ["nodejs_compat"],
        d1Databases: ["DB"],
        kvNamespaces: ["APP_KV"],
        r2Buckets: ["MEDIA_BUCKET", "NEXT_INC_CACHE_R2_BUCKET"],
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations(migrationsPath),
          TURNSTILE_ALLOW_LOCAL: "true",
          SEPAY_WEBHOOK_SECRET: "local-integration-payment-secret",
          SEPAY_BANK: "MB",
          SEPAY_ACCOUNT: "0000000000",
        },
      },
    })),
  ],
  test: {
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["tests/integration/setup.ts"],
  },
});
