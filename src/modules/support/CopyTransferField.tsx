"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

async function copyTransferText(text: string, value: HTMLElement): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // In-app browsers can expose the Clipboard API and deny writes.
  }
  const selection = window.getSelection();
  if (!selection) return false;
  const range = document.createRange();
  range.selectNodeContents(value);
  selection.removeAllRanges();
  selection.addRange(range);
  try {
    const copied = document.execCommand("copy");
    if (copied) selection.removeAllRanges();
    return copied;
  } catch {
    return false;
  }
}

export function CopyTransferField({ label, copyLabel, text }: { label: string; copyLabel: string; text: string }) {
  const t = useTranslations("Arena");
  const value = useRef<HTMLElement>(null);
  const [feedback, setFeedback] = useState<"copied" | "copyFailed">();

  async function copy() {
    if (value.current) setFeedback(await copyTransferText(text, value.current) ? "copied" : "copyFailed");
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t-2 border-dashed border-brutal py-2">
      <div className="min-w-0">
        <span className="block text-xs font-bold">{label}</span>
        <code ref={value} className="block break-all font-mono text-sm font-extrabold select-text">{text}</code>
      </div>
      <Button type="button" variant="outline" className="gap-1.5 px-2 text-xs" aria-label={copyLabel} onClick={copy}>
        <Copy size={15} aria-hidden />{t("copy")}
      </Button>
      <span className="col-span-2 text-xs font-bold" role="status">{feedback && t(feedback)}</span>
    </div>
  );
}
