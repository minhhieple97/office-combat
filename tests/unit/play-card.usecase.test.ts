import { describe, expect, it, vi } from 'vitest';

import { PlayCardUseCase } from '@/application/use-cases/play-card.usecase';
import { RevealXrayUseCase } from '@/application/use-cases/reveal-xray.usecase';
import { ResumeMatchUseCase } from '@/application/use-cases/resume-match.usecase';
import { StartMatchUseCase } from '@/application/use-cases/start-match.usecase';
import type { Scenario } from '@/domain/entities/scenario.entity';
import type { IMatchRepository } from '@/domain/ports/match.repository.port';
import { InMemoryMatchRepository } from '@/infrastructure/repositories/memory/in-memory-match.repository';
import { InMemoryScenarioRepository } from '@/infrastructure/repositories/memory/in-memory-scenario.repository';
import { makeMatch, makeScenario, otherOwner, ownerKey } from './scenario.fixture';

function setup({ premium = false, accessible = false, verified = true, earnedPlaybook = false, content = {} }:
  { premium?: boolean; accessible?: boolean; verified?: boolean; earnedPlaybook?: boolean; content?: Partial<Scenario> } = {}) {
  const scenario = makeScenario({
    isPremium: premium,
    introAudioKey: premium ? null : 'voices/vi/late-night-ping/intro.opus',
    ...content,
  });
  const matches = new InMemoryMatchRepository();
  const scenarios = new InMemoryScenarioRepository([scenario]);
  const audioUrl = (key: string) => `/media/${key}`;
  const payments = { hasAccess: vi.fn(async () => accessible), settle: vi.fn(async () => 'ignored' as const) };
  const turnstile = { verify: vi.fn(async () => verified) };
  return {
    scenario, scenarios, matches, payments, turnstile,
    start: new StartMatchUseCase(scenarios, matches, turnstile, payments, audioUrl, {
      listLoot: async (ownerKey) => earnedPlaybook ? [{
        ownerKey, scenarioId: 'late-night-ping', bestStampCode: 'SURVIVOR', unlockedAt: 100,
      }] : [],
    }),
    play: new PlayCardUseCase(scenarios, matches, audioUrl),
    xray: new RevealXrayUseCase(scenarios, matches),
  };
}

