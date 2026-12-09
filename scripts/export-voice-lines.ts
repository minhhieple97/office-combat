import { audioKey, seedScenarios } from "./seed-d1";

const locale = "vi";
const lines = seedScenarios.flatMap(({ scenario, copy, rounds }) => {
  const { slug, npcType } = scenario;
  const narrator = { boss: "tiendat", traxanh: "baotrang", hr: "baotrang" } as const;
  const npc = { boss: "huuduc", traxanh: "hamy", hr: "quangminh" } as const;
  const player = { hard: "giahuy", soft: "maichi", tactical: "kimoanh" } as const;
  const write = (line: string, text: string, voice: string) => ({ key: audioKey(locale, slug, line), text, voice });
  return [
    write("intro", copy.vi.introNarration, narrator[npcType]),
    ...rounds.flatMap((round, index) => {
      const prefix = `t${index + 1}`;
      return [
        ...Object.entries(round.reactions).map(([trigger, reaction]) =>
          write(`${prefix}-npc-${trigger}`, reaction.lines.vi[0], npc[npcType])),
        ...(["hard", "soft", "tactical"] as const).map((style) =>
          write(`${prefix}-card-${style}`, round.cards[style].lines.vi[1], player[style])),
      ];
    }),
  ];
});

process.stdout.write(JSON.stringify(lines));
