import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("dossier-label inline-flex w-fit max-w-full items-center gap-1 rounded-full border-2 border-brutal px-2 py-1", className)} {...props} />;
}