describe('match use cases', () => {
  it('runs three public turns, reveals the selected reaction, and awards the localized loot', async () => {
    const { start, play, xray, matches, scenario, turnstile } = setup();
    const result = await start.execute({
      ownerKey, scenarioId: scenario.id, locale: 'vi', turnstileToken: 'token', ip: '203.0.113.5',
    });
    expect(turnstile.verify).toHaveBeenCalledWith('token', '203.0.113.5');
    expect(result.scenario.title).toBe(scenario.title);
    expect(result.introAudioUrl).toBe('/media/voices/vi/late-night-ping/intro.opus');
    expect(result.turn.npc.audioUrl).toBe('/media/voices/vi/late-night-ping/first.opus');
    expect(result.turn.cards).toHaveLength(3);
    expect(result.turn.cards.find((card) => card.style === 'tactical')?.audioUrl)
      .toBe('/media/voices/vi/late-night-ping/card.opus');
    expect(result.turn.cards.find((card) => card.style === 'hard')?.audioUrl).toBeNull();
    expect(result.scenario).not.toHaveProperty('loot');
    expect(result.turn.npc).not.toHaveProperty('xrayThought');
    expect(result.turn.cards.at(0)).not.toHaveProperty('delta');
    expect(result).not.toHaveProperty('ownerKey');
    const move = { id: result.matchId, ownerKey } as const;

    await expect(xray.execute(move)).resolves.toEqual({ xrayThought: 'Suy nghĩ 0-initial' });
    await expect(play.execute({ ...move, turnIndex: 0, cardId: 'card-0-tactical' })).resolves.toMatchObject({
      stats: { goal: 60, rapport: 60, boundary: 60 },
      status: 'in_progress',
      turn: { turnIndex: 1, npc: { triggerStyle: 'tactical', audioUrl: null } },
    });
    await expect(xray.execute({ ...move, turnIndex: 1 })).resolves.toEqual({ xrayThought: 'Suy nghĩ 1-tactical' });
    await expect(play.execute({ ...move, turnIndex: 1, cardId: 'card-1-tactical' })).resolves.toMatchObject({
      status: 'in_progress', turn: { turnIndex: 2 },
    });
    await expect(play.execute({ ...move, turnIndex: 2, cardId: 'card-2-tactical' })).resolves.toMatchObject({
      status: 'completed', endingStampCode: 'MASTER_NEGOTIATOR', loot: scenario.loot,
    });
    await expect(matches.get(move.id, ownerKey)).resolves.toMatchObject({
      currentTurnIndex: 3, status: 'completed', xrayUsedCount: 2,
      history: ['card-0-tactical', 'card-1-tactical', 'card-2-tactical'],
    });
    expect(matches.getLoot(ownerKey, scenario.id)?.bestStampCode).toBe('MASTER_NEGOTIATOR');
    await expect(xray.execute(move)).rejects.toMatchObject({ code: 'INVALID_TURN' });
    await expect(play.execute({ ...move, turnIndex: 2, cardId: 'card-2-tactical' })).rejects.toMatchObject({ status: 409 });
  });

  it('rejects future cards, repeated turns and unrelated owners without mutating the match', async () => {
    const { start, play, xray, matches, scenario } = setup();
    const { matchId: id } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi' });
    await expect(play.execute({ id, ownerKey, turnIndex: 0, cardId: 'card-1-tactical' })).rejects.toMatchObject({ status: 409 });
    await expect(play.execute({ id, ownerKey: otherOwner, turnIndex: 0, cardId: 'card-0-tactical' })).rejects.toMatchObject({ status: 404 });
    await expect(xray.execute({ id, ownerKey: otherOwner })).rejects.toMatchObject({ status: 404 });
    await expect(xray.execute({ id, ownerKey, turnIndex: 1 })).rejects.toMatchObject({ status: 409 });
    await play.execute({ id, ownerKey, turnIndex: 0, cardId: 'card-0-tactical' });
    await expect(play.execute({ id, ownerKey, turnIndex: 0, cardId: 'card-0-tactical' })).rejects.toMatchObject({ status: 409 });
    await expect(matches.get(id, ownerKey)).resolves.toMatchObject({
      currentTurnIndex: 1, xrayUsedCount: 0, history: ['card-0-tactical'],
    });
  });

  it('rejects competing turns and unlocks loot even on an early knockout', async () => {
    const { start, play, matches, scenario } = setup();
    const { matchId: id } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi' });
    const hardMove = { id, ownerKey, turnIndex: 0, cardId: 'card-0-hard' } as const;
    const [winner, loser] = await Promise.allSettled([play.execute(hardMove), play.execute(hardMove)]);
    expect(winner).toMatchObject({ status: 'fulfilled', value: {
      status: 'completed', endingStampCode: 'BRIDGE_BURNER', stats: { rapport: 0 },
    } });
    expect(loser).toMatchObject({ status: 'rejected', reason: { status: 409 } });
    expect(matches.getLoot(ownerKey, scenario.id)?.bestStampCode).toBe('BRIDGE_BURNER');
  });

  it('honors Turnstile and resolved premium entitlement before creating the match', async () => {
    const input = { ownerKey, scenarioId: 'late-night-ping', locale: 'vi' } as const;
    await expect(setup({ verified: false }).start.execute(input)).rejects.toMatchObject({ code: 'TURNSTILE_FAILED' });
    await expect(setup().start.execute({ ...input, scenarioId: 'missing' })).rejects.toMatchObject({ code: 'SCENARIO_NOT_FOUND' });
    await expect(setup({ premium: true }).start.execute(input)).rejects.toMatchObject({ code: 'PREMIUM_REQUIRED' });
    const { start, payments } = setup({ premium: true, accessible: true });
    await expect(start.execute(input)).resolves.toMatchObject({ introAudioUrl: null, scenario: { isPremium: true } });
    expect(payments.hasAccess).toHaveBeenCalledWith(ownerKey);
  });

  it('reports missing scenario data and an X-ray read that loses its turn', async () => {
    const empty = new InMemoryScenarioRepository();
    const { matches, scenarios } = setup();
    const match = makeMatch();
    await matches.create(match);
    const move = { id: match.id, ownerKey } as const;

    const xrayWithoutScenario = new RevealXrayUseCase(empty, matches);
    const playWithoutScenario = new PlayCardUseCase(empty, matches, (key) => key);
    await expect(xrayWithoutScenario.execute(move)).rejects.toMatchObject({ code: 'SCENARIO_NOT_FOUND' });
    await expect(playWithoutScenario.execute({ ...move, turnIndex: 0, cardId: 'card-0-tactical' }))
      .rejects.toMatchObject({ code: 'SCENARIO_NOT_FOUND' });
    const alreadyAdvanced: IMatchRepository = {
      create: matches.create.bind(matches),
      get: matches.get.bind(matches),
      commitTurn: matches.commitTurn.bind(matches),
      markXray: async () => false,
    };
    await expect(new RevealXrayUseCase(scenarios, alreadyAdvanced).execute(move)).rejects.toMatchObject({ status: 409 });
    await expect(matches.get(match.id, ownerKey)).resolves.toMatchObject({ xrayUsedCount: 0 });
  });

  it('resumes the same stats, localized journal and earned result for the owner', async () => {
    const { start, play, xray, matches, scenario } = setup();
    const english = makeScenario({ locale: 'en', title: 'Late ping', loot: { ...scenario.loot, title: 'Confirm priorities' },
      cards: scenario.cards.map((card) => ({ ...card, shortTitle: 'Set priorities' })) });
    const resume = new ResumeMatchUseCase(new InMemoryScenarioRepository([scenario, english]), matches, () => null);
    const { matchId: id } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi' });
    const move = { id, ownerKey } as const;
    await xray.execute({ ...move, turnIndex: 0 });
    await play.execute({ ...move, turnIndex: 0, cardId: 'card-0-tactical' });
    await expect(new ResumeMatchUseCase(new InMemoryScenarioRepository(), matches, () => null)
      .execute(id, scenario.id, ownerKey, 'en')).resolves.toBeNull();
    await expect(resume.execute(id, scenario.id, otherOwner, 'en')).resolves.toBeNull();
    await expect(resume.execute(id, 'another-dossier', ownerKey, 'en')).resolves.toBeNull();
    await expect(resume.execute(id, scenario.id, ownerKey, 'en')).resolves.toMatchObject({
      status: 'active',
      match: { matchId: id, scenario: { title: 'Late ping' }, stats: { goal: 60, rapport: 60, boundary: 60 }, turn: { turnIndex: 1 } },
      journal: [{ index: 0, title: 'Set priorities', stats: { goal: 10, rapport: 10, boundary: 10 } }],
    });
    await expect(matches.get(id, ownerKey)).resolves.toMatchObject({ locale: 'vi', currentTurnIndex: 1, xrayUsedCount: 1 });
    await play.execute({ ...move, turnIndex: 1, cardId: 'card-1-tactical' });
    await play.execute({ ...move, turnIndex: 2, cardId: 'card-2-tactical' });
    await expect(resume.execute(id, scenario.id, ownerKey, 'en')).resolves.toMatchObject({
      status: 'completed', result: { matchId: id, endingStampCode: 'MASTER_NEGOTIATOR', loot: { title: 'Confirm priorities' } },
    });
    const edited = { ...english, cards: english.cards.filter((card) => card.id !== 'card-0-tactical') };
    const fromEditedScenario = new ResumeMatchUseCase(new InMemoryScenarioRepository([edited]), matches, () => null);
    await expect(fromEditedScenario.execute(id, scenario.id, ownerKey, 'en')).resolves.toMatchObject({
      status: 'completed', journal: [{ index: 1 }, { index: 2 }],
    });
  });
});

