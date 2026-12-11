"use client";

import { CheckCircle2, Copy, Crown, Eye, Layers } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { CheckoutView } from "@/application/use-cases/open-checkout.usecase";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import { api, ApiError } from "./api-client";

type CheckoutState = CheckoutView | { status: "loading" | "disabled" | "error" };

function CheckoutOrder({ order }: { order: Extract<CheckoutView, { status: "pending" }> }) {
  const t = useTranslations("Checkout");
  const a = useTranslations("Arena");
  const { notify, toast } = useToast();
  const [showQrLink, setShowQrLink] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(order.code);
      notify(a("copied"));
    } catch {
      notify(a("copyFailed"));
    }
  }

  return (
    <div className="grid justify-items-center gap-3 text-center">
      <p className="dossier-label">{t("hint")}</p>
      {/* The generated image URL changes per order and the provider owns its dimensions. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!showQrLink && <img src={order.qrUrl} alt={t("qr")} width={176} height={176} className="aspect-square rounded-xl border-2 border-brutal bg-(--paper)" onError={() => setShowQrLink(true)} />}
      {showQrLink && <p role="status">{t("qrError")} <a href={order.qrUrl} target="_blank" rel="noreferrer" className="underline">{t("openQr")}</a></p>}
      <div className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-brutal bg-background p-2">
        <span className="min-w-0 text-left"><span className="dossier-label block">{t("code")}</span><code className="break-all">{order.code}</code></span>
        <Button type="button" size="icon" variant="outline" aria-label={a("copy")} onClick={copy}><Copy size={18} /></Button>
      </div>
      <p role="status" className="dossier-label">{t("waiting")}</p>
      {toast}
    </div>
  );
}

export function CheckoutDialog({ compact = false, initiallyPaid = false }: { compact?: boolean; initiallyPaid?: boolean }) {
  const t = useTranslations("Checkout");
  const site = useTranslations("Site");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<CheckoutState>({ status: initiallyPaid ? "paid" : "loading" });

  const creating = useRef(false);

  async function createOrder() {
    if (creating.current) return;
    creating.current = true;
    setState({ status: "loading" });
    try {
      setState(await api<CheckoutView>("payment", { method: "POST" }));
    } catch (error) {
      setState({ status: error instanceof ApiError && error.code === "PAYMENT_DISABLED" ? "disabled" : "error" });
    } finally {
      creating.current = false;
    }
  }

  useEffect(() => {
    if (!open || state.status !== "pending") return;
    const controller = new AbortController();
    const id = window.setInterval(async () => {
      try {
        const { paid } = await api<{ paid: boolean }>("payment", { signal: controller.signal });
        if (paid && !controller.signal.aborted) setState({ status: "paid" });
      } catch { /* A later poll can recover from a transient connection error. */ }
    }, 2500);
    return () => { window.clearInterval(id); controller.abort(); };
  }, [open, state.status]);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next && state.status !== "pending" && state.status !== "paid") void createOrder();
    if (!next && state.status === "paid" && !initiallyPaid) router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild><Button type="button" size={compact ? "icon" : "default"} aria-label={t(state.status === "paid" ? "paid" : "open")}>
        <Crown size={19} aria-hidden /> {!compact && t("open")}
      </Button></DialogTrigger>
      <DialogContent className="top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2">
        <div className="pr-12">
          <p className="dossier-label">{t("kicker")}</p>
          <DialogTitle className="mt-1 text-xl font-black uppercase">{t("title")}</DialogTitle>
        </div>
        <DialogDescription className="rounded-xl border-2 border-brutal bg-primary p-3 text-center text-primary-foreground">
          <strong className="block text-3xl font-black">{t("price")}</strong><span className="dossier-label">{t("season")}</span>
        </DialogDescription>
        <ul className="grid gap-2 text-sm">
          {([{ Icon: CheckCircle2, key: "cases" }, { Icon: Eye, key: "lens" }, { Icon: Layers, key: "templates" }] as const).map(({ Icon, key }) =>
            <li key={key} className="flex items-center gap-2"><Icon size={18} aria-hidden />{t(key)}</li>)}
        </ul>
        {state.status === "pending" && <CheckoutOrder order={state} />}
        {state.status === "paid" && <p role="status" className="dossier-label rounded-xl border-2 border-brutal bg-soft p-3 text-(--ink)">{t("paid")}</p>}
        {state.status === "loading" && <p role="status">{t("loading")}</p>}
        {state.status === "disabled" && <p role="status">{t("unavailable")}</p>}
        {state.status === "error" && <div role="alert">{site("error")} <Button onClick={createOrder}>{t("retry")}</Button></div>}
      </DialogContent>
    </Dialog>
  );
}
