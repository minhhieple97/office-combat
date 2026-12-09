"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Widget = {
  render: (container: HTMLElement, options: {
    sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void;
  }) => string;
  remove: (id: string) => void;
};

export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const widget = (window as Window & { turnstile?: Widget }).turnstile;
    if (!loaded || !widget || !node.current) return;
    const id = widget.render(node.current, {
      sitekey: siteKey, callback: onToken, "expired-callback": () => onToken(""), "error-callback": () => onToken(""),
    });
    return () => widget.remove(id);
  }, [loaded, onToken, siteKey]);
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setLoaded(true)} />
    <div ref={node} className="max-w-full" />
  </>;
}
