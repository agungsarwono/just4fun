"use client";

import { useState } from "react";
import { motion } from "motion/react";
import type { GameMode, GuessResult, RevealedAnswer } from "@/types/film";
import {
  type RoundStatus,
  type StoredStats,
  buildEmojiRows,
  buildShareText,
} from "@/lib/storage";

interface ShareResultCardProps {
  mode: GameMode;
  edition: number;
  freeToken?: string;
  guesses: GuessResult[];
  status: RoundStatus;
  maxGuesses: number;
  answer: RevealedAnswer;
  stats: StoredStats;
  onPlayFreeRound: () => void;
}

export function ShareResultCard({
  mode,
  edition,
  freeToken,
  guesses,
  status,
  maxGuesses,
  answer,
  stats,
  onPlayFreeRound,
}: ShareResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const won = status === "won";
  const scoreLabel = won
    ? `${guesses.length}/${maxGuesses}`
    : `X/${maxGuesses}`;

  const totalPlayed = stats.gamesPlayed + stats.freeGamesPlayed;
  const totalWon = stats.gamesWon + stats.freeGamesWon;
  const winRate =
    totalPlayed > 0 ? Math.round((totalWon / totalPlayed) * 100) : 0;

  const emojiRows = buildEmojiRows(guesses);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const challengeUrl =
    mode === "free" && freeToken && origin
      ? `${origin}/?seed=${encodeURIComponent(freeToken)}`
      : undefined;

  const shareText = buildShareText({
    mode,
    edition,
    guesses,
    status,
    maxGuesses,
    challengeUrl,
  });

  const encodedText = encodeURIComponent(shareText);
  const shareUrl = challengeUrl ?? origin;
  const encodedUrl = encodeURIComponent(shareUrl);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  async function handleCopyChallengeLink() {
    if (!challengeUrl) return;
    try {
      await navigator.clipboard.writeText(challengeUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: "Sineas Harian",
        text: shareText,
      });
    } catch {
      // User cancelled share sheet.
    }
  }

  return (
    <motion.section
      aria-label="Kartu ringkasan dan bagikan hasil"
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 24, delay: 0.1 }}
      className="rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D8C1AA] pb-3">
        <div>
          <span
            className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold ${
              won
                ? "bg-[#0F3D3A] text-[#F5DABF]"
                : "bg-[#6C151E] text-[#F5DABF]"
            }`}
          >
            {won ? "BERHASIL" : "KESEMPATAN HABIS"}
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#6C151E]">
            {mode === "daily" ? `Sineas Harian #${edition}` : "Mode Bebas"} ({scoreLabel})
          </h2>
          <p className="text-sm font-medium text-[#5C4941]">
            {answer.title} ({answer.year})
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayFreeRound}
          className="min-h-[44px] rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-4 py-2 text-sm font-bold text-[#F5DABF] hover:bg-[#521017] active:bg-[#3D0B10]"
        >
          Main Tebakan Baru
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5 rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/45 p-3.5 flex flex-col justify-center items-center">
          <p className="text-xs font-bold uppercase tracking-wide text-[#6C151E] mb-2">
            Pola Tebakan
          </p>
          <div
            aria-label={`Pola emoji ${guesses.length} baris`}
            className="space-y-1 text-base leading-none tracking-wider select-all"
          >
            {emojiRows.map((row, idx) => (
              <div key={`${idx}-${row}`}>{row}</div>
            ))}
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/60 p-3">
            <span className="block text-xs font-semibold text-[#5C4941]">
              Skor Ronde
            </span>
            <span className="mt-0.5 block font-[family-name:var(--font-display)] text-2xl font-bold text-[#6C151E] tabular-nums">
              {scoreLabel}
            </span>
          </div>
          <div className="rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/60 p-3">
            <span className="block text-xs font-semibold text-[#5C4941]">
              Total Main
            </span>
            <span className="mt-0.5 block font-[family-name:var(--font-display)] text-2xl font-bold text-[#0F3D3A] tabular-nums">
              {totalPlayed}
            </span>
          </div>
          <div className="rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/60 p-3">
            <span className="block text-xs font-semibold text-[#5C4941]">
              Rasio Menang
            </span>
            <span className="mt-0.5 block font-[family-name:var(--font-display)] text-2xl font-bold text-[#0F3D3A] tabular-nums">
              {winRate}%
            </span>
          </div>
          <div className="rounded-lg border border-[#D8C1AA] bg-[#F5DABF]/60 p-3">
            <span className="block text-xs font-semibold text-[#5C4941]">
              Streak Harian
            </span>
            <span className="mt-0.5 block font-[family-name:var(--font-display)] text-2xl font-bold text-[#6C151E] tabular-nums">
              {stats.currentStreak}
              <span className="ml-1 font-sans text-xs font-semibold text-[#5C4941]">
                (maks {stats.maxStreak})
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-[#D8C1AA] pt-3">
        <p className="text-xs font-bold uppercase tracking-wide text-[#6C151E] mb-2">
          Bagikan Hasil
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[44px] rounded-lg border-2 border-[#0F3D3A] bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-[#F5DABF] hover:bg-[#0A2C2A] active:bg-[#071F1D]"
          >
            {copied ? "Tersalin!" : "Salin Teks"}
          </button>

          {challengeUrl && (
            <button
              type="button"
              onClick={() => void handleCopyChallengeLink()}
              className="min-h-[44px] rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-4 py-2 text-sm font-bold text-[#F5DABF] hover:bg-[#521017]"
            >
              {copiedLink ? "Link Tantangan Disalin!" : "Salin Link Tantangan"}
            </button>
          )}

          <a
            href={`https://wa.me/?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#6C151E] bg-[#F5DABF] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
          >
            WhatsApp
          </a>

          <a
            href={`https://twitter.com/intent/tweet?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#6C151E] bg-[#F5DABF] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
          >
            X / Twitter
          </a>

          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#6C151E] bg-[#F5DABF] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
          >
            Telegram
          </a>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="min-h-[44px] rounded-lg border border-[#0F3D3A] bg-[#FFF9F2] px-4 py-2 text-sm font-bold text-[#0F3D3A] hover:bg-[#F5DABF]/50 active:scale-[0.97] transition-transform"
          >
            Bagikan Lainnya
          </button>
        </div>
      </div>
    </motion.section>
  );
}
