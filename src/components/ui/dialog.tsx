"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogContent({ children, className, ...props }: ComponentProps<typeof DialogPrimitive.Content>) {
  const t = useTranslations("Controls");
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-(--overlay)" />
      <DialogPrimitive.Content className={cn("brutal-panel fixed z-50 grid max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto p-4", className)} {...props}>
        {children}
        <DialogPrimitive.Close asChild>
          <Button variant="outline" size="icon" className="absolute top-3 right-3" aria-label={t("close")}><X size={20} /></Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function SheetContent({ className, ...props }: ComponentProps<typeof DialogPrimitive.Content>) {
  return <DialogContent className={cn("inset-x-0 bottom-0 mx-auto w-full max-w-md rounded-b-none pb-[max(1rem,env(safe-area-inset-bottom))]", className)} {...props} />;
}
