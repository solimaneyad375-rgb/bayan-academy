"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertIcon, CheckCircleIcon } from "./Icons";

type ToastTone = "ok" | "danger" | "warn";

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

const ToastContext = createContext<{
  toast: (message: string, tone?: ToastTone) => void;
}>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, tone: ToastTone = "ok") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[76px] z-50 mx-auto flex max-w-[460px] flex-col gap-2 px-5"
      >
        {items.map((item) => {
          const colors =
            item.tone === "danger"
              ? { bg: "var(--danger-bg)", fg: "var(--danger)", border: "var(--danger)" }
              : item.tone === "warn"
                ? { bg: "var(--warn-bg)", fg: "var(--warn)", border: "var(--warn)" }
                : { bg: "var(--ok-bg)", fg: "var(--ok)", border: "var(--ok)" };

          return (
            <div
              key={item.id}
              className="pointer-events-auto flex items-center gap-2.5 px-4 py-3"
              style={{
                backgroundColor: colors.bg,
                color: colors.fg,
                border: `1px solid ${colors.border}`,
                borderRadius: "14px",
                boxShadow: "var(--shadow-1)",
              }}
            >
              {item.tone === "danger" || item.tone === "warn" ? (
                <AlertIcon size={20} className="shrink-0" />
              ) : (
                <CheckCircleIcon size={20} className="shrink-0" />
              )}
              <span className="type-body-s font-medium">{item.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
