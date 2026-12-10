import type { ActiveMatch, MatchOwnerKey } from '@/domain/entities/match.entity';
import { cardStyles, type CardStyle, type Scenario, type TriggerStyle } from '@/domain/entities/scenario.entity';
import type { SurvivalStats } from '@/domain/value-objects/survival-stats.vo';

export const ownerKey = 'guest:player-one' satisfies MatchOwnerKey;
export const otherOwner = 'guest:player-two' satisfies MatchOwnerKey;

const deltas: Record<CardStyle, SurvivalStats> = {
  hard: { goal: 30, rapport: -50, boundary: 15 },
  soft: { goal: 5, rapport: 12, boundary: -20 },
  tactical: { goal: 10, rapport: 10, boundary: 10 },
};

export function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  const turnIndices = [0, 1, 2];
  return {
    id: 'late-night-ping',
    slug: 'late-night-ping',
    code: '#01',
    category: 'boss',
    npcType: 'boss',
    isPremium: false,
    survivalRatePct: 25,
    title: 'Tin nhắn đêm khuya',
    subtitle: 'Sếp giao việc tối thứ Sáu',
    npcName: 'Sếp Minh',
    locale: 'vi',
    initialStats: { goal: 50, rapport: 50, boundary: 50 },
    introNarration: '22 giờ 30, điện thoại rung lên.',
    introAudioKey: 'voices/vi/late-night-ping/intro.opus',
    loot: {
      bookRef: 'Getting to Yes',
      title: 'Chốt lại ưu tiên',
      bullets: ['Nêu rõ việc đang làm', 'Đề nghị mốc thay thế', 'Xác nhận lại bằng văn bản'],
      copyTemplate: 'Em sẽ phản hồi vào sáng mai.',
      copyEmailTemplate: 'Em sẽ gửi bản cập nhật vào sáng mai.',
    },
    turns: turnIndices.flatMap((turnIndex) => {
      const triggers: readonly TriggerStyle[] = turnIndex === 0 ? ['initial'] : cardStyles;
      return triggers.map((triggerStyle) => ({
        id: `reaction-${turnIndex}-${triggerStyle}`,
        turnIndex,
        triggerStyle,
        mood: 'calm',
        shouldShake: false,
        sfxTrigger: null,
        metaLabel: 'Zalo',
        moodLabel: 'BÌNH THẢN',
        speechText: `Phản hồi ${turnIndex}-${triggerStyle}`,
        xrayThought: `Suy nghĩ ${turnIndex}-${triggerStyle}`,
        audioR2Key: turnIndex === 0 ? 'voices/vi/late-night-ping/first.opus' : null,
      }));
    }),
    cards: turnIndices.flatMap((turnIndex) => cardStyles.map((style) => ({
      id: `card-${turnIndex}-${style}`,
      turnIndex,
      style,
      voiceEmotion: 'tactical',
      delta: deltas[style],
      risk: { goal: 1, rapport: 2, boundary: 0 },
      badgeLabel: 'CHIẾN THUẬT',
      shortTitle: 'Chốt ưu tiên',
      fullLine: 'Việc nào cần làm trước ạ?',
      audioR2Key: style === 'tactical' ? 'voices/vi/late-night-ping/card.opus' : null,
    }))),
    ...overrides,
  };
}

export function makeMatch(overrides: Partial<ActiveMatch> = {}): ActiveMatch {
  return {
    id: 'fixed-match',
    ownerKey,
    scenarioId: 'late-night-ping',
    locale: 'vi',
    ruleset: 'classic',
    evidence: null,
    currentTurnIndex: 0,
    stats: { goal: 50, rapport: 50, boundary: 50 },
    history: [],
    xrayUsedCount: 0,
    createdAt: 100,
    status: 'in_progress',
    endingStampCode: null,
    completedAt: null,
    ...overrides,
  };
}
