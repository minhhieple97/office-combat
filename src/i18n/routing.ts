import { defineRouting } from "next-intl/routing";
import { locales } from "@/domain/value-objects/locale.vo";

export const routing = defineRouting({
  locales,
  defaultLocale: "vi",
  localePrefix: "always",
});