it('forecasts the applied impact, rebuilds the pressure journal and scores the lowest meter', async () => {
  const { start, play, matches, scenarios, scenario } = setup();
  const resume = new ResumeMatchUseCase(scenarios, matches, () => null);
  const { matchId: id, turn } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi', ruleset: 'pressure-v1' });
  expect(turn).not.toHaveProperty('readStyle');
  const move = { id, ownerKey } as const;
  const second = await play.execute({ ...move, turnIndex: 0, cardId: 'card-0-tactical' });
  expect(second).toMatchObject({
    status: 'in_progress',
    turn: { readStyle: 'tactical', cards: expect.arrayContaining([
      expect.objectContaining({ style: 'hard', impact: { goal: 40, rapport: -17, boundary: 15 }, risk: { goal: 2, rapport: 2, boundary: 2 } }),
      expect.objectContaining({ style: 'soft', impact: { goal: 17, rapport: 12, boundary: 15 } }),
      expect.objectContaining({ style: 'tactical', impact: { goal: -12, rapport: -12, boundary: -12 } }),
    ]) },
  });
  await play.execute({ ...move, turnIndex: 1, cardId: 'card-1-soft' });
  await expect(resume.execute(id, scenario.id, ownerKey, 'vi')).resolves.toMatchObject({
    status: 'active',
    match: { stats: { goal: 77, rapport: 72, boundary: 75 }, turn: { readStyle: 'soft' } },
    journal: [
      { index: 0, stats: { goal: 10, rapport: 10, boundary: 10 } },
      { index: 1, stats: { goal: 17, rapport: 12, boundary: 15 } },
    ],
  });
  await expect(play.execute({ ...move, turnIndex: 2, cardId: 'card-2-tactical' })).resolves.toMatchObject({
    status: 'completed', challengeScore: 82, stats: { goal: 87, rapport: 82, boundary: 85 },
  });
  await expect(resume.execute(id, scenario.id, ownerKey, 'vi')).resolves.toMatchObject({
    status: 'completed', result: { challengeScore: 82 },
  });
});

