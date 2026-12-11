import { z } from "zod/mini";
import { initialSupportTipProgress, type SupportTipProgress } from "@/application/services/support-tip-reminder";

const key = "arena-support-tip";
const changed = "arena-support-tip-change";
const progressSchema = z.object({
  completedMatchIds: z.array(z.string()),
  nextPromptAt: z.union([z.int().check(z.positive()), z.literal("first"), z.null()]),
});

export function readSupportTipStorage(): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function parseSupportTipProgress(value: string | null): SupportTipProgress {
  try {
    const parsed = progressSchema.safeParse(JSON.parse(value ?? "null"));
    return parsed.success ? parsed.data : initialSupportTipProgress;
  } catch {
    return initialSupportTipProgress;
  }
}

export function updateSupportTipProgress(update: (progress: SupportTipProgress) => SupportTipProgress) {
  try {
    const current = parseSupportTipProgress(readSupportTipStorage());
    const next = update(current);
    if (current === next) return;
    window.localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(changed));
  } catch {
    // Storage can be blocked in private WebViews. Leave the manual invitation usable.
  }
}

export function subscribeToSupportTip(change: () => void) {
  window.addEventListener(changed, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(changed, change);
    window.removeEventListener("storage", change);
  };
}
