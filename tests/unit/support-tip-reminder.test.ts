import { describe, expect, test } from "vitest";
import {
  acknowledgeSupportTip,
  canShowSupportTip,
  dismissSupportTip,
  initialSupportTipProgress,
  isSupportTipDue,
  recordCompletedMatch,
  type SupportTipProgress,
} from "@/application/services/support-tip-reminder";

function finishMatches(count: number, firstId = "c") {
  let progress = recordCompletedMatch(initialSupportTipProgress, firstId);
  for (let number = 2; number <= count; number++) {
    progress = recordCompletedMatch(progress, `match-${number}`);
  }
  return progress;
}

describe("support tip reminders", () => {
  test.each([["c", 4], ["a", 5], ["b", 6]])("first match %s sets a stable reminder at %i completed matches", (firstId, threshold) => {
    for (let completed = 1; completed <= threshold; completed++) {
      const progress = finishMatches(completed, firstId);
      const current = completed === 1 ? firstId : `match-${completed}`;
      expect(progress.nextPromptAt).toBe(threshold);
      expect(isSupportTipDue(progress, "vi", current)).toBe(completed === threshold);
    }
  });

  test("only Vietnamese results and manual entry can show the invitation", () => {
    const progress = finishMatches(4);
    expect(canShowSupportTip("vi")).toBe(true);
    expect(canShowSupportTip("en")).toBe(false);
    expect(isSupportTipDue(initialSupportTipProgress, "vi", "c")).toBe(false);
    expect(isSupportTipDue(progress, "en", "match-4")).toBe(false);
    expect(isSupportTipDue(progress, "vi", "match-3")).toBe(false);
    expect(isSupportTipDue(recordCompletedMatch(progress, "match-5"), "vi", "match-5")).toBe(true);
  });

  test("reloads, locale switches and older results count the same match once", () => {
    const progress = finishMatches(3);
    expect(recordCompletedMatch(progress, "match-3")).toBe(progress);
    expect(recordCompletedMatch(progress, "c")).toBe(progress);
    const threshold = recordCompletedMatch(progress, "match-4");
    expect(threshold.completedMatchIds).toHaveLength(4);
    expect(isSupportTipDue(threshold, "vi", "match-4")).toBe(true);
  });

  test("dismissing delays the next reminder by another ten completed matches", () => {
    let progress = dismissSupportTip(finishMatches(4));
    expect(isSupportTipDue(progress, "vi", "match-4")).toBe(false);
    for (let number = 5; number <= 14; number++) {
      const id = `match-${number}`;
      progress = recordCompletedMatch(progress, id);
      expect(isSupportTipDue(progress, "vi", id)).toBe(number === 14);
    }
  });

  test.each<SupportTipProgress>([initialSupportTipProgress, finishMatches(4)])("acknowledging stops automatic invitations permanently", (progress) => {
    const optedOut = acknowledgeSupportTip(progress);
    expect(optedOut.nextPromptAt).toBeNull();
    expect(dismissSupportTip(optedOut)).toBe(optedOut);
    expect(recordCompletedMatch(optedOut, "another-match")).toBe(optedOut);
    expect(isSupportTipDue(optedOut, "vi", "match-4")).toBe(false);
  });
});
