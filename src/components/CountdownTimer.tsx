"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  nextResetIso: string;
}

export function CountdownTimer({ nextResetIso }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    function update() {
      const diff = new Date(nextResetIso).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining("00:00:00");
        return;
      }
      const hours = Math.floor(diff / 3_600_000);
      const minutes = Math.floor((diff % 3_600_000) / 60_000);
      const seconds = Math.floor((diff % 60_000) / 1_000);
      setRemaining(
        `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
      );
    }

    update();
    const interval = setInterval(update, 1_000);
    return () => clearInterval(interval);
  }, [nextResetIso]);

  return (
    <span className="tabular-nums text-xl font-bold text-[#F5DABF]" aria-live="off">
      {remaining}
    </span>
  );
}
