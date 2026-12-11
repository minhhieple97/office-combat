export interface SupportTipProgress {
  completedMatchIds: readonly string[];
  nextPromptAt: number | "first" | null;
}

export const initialSupportTipProgress: SupportTipProgress = { completedMatchIds: [], nextPromptAt: "first" };

export function canShowSupportTip(locale: string): boolean {
  return locale === "vi";
}

function firstPromptAt(matchId: string): number {
  let hash = 0;
  for (const character of matchId) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  return 4 + (hash % 3);
}

export function recordCompletedMatch(progress: SupportTipProgress, matchId: string): SupportTipProgress {
  if (progress.nextPromptAt === null || progress.completedMatchIds.includes(matchId)) return progress;
  return {
    completedMatchIds: [...progress.completedMatchIds, matchId],
    nextPromptAt: progress.nextPromptAt === "first" ? firstPromptAt(matchId) : progress.nextPromptAt,
  };
}

export function isSupportTipDue(progress: SupportTipProgress, locale: string, matchId: string): boolean {
  return canShowSupportTip(locale) && typeof progress.nextPromptAt === "number"
    && progress.completedMatchIds.at(-1) === matchId && progress.completedMatchIds.length >= progress.nextPromptAt;
}

export function dismissSupportTip(progress: SupportTipProgress): SupportTipProgress {
  return progress.nextPromptAt === null ? progress : { ...progress, nextPromptAt: progress.completedMatchIds.length + 10 };
}

export function acknowledgeSupportTip(progress: SupportTipProgress): SupportTipProgress {
  return { ...progress, nextPromptAt: null };
}
