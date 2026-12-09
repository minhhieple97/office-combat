import { env } from "cloudflare:workers";
import { applyD1Migrations, reset } from "cloudflare:test";
import { beforeEach, vi } from "vitest";
import { seedD1 } from "../../scripts/seed-d1";

vi.mock("@/infrastructure/cloudflare/env", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/infrastructure/cloudflare/env")>(),
  getEnv: async () => env,
}));

beforeEach(async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await seedD1(env.DB);
});