it('shows zero movement for a capped stat on a pressure turn', async () => {
  const { matches, play } = setup();
  const match = makeMatch({ ruleset: 'pressure-v1', stats: { goal: 100, rapport: 50, boundary: 50 } });
  await matches.create(match);
  await expect(play.execute({ id: match.id, ownerKey, cardId: 'card-0-tactical', turnIndex: 0 })).resolves.toMatchObject({
    turn: { cards: expect.arrayContaining([expect.objectContaining({ style: 'hard', impact: { goal: 0, rapport: -17, boundary: 15 }, risk: { goal: 0, rapport: 2, boundary: 2 } })]) },
  });
});

it('forecasts an attached move and reconstructs its settled journal', async () => {
  const { start, play, matches, scenarios, scenario } = setup({ earnedPlaybook: true });
  const { matchId: id, ruleset } = await start.execute({ scenarioId: scenario.id, locale: 'vi', ruleset: 'evidence-v1', ownerKey });
  expect(ruleset).toBe('evidence-v1');
  const move = { id, ownerKey } as const;
  const next = await play.execute({ ...move, turnIndex: 0, cardId: 'card-0-tactical' });
  expect(next).toMatchObject({ turn: {
    hearing: { focus: 'boundary', options: [{ id: 'notes' }, { id: 'timestamp' }] },
    cards: expect.arrayContaining([expect.objectContaining({
      style: 'soft', impact: { goal: 17, rapport: 12, boundary: 2 },
      attachedImpacts: {
        notes: { goal: 14, rapport: 12, boundary: 11 },
        timestamp: { goal: 17, rapport: 8, boundary: 26 },
      },
    })]),
  } });
  await play.execute({ ...move, turnIndex: 1, cardId: 'card-1-soft', evidenceId: 'notes' });
  const resume = new ResumeMatchUseCase(scenarios, matches, () => null);
  expect(await resume.execute(id, scenario.id, ownerKey, 'vi')).toMatchObject({
    match: { stats: { goal: 74, rapport: 72, boundary: 71 }, turn: { hearing: { filed: { id: 'notes', turnIndex: 1 } } } },
    journal: [{ index: 0 }, { index: 1, evidenceId: 'notes', stats: { goal: 14, rapport: 12, boundary: 11 } }],
  });
  await expect(play.execute({ ...move, turnIndex: 2, cardId: 'card-2-tactical' })).resolves.toMatchObject({
    evidence: { score: 68, filed: { id: 'notes', turnIndex: 1 } },
  });
});

it('uses only a playbook unlocked by the owner and only in the loadout ruleset', async () => {
  const input = { ownerKey, scenarioId: 'late-night-ping', locale: 'vi', loadoutId: 'late-night-ping' } as const;
  const { start } = setup({ earnedPlaybook: true });
  await expect(start.execute({ ...input, ruleset: 'pressure-v1' })).rejects.toMatchObject({ code: 'INVALID_LOADOUT' });
  await expect(start.execute({ ...input, ruleset: 'evidence-v1' })).rejects.toMatchObject({ code: 'INVALID_LOADOUT' });
  await expect(start.execute({ ...input, ruleset: 'evidence-v2' })).rejects.toMatchObject({ code: 'INVALID_LOADOUT' });
  await expect(setup().start.execute({ ...input, ruleset: 'evidence-v2' })).rejects.toMatchObject({ code: 'LOADOUT_LOCKED' });
  const equipped = setup({ earnedPlaybook: true, content: { perk: 'read-room' } });
  await expect(equipped.start.execute({ ...input, ruleset: 'evidence-v2' })).resolves.toMatchObject({ loadoutPerk: 'read-room' });
  const other = setup({ earnedPlaybook: true, content: { id: 'other' } });
  const crossDossier = { ...input, scenarioId: 'other', ruleset: 'evidence-v2' } as const;
  await expect(other.start.execute(crossDossier)).rejects.toMatchObject({ code: 'INVALID_LOADOUT' });
  vi.spyOn(other.scenarios, 'getById').mockResolvedValueOnce(other.scenario).mockResolvedValueOnce(makeScenario({ perk: 'cover' }));
  await expect(other.start.execute(crossDossier)).resolves.toMatchObject({ loadoutPerk: 'cover' });
});

