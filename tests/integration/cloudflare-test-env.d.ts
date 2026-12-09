import type { D1Migration } from "cloudflare:test";

declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: D1Migration[];
      TURNSTILE_ALLOW_LOCAL: "true";
      SEPAY_WEBHOOK_SECRET: string;
    }
  }
}
