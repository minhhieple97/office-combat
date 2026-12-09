import type { NpcMood, NpcType } from "@/domain/entities/scenario.entity";
import { cn } from "@/lib/utils";

const mouth: Record<NpcMood, string> = {
  calm: "M26 42h12", smug: "M25 42Q32 46 40 40", suspicious: "M26 43l12-2",
  angry: "M25 44Q32 36 40 44", shocked: "M28 43a4 4 0 1 0 8 0a4 4 0 1 0-8 0", impressed: "M24 40Q32 51 41 40",
};

const hair: Record<NpcType, string> = {
  boss: "M16 26C18 16 46 16 48 26",
  traxanh: "M15 42V29a17 17 0 0 1 34 0v14l-5-5V28l-12-8-12 9v10z",
  hr: "M15 27l5-12 25 3 4 10-9-5-14 2z",
};

export function BossAvatar({ mood = "calm", type = "boss", className }: {
  mood?: NpcMood; type?: NpcType; className?: string;
}) {
  return (
    <span aria-hidden className={cn("grid size-16 shrink-0 place-items-center rounded-full border-[2.5px] border-brutal shadow-brutal",
      mood === "angry" ? "bg-hard" : type === "traxanh" ? "bg-rapport" : type === "hr" ? "bg-soft" : "bg-primary", className)}>
      <svg viewBox="0 0 64 64" className="size-full" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="32" cy="34" r="18" fill={mood === "angry" ? "var(--avatar-rage)" : "var(--avatar-skin)"} />
        <path d={hair[type]} fill="var(--ink)" stroke="none" />
        {type !== "traxanh" && <><rect x="20" y="28" width="10" height="7" rx="2" fill="var(--paper)" /><rect x="34" y="28" width="10" height="7" rx="2" fill="var(--paper)" /><path d="M30 31h4" /></>}
        <circle cx="25" cy="31.5" r="1.25" fill="var(--ink)" />
        <circle cx="39" cy="31.5" r="1.25" fill="var(--ink)" />
        <path d={mouth[mood]} fill="none" />
        {mood === "angry" && <><path d="M20 24l9 4m15-4l-9 4" /><path d="M47 15l4 4m0-6l-4 9" stroke="var(--ink)" /></>}
        {mood === "shocked" && <path d="M51 23q-8 10 0 12q7-2 0-12z" fill="var(--accent-xray)" />}
        {mood === "impressed" && <path d="M51 12v11m-6-5h12" stroke="var(--ink)" />}
      </svg>
    </span>
  );
}
