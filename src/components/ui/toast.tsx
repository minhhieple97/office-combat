"use client";

import * as ToastPrimitive from "@radix-ui/react-toast";
import { useState, type ReactNode } from "react";

export function useToast() {
  const [notice, setNotice] = useState({ id: 0, message: "" });
  return {
    notify: (message: string) => setNotice(({ id }) => ({ id: id + 1, message })),
    toast: notice.message && (
      <ToastPrimitive.Root key={notice.id} className="brutal-panel px-4 py-3 font-extrabold">
        <ToastPrimitive.Description>{notice.message}</ToastPrimitive.Description>
      </ToastPrimitive.Root>
    ),
  };
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <ToastPrimitive.Provider duration={2600}>
      {children}
      <ToastPrimitive.Viewport className="fixed inset-x-3 bottom-20 z-[60] mx-auto grid w-auto max-w-sm gap-2 outline-none" />
    </ToastPrimitive.Provider>
  );
}
