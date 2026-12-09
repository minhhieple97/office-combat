import { getPlatformProxy } from "wrangler";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { seedD1, seedScenarios } from "./seed-d1";

async function main() {
  const { values } = parseArgs({ options: { "persist-to": { type: "string" } } });
  const directory = values["persist-to"];
  const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>({
    persist: directory ? { path: resolve(directory, "v3") } : true,
    envFiles: [],
    remoteBindings: false,
  });
  try {
    await seedD1(env.DB);
    process.stdout.write(`Seeded ${seedScenarios.length} local scenarios in Vietnamese and English.\n`);
  } finally {
    await dispose();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
