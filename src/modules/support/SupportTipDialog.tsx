"use client";

import { CupSoda } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  acknowledgeSupportTip, canShowSupportTip, dismissSupportTip, isSupportTipDue, recordCompletedMatch,
} from "@/application/services/support-tip-reminder";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useArenaMotion } from "@/modules/arena/arena-motion";
import { CopyTransferField } from "./CopyTransferField";
import { supportTipEnabled, supportTipRecipient, supportTipTiers } from "./support-tip-config";
import { parseSupportTipProgress, readSupportTipStorage, subscribeToSupportTip, updateSupportTipProgress } from "./support-tip-storage";

export function SupportTipTrigger() {
  const locale = useLocale();
  return supportTipEnabled && canShowSupportTip(locale) ? <ManualSupportTip /> : null;
}

function ManualSupportTip() {
  const t = useTranslations("SupportTip");
  const [open, setOpen] = useState(false);
  return <SupportTipDialog open={open} onOpenChange={setOpen}
    trigger={<Button type="button" variant="outline" className="justify-self-start"><CupSoda size={17} aria-hidden />{t("open")}</Button>} />;
}

export function SupportTipAfterMatch({ matchId }: { matchId: string }) {
  return supportTipEnabled ? <SupportTipReminder matchId={matchId} /> : null;
}

function SupportTipReminder({ matchId }: { matchId: string }) {
  const locale = useLocale();
  const saved = useSyncExternalStore(subscribeToSupportTip, readSupportTipStorage, () => null);
  const open = isSupportTipDue(parseSupportTipProgress(saved), locale, matchId);

  useEffect(() => {
    updateSupportTipProgress((progress) => recordCompletedMatch(progress, matchId));
  }, [matchId]);

  return canShowSupportTip(locale) ? <SupportTipDialog open={open} onOpenChange={(next) => {
    if (!next && open) updateSupportTipProgress(dismissSupportTip);
  }} /> : null;
}

function SupportTipDialog({ open, onOpenChange, trigger }: {
  open: boolean; onOpenChange: (open: boolean) => void; trigger?: ReactNode;
}) {
  const t = useTranslations("SupportTip");
  const motion = useArenaMotion();
  const [thanked, setThanked] = useState(false);

  function thank() {
    setThanked(true);
    updateSupportTipProgress(acknowledgeSupportTip);
  }

  function changeOpen(next: boolean) {
    if (!next) setThanked(false);
    onOpenChange(next);
  }

  return (
    <Dialog open={open || thanked} onOpenChange={changeOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-3">
        <div className="pr-12">
          <DialogTitle className="text-xl leading-snug font-black">{t("title")}</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-relaxed">{t("description")}</DialogDescription>
        </div>
        {thanked ? (
          <p role="status" className={`rounded-xl border-2 border-brutal bg-primary p-4 text-center font-black text-primary-foreground shadow-brutal ${motion === "full" ? "motion-safe:animate-[support-tip-thanks_240ms_ease-out]" : ""}`}>
            {t("thanks")}
          </p>
        ) : (
          <>
            <SupportTipChoices />
            <Button type="button" className="w-full" onClick={thank}>{t("acknowledge")}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SupportTipChoices() {
  const t = useTranslations("SupportTip");
  return (
    <Tabs defaultValue="tea" className="min-w-0">
      <TabsList aria-label={t("amount")} className="grid grid-cols-3">
        {supportTipTiers.map(({ id, amount }) => (
          <TabsTrigger value={id} key={id} className="min-w-0 px-1 py-1.5 text-center normal-case tracking-normal">
            {amount && <strong className="block text-sm">{amount}</strong>}
            {t(id)}
          </TabsTrigger>
        ))}
      </TabsList>
      {supportTipTiers.map((tier) => <TabsContent value={tier.id} key={tier.id}>
        <TransferDetails tier={tier} />
      </TabsContent>)}
    </Tabs>
  );
}

function TransferDetails({ tier }: { tier: (typeof supportTipTiers)[number] }) {
  const t = useTranslations("SupportTip");
  return (
    <div className="mt-3 grid gap-2">
      <figure className="grid justify-items-center gap-1.5 text-center">
        {/* A native image exposes the WebView's long-press save menu. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={tier.image} width={164} height={164} alt={t("qr", { tier: t(tier.id) })}
          className="size-[164px] rounded-lg border-2 border-brutal bg-(--paper) [-webkit-touch-callout:default]" />
        <figcaption className="text-xs">{t("save")}</figcaption>
      </figure>
      {supportTipRecipient.example && <p className="text-center text-xs font-bold">{t("example")}</p>}
      <div className="rounded-xl border-2 border-brutal bg-background px-2">
        <p className="py-2 text-xs">
          {t("bank")} <strong>{supportTipRecipient.bank}</strong><br />
          {t("recipient")} <strong>{supportTipRecipient.name}</strong>
        </p>
        <CopyTransferField label={t("account")} copyLabel={t("copyAccount")} text={supportTipRecipient.account} />
        <CopyTransferField label={t("note")} copyLabel={t("copyNote")} text={tier.transferNote} />
      </div>
    </div>
  );
}
