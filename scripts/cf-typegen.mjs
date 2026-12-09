import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import ts from "typescript";

const source = "wrangler.jsonc";
const { config, error } = ts.parseConfigFileTextToJson(source, readFileSync(source, "utf8"));
if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));

// Keep the bindings usable on a clean checkout before the OpenNext entrypoint exists.
delete config.main;
mkdirSync(".wrangler", { recursive: true });
const configPath = ".wrangler/typegen.jsonc";
writeFileSync(configPath, JSON.stringify(config));

const require = createRequire(import.meta.url);
const wranglerRoot = dirname(require.resolve("wrangler/package.json"));
const outputPath = "src/types/cloudflare-env.d.ts";
const result = spawnSync(process.execPath, [
  join(wranglerRoot, "bin/wrangler.js"), "types", outputPath, "--config", configPath,
], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
if (result.status === 0) {
  const types = readFileSync(outputPath, "utf8");
  writeFileSync(outputPath, types.replace(/[ \t]+$/gm, ""));
}
