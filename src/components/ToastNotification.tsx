"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

export type ToastVariant = "error" | "warning" | "success";

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  durationMs?: number;
}

interface ToastNotificationProps {
  toast: ToastItem | null;
  onDismiss: () => void;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; barTrack: string; barFill: string }
> = {
  error: {
    container: "bg-[#B42318] text-[#FFFFFF] border-[#6C151E]",
    barTrack: "bg-[#FFFFFF]/20",
    barFill: "bg-[#F5DABF]",
  },
  warning: {
    container: "bg-[#92400E] text-[#FFFBEB] border-[#78350F]",
    barTrack: "bg-[#FFFBEB]/20",
    barFill: "bg-[#FDE68A]",
  },
  success: {
    container: "bg-[#0F3D3A] text-[#F5DABF] border-[#0A2C2A]",
    barTrack: "bg-[#F5DABF]/20",
    barFill: "bg-[#F5DABF]",
  },
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === "success") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F5DABF] text-[#0F3D3A]"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M2.5 7.2L5.5 10.2L11.5 4"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect
          x="12"
          y="2"
          width="14.14"
          height="14.14"
          rx="2.2"
          transform="rotate(45 12 2)"
          fill="#FFFFFF"
        />
        <path
          d="M12 7.8V12.8"
          stroke={variant === "warning" ? "#92400E" : "#B42318"}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="12"
          cy="15.8"
          r="1.25"
          fill={variant === "warning" ? "#92400E" : "#B42318"}
        />
      </svg>
    </span>
  );
}

export function ToastNotification({
  toast,
  onDismiss,
}: ToastNotificationProps) {
  const durationMs = toast?.durationMs ?? 3500;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [toast, durationMs, onDismiss]);

  return (
    <div className="pointer-events-none fixed top-5 right-4 sm:right-6 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col items-end">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role={toast.variant === "success" ? "status" : "alert"}
            aria-live={toast.variant === "success" ? "polite" : "assertive"}
            initial={{ opacity: 0, x: 84, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 84, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            className={`pointer-events-auto relative w-full overflow-hidden rounded-lg border shadow-xl ${VARIANT_STYLES[toast.variant].container}`}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 pr-2">
              <ToastIcon variant={toast.variant} />
              <p className="flex-1 text-sm font-semibold leading-snug">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Tutup notifikasi"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-current opacity-85 hover:opacity-100 hover:bg-black/10"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3L11 11M11 3L3 11"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              </button>
            </div>

            <div className={`h-1 w-full ${VARIANT_STYLES[toast.variant].barTrack}`}>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationMs / 1000, ease: "linear" }}
                style={{ transformOrigin: "left" }}
                className={`h-full w-full ${VARIANT_STYLES[toast.variant].barFill}`}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
