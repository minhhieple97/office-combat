import { getPlatformProxy } from "wrangler";
import { seedD1, seedScenarios } from "./seed-d1";

async function main() {
  const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>({
    persist: true,
    remoteBindings: false,
  });
  try {
    await seedD1(env.DB);
    console.log(`Seeded ${seedScenarios.length} local scenarios in Vietnamese and English.`);
  } finally {
    await dispose();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
