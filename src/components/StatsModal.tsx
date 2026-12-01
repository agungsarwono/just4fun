"use client";

import type { StoredStats } from "@/lib/storage";
import { ModalDialog } from "./ModalDialog";

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  stats: StoredStats;
}

export function StatsModal({ open, onClose, stats }: StatsModalProps) {
  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
      : 0;

  const maxDistributionValue = Math.max(
    1,
    ...Object.values(stats.guessDistribution),
  );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="stats-title"
      title="Statistik"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-4 gap-3 text-center">
          <div>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-bold text-[#6C151E] tabular-nums">
              {stats.gamesPlayed}
            </span>
            <span className="text-xs text-[#5C4941]">Dimainkan</span>
          </div>
          <div>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-bold text-[#0F3D3A] tabular-nums">
              {winRate}%
            </span>
            <span className="text-xs text-[#5C4941]">Menang</span>
          </div>
          <div>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-bold text-[#6C151E] tabular-nums">
              {stats.currentStreak}
            </span>
            <span className="text-xs text-[#5C4941]">Streak saat ini</span>
          </div>
          <div>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-bold text-[#0F3D3A] tabular-nums">
              {stats.maxStreak}
            </span>
            <span className="text-xs text-[#5C4941]">Streak terbaik</span>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-bold text-[#6C151E]">
            Distribusi Tebakan Harian
          </h3>
          <div className="space-y-1.5">
            {["1", "2", "3", "4", "5", "6", "7", "8"].map((key) => {
              const count = stats.guessDistribution[key] ?? 0;
              const widthPercent = Math.max(
                12,
                (count / maxDistributionValue) * 100,
              );
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-3 text-xs font-bold text-[#5C4941] tabular-nums text-right">
                    {key}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div
                      className="rounded bg-[#0F3D3A] px-2 py-0.5 text-right text-xs font-bold text-[#F5DABF] tabular-nums"
                      style={{ width: `${widthPercent}%`, minWidth: "24px" }}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/60 p-3 flex items-center justify-between text-sm">
          <span className="font-semibold text-[#241917]">Mode Bebas (Tanpa Batas)</span>
          <span className="font-bold text-[#6C151E] tabular-nums">
            {stats.freeGamesWon} menang dari {stats.freeGamesPlayed} main
          </span>
        </div>
      </div>
    </ModalDialog>
  );
}