it('joins a second character in round two and reveals the thought only for the equipped match', async () => {
  const witness = { npcType: 'hr', name: 'Lan' } as const;
  const twist = { focus: 'rapport', style: 'soft', text: 'Lan asks who made the call.' } as const;
  const { start, play, scenario } = setup({ earnedPlaybook: true, content: {
    witness, twist, perk: 'read-room', format: 'group-chat', topic: 'scope', rulesetVersion: 'evidence-v2',
  } });
  const input = { ownerKey, scenarioId: scenario.id, locale: 'vi', ruleset: 'evidence-v2' } as const;
  const equipped = await start.execute({ ...input, loadoutId: scenario.id });
  expect(equipped.scenario).toMatchObject({ format: 'group-chat', topic: 'scope', rulesetVersion: 'evidence-v2' });
  expect(equipped.turn).not.toHaveProperty('witness');
  expect(equipped.turn).not.toHaveProperty('loadoutXray');
  const opening = { ownerKey, turnIndex: 0, cardId: 'card-0-tactical' } as const;
  const supported = await play.execute({ ...opening, id: equipped.matchId });
  expect(supported).toMatchObject({ turn: { witness, twist, loadoutXray: 'Suy nghĩ 1-tactical', cards: expect.arrayContaining([
    expect.objectContaining({ style: 'soft', impact: { goal: 17, rapport: 22, boundary: 2 } }),
    expect.objectContaining({ style: 'hard', impact: { goal: 40, rapport: -23, boundary: 2 } }),
  ]) } });
  const unarmed = await start.execute(input);
  const plain = await play.execute({ ...opening, id: unarmed.matchId });
  expect(plain).toMatchObject({ turn: { witness, twist } });
  if (plain.status !== 'in_progress') throw new Error('Opening unexpectedly ended.');
  expect(plain.turn).not.toHaveProperty('loadoutXray');
  const competitive = await start.execute({ ...input, ruleset: 'pressure-v1' });
  const next = await play.execute({ ...opening, id: competitive.matchId });
  if (next.status !== 'in_progress') throw new Error('Opening unexpectedly ended.');
  expect(next.turn).not.toHaveProperty('twist');
  expect(next.turn).not.toHaveProperty('loadoutXray');
});

it.each([
  { perk: 'cover', style: 'hard', evidenceId: undefined, rapport: -9, boundary: 2 },
  { perk: 'paper-trail', style: 'soft', evidenceId: 'notes', rapport: 12, boundary: 16 },
] as const)('casts and rebuilds the exact $perk activation after resume', async ({ perk, style, evidenceId, rapport, boundary }) => {
  const { start, play, matches, scenarios, scenario } = setup({ earnedPlaybook: true, content: { perk } });
  const { matchId: id } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi', ruleset: 'evidence-v2', loadoutId: scenario.id });
  await play.execute({ id, ownerKey, turnIndex: 0, cardId: 'card-0-tactical' });
  await expect(play.execute({ id, ownerKey, turnIndex: 1, cardId: `card-1-${style}`, evidenceId }))
    .resolves.toMatchObject({ loadoutActivation: perk });
  await expect(new ResumeMatchUseCase(scenarios, matches, () => null).execute(id, scenario.id, ownerKey, 'vi'))
    .resolves.toMatchObject({ journal: [{ index: 0 }, { index: 1, loadoutActivation: perk, stats: { rapport, boundary } }] });
  const final = await play.execute({ id, ownerKey, turnIndex: 2, cardId: 'card-2-tactical' });
  expect(final).not.toHaveProperty('loadoutActivation');
});

it('resolves a localized stamp title and the completed turn activation', async () => {
  const stampTitles = {
    EMPTY_HANDED: 'No deal', BRIDGE_BURNER: 'Call ended', YES_MAN: 'Signed anyway',
    SURVIVOR: 'Kept the file', MASTER_NEGOTIATOR: 'Terms signed',
  };
  const { start, play, scenario } = setup({ earnedPlaybook: true, content: { perk: 'paper-trail', stampTitles } });
  const { matchId: id } = await start.execute({ ownerKey, scenarioId: scenario.id, locale: 'vi', ruleset: 'evidence-v2', loadoutId: scenario.id });
  await play.execute({ id, ownerKey, turnIndex: 0, cardId: 'card-0-tactical' });
  await play.execute({ id, ownerKey, turnIndex: 1, cardId: 'card-1-soft' });
  await expect(play.execute({ id, ownerKey, turnIndex: 2, cardId: 'card-2-tactical', evidenceId: 'notes' }))
    .resolves.toMatchObject({ endingStampCode: 'MASTER_NEGOTIATOR', stampTitle: 'Terms signed', loadoutActivation: 'paper-trail' });
});
