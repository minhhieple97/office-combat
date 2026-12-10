import type { NpcMood, NpcType } from "@/domain/entities/scenario.entity";
import { cn } from "@/lib/utils";

const mouth: Record<NpcMood, string> = {
  calm: "M26 42h12", smug: "M25 42Q32 46 40 40", suspicious: "M26 43l12-2",
  angry: "M25 44Q32 36 40 44", shocked: "M28 43a4 4 0 1 0 8 0a4 4 0 1 0-8 0", impressed: "M24 40Q32 51 41 40",
};

type Portrait = { hair: string; badge: string; glasses: "square" | "reaction"; witness: "earpiece" | "earring" | "round-glasses" };

const portraits: Record<NpcType, Portrait> = {
  boss: { hair: "M16 26C18 16 46 16 48 26", badge: "bg-primary", glasses: "square", witness: "earpiece" },
  traxanh: { hair: "M15 42V29a17 17 0 0 1 34 0v14l-5-5V28l-12-8-12 9v10z", badge: "bg-rapport", glasses: "reaction", witness: "earring" },
  hr: { hair: "M15 27l5-12 25 3 4 10-9-5-14 2z", badge: "bg-soft", glasses: "square", witness: "round-glasses" },
};

export function BossAvatar({ mood = "calm", type = "boss", className, animated = false, witness = false }: {
  mood?: NpcMood; type?: NpcType; className?: string; animated?: boolean; witness?: boolean;
}) {
  const portrait = portraits[type];
  const accessory = witness ? portrait.witness : undefined;
  const glasses = portrait.glasses !== "reaction" || (animated && (mood === "smug" || mood === "shocked"));
  const lensRadius = accessory === "round-glasses" ? 3.5 : 2;
  return (
    <span aria-hidden data-mood={animated ? mood : undefined} className={cn("grid size-16 shrink-0 place-items-center rounded-full border-[2.5px] border-brutal shadow-brutal",
      mood === "angry" ? "bg-hard" : portrait.badge, className)}>
      <svg viewBox="0 0 64 64" className={cn("size-full", animated && "boss-face overflow-visible")} stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round">
        <circle className="boss-skin" cx="32" cy="34" r="18" fill={mood === "angry" ? "var(--avatar-rage)" : "var(--avatar-skin)"} />
        <path d={portrait.hair} fill="var(--ink)" stroke="none" />
        {glasses && <g className="boss-glasses" fill="var(--paper)">
          <rect x="20" y="28" width="10" height="7" rx={lensRadius} /><rect x="34" y="28" width="10" height="7" rx={lensRadius} /><path d="M30 31h4" />
        </g>}
        <circle cx="25" cy="31.5" r="1.25" fill="var(--ink)" />
        <circle cx="39" cy="31.5" r="1.25" fill="var(--ink)" />
        <path className="boss-mouth" d={mouth[mood]} fill="none" />
        {accessory === "earpiece" && <path d="M48 34h3v5l-7 4h-4" fill="none" />}
        {accessory === "earring" && <circle cx="48" cy="42" r="2.5" fill="var(--primary)" />}
        <BossMoodDetails mood={mood} animated={animated} />
      </svg>
    </span>
  );
}

function BossMoodDetails({ mood, animated }: { mood: NpcMood; animated: boolean }) {
  switch (mood) {
    case "angry":
      return <>
        <path d="M20 24l9 4m15-4l-9 4" />
        <path className="boss-vein" d="M47 15l4 4m0-6l-4 9" />
        {animated && <g fill="var(--card)" className="boss-steam">
          <path d="M9 24l-1-6C0 20 0 13 5 12 4 7 12 7 12 12c6-2 9 6 2 7z" />
          <path d="M55 32l2-6c-6-2-3-8 1-7 0-5 7-5 7 0 6 2 4 8-3 8z" />
        </g>}
      </>;
    case "smug":
      return animated && <path d="M21 25l8-2m7 2q5-5 9-1" fill="none" />;
    case "shocked":
      return <g className="boss-sweat" fill="var(--accent-xray)">
        <path d="M51 23q-8 10 0 12q7-2 0-12z" />
        {animated && <path d="M56 36q-5 6 0 8q5-2 0-8z" />}
      </g>;
    case "impressed":
      return <g className="boss-sparkles">
        <path d="M51 12v11m-6-5h12" />
        {animated && <path d="M56 30v7m-4-3h8M10 17v8m-4-4h8" />}
      </g>;
    default:
      return null;
  }
}
