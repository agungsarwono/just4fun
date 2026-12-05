"use client";

import { motion } from "motion/react";
import type {
  GuessResult,
  NumberAttributeFeedback,
  SetAttributeFeedback,
  SingleAttributeFeedback,
} from "@/types/film";

interface GuessBoardProps {
  guesses: GuessResult[];
  maxGuesses: number;
  latestGuessId?: string | null;
}

function isCompletelyColdGuess(guess: GuessResult): boolean {
  const { attributes } = guess;
  return (
    attributes.year.status !== "exact" &&
    attributes.runtime.status !== "exact" &&
    attributes.genres.status === "none" &&
    attributes.cast.status === "none" &&
    attributes.director.status === "none" &&
    attributes.studio.status === "none" &&
    attributes.ageRating.status === "none"
  );
}

const TILE_INITIAL = { opacity: 0, rotateX: -75, y: 14, scale: 0.92 };
const TILE_ANIMATE = { opacity: 1, rotateX: 0, y: 0, scale: 1 };

function tileTransition(delaySec: number) {
  return {
    type: "spring" as const,
    stiffness: 260,
    damping: 20,
    delay: delaySec,
  };
}

function NumberArrowIcon({
  direction,
  animate,
}: {
  direction: "up" | "down";
  animate?: boolean;
}) {
  return (
    <motion.svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      animate={
        animate
          ? { y: direction === "up" ? [0, -6, 0] : [0, 6, 0] }
          : undefined
      }
      transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
    >
      {direction === "up" ? (
        <path
          d="M7 11V3M7 3L3.5 6.5M7 3L10.5 6.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M7 3V11M7 11L3.5 7.5M7 11L10.5 7.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      )}
    </motion.svg>
  );
}

function ExactCheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M2.5 7.2L5.5 10.2L11.5 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
  );
}

function NumberCell({
  label,
  feedback,
  unit,
  higherHint,
  lowerHint,
  animate,
  delaySec = 0,
}: {
  label: string;
  feedback: NumberAttributeFeedback;
  unit?: string;
  higherHint: string;
  lowerHint: string;
  animate?: boolean;
  delaySec?: number;
}) {
  const isExact = feedback.status === "exact";
  const boxClass = isExact
    ? "border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF]"
    : "border-[#C5B29E] bg-[#EFE3D3] text-[#3B2F2A]";

  const statusText = isExact
    ? "Cocok"
    : feedback.status === "higher"
      ? higherHint
      : lowerHint;

  return (
    <motion.div
      initial={animate ? TILE_INITIAL : false}
      animate={TILE_ANIMATE}
      transition={tileTransition(delaySec)}
      style={{ transformPerspective: 700 }}
      className={`min-w-0 flex flex-col justify-between rounded-lg border px-2.5 py-2 ${boxClass}`}
      aria-label={`${label}: ${feedback.value}${unit ? ` ${unit}` : ""}, ${statusText}`}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wide opacity-90 lg:hidden">
        {label}
      </span>
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-sm font-bold tabular-nums">
          {feedback.value}
          {unit ? ` ${unit}` : ""}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold">
          {isExact ? (
            <ExactCheckIcon />
          ) : (
            <NumberArrowIcon
              direction={feedback.status === "higher" ? "up" : "down"}
              animate={animate}
            />
          )}
        </span>
      </div>
      <span className="mt-0.5 text-[11px] font-medium leading-tight">
        {statusText}
      </span>
    </motion.div>
  );
}

function SetCell({
  label,
  feedback,
  animate,
  delaySec = 0,
}: {
  label: string;
  feedback: SetAttributeFeedback;
  animate?: boolean;
  delaySec?: number;
}) {
  const matchedSet = new Set(
    feedback.matchedValues.map((item) => item.trim().toLowerCase()),
  );

  const containerClass =
    feedback.status === "exact"
      ? "border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF]"
      : feedback.status === "partial"
        ? "border-[#B45309] bg-[#FEF3C7] text-[#78350F]"
        : "border-[#C5B29E] bg-[#EFE3D3] text-[#3B2F2A]";

  const statusLabel =
    feedback.status === "exact"
      ? "Cocok semua"
      : feedback.status === "partial"
        ? `Cocok ${feedback.matchedValues.length}`
        : "Tidak cocok";

  return (
    <motion.div
      initial={animate ? TILE_INITIAL : false}
      animate={TILE_ANIMATE}
      transition={tileTransition(delaySec)}
      style={{ transformPerspective: 700 }}
      className={`min-w-0 flex flex-col justify-between rounded-lg border px-2.5 py-2 ${containerClass}`}
      aria-label={`${label}: ${feedback.value.join(", ")}. Status: ${statusLabel}`}
    >
      <div className="flex items-center justify-between gap-2 lg:hidden mb-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide opacity-90">
          {label}
        </span>
        <span className="text-[11px] font-bold">{statusLabel}</span>
      </div>

      <div className="flex flex-wrap gap-1">
        {feedback.value.map((item) => {
          const isMatchedItem = matchedSet.has(item.trim().toLowerCase());
          return (
            <span
              key={item}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs leading-snug ${
                feedback.status === "exact"
                  ? "bg-[#F5DABF]/20 font-semibold text-[#F5DABF]"
                  : feedback.status === "partial" && isMatchedItem
                    ? "border border-[#78350F] bg-[#FFFFFF]/80 font-bold text-[#78350F]"
                    : "bg-[#241917]/5 font-medium"
              }`}
            >
              {feedback.status === "partial" && isMatchedItem && (
                <span aria-hidden="true">✓</span>
              )}
              <span>{item}</span>
            </span>
          );
        })}
      </div>

      <span className="hidden lg:block mt-1 text-[11px] font-semibold">
        {statusLabel}
      </span>
    </motion.div>
  );
}

function SingleCell({
  label,
  feedback,
  animate,
  delaySec = 0,
}: {
  label: string;
  feedback: SingleAttributeFeedback;
  animate?: boolean;
  delaySec?: number;
}) {
  const isExact = feedback.status === "exact";
  const boxClass = isExact
    ? "border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF]"
    : "border-[#C5B29E] bg-[#EFE3D3] text-[#3B2F2A]";

  return (
    <motion.div
      initial={animate ? TILE_INITIAL : false}
      animate={TILE_ANIMATE}
      transition={tileTransition(delaySec)}
      style={{ transformPerspective: 700 }}
      className={`min-w-0 flex flex-col justify-between rounded-lg border px-2.5 py-2 ${boxClass}`}
      aria-label={`${label}: ${feedback.value}, ${isExact ? "Cocok" : "Beda"}`}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wide opacity-90 lg:hidden">
        {label}
      </span>
      <div className="flex items-start justify-between gap-1.5 min-w-0">
        <span className="text-xs sm:text-sm font-semibold leading-snug break-words min-w-0">
          {feedback.value}
        </span>
        {isExact && <ExactCheckIcon />}
      </div>
      <span className="mt-0.5 text-[11px] font-medium">
        {isExact ? "Cocok" : "Beda"}
      </span>
    </motion.div>
  );
}

export function GuessBoard({
  guesses,
  maxGuesses,
  latestGuessId,
}: GuessBoardProps) {
  if (guesses.length === 0) {
    return (
      <section
        aria-label="Papan tebakan"
        className="rounded-xl border-2 border-dashed border-[#6C151E]/40 bg-[#FFF9F2] px-4 py-8 text-center"
      >
        <p className="font-[family-name:var(--font-display)] text-lg font-bold uppercase tracking-wide text-[#6C151E]">
          Belum ada tebakan hari ini
        </p>
        <p className="mt-1 text-sm text-[#5C4941]">
          Ketik judul film Indonesia pada kolom pencarian di atas untuk memulai ronde. Anda memiliki {maxGuesses} kesempatan.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Riwayat tebakan" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold uppercase tracking-wide text-[#6C151E]">
          Riwayat Tebakan ({guesses.length} / {maxGuesses})
        </h2>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#3B2F2A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm bg-[#0F3D3A]" aria-hidden="true" />
            Cocok
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm border border-[#B45309] bg-[#FEF3C7]" aria-hidden="true" />
            Cocok sebagian
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm border border-[#C5B29E] bg-[#EFE3D3]" aria-hidden="true" />
            Tidak cocok
          </span>
        </div>
      </div>

      {/* Desktop column headers */}
      <div
        aria-hidden="true"
        className="hidden lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.75fr)_minmax(0,0.8fr)_minmax(0,1.25fr)_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.65fr)] gap-2 px-3 py-2 text-xs font-bold uppercase tracking-wide text-[#6C151E] border-b-2 border-[#6C151E]"
      >
        <span>Film</span>
        <span>Tahun</span>
        <span>Durasi</span>
        <span>Genre</span>
        <span>Pemeran</span>
        <span>Sutradara</span>
        <span>Studio</span>
        <span>Rating</span>
      </div>

      <ol className="space-y-3">
        {guesses.map((guess, index) => {
          const isLatest = latestGuessId === guess.filmId;
          const isCold = isLatest && isCompletelyColdGuess(guess);
          return (
            <motion.li
              key={guess.filmId}
              initial={isLatest ? { opacity: 0, y: 12 } : false}
              animate={
                isCold
                  ? { opacity: 1, y: 0, x: [0, -10, 10, -8, 8, -4, 0] }
                  : guess.isCorrect && isLatest
                    ? { opacity: 1, y: 0, scale: [0.97, 1.02, 1] }
                    : { opacity: 1, y: 0 }
              }
              transition={{ duration: 0.42, ease: "easeOut" }}
              className={`overflow-hidden rounded-xl border-2 p-3 ${
                guess.isCorrect
                  ? "border-[#0F3D3A] bg-[#FFF9F2]"
                  : "border-[#D8C1AA] bg-[#FFF9F2]"
              }`}
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.75fr)_minmax(0,0.8fr)_minmax(0,1.25fr)_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.65fr)] lg:items-stretch">
                <motion.div
                  initial={isLatest ? TILE_INITIAL : false}
                  animate={TILE_ANIMATE}
                  transition={tileTransition(0)}
                  style={{ transformPerspective: 700 }}
                  className="col-span-2 sm:col-span-3 lg:col-span-1 min-w-0 flex flex-col justify-center rounded-lg bg-[#F5DABF]/65 px-3 py-2"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#6C151E] tabular-nums">
                    Tebakan #{index + 1}
                  </span>
                  <span className="text-sm font-bold text-[#241917] leading-snug break-words">
                    {guess.title}
                  </span>
                </motion.div>

                <NumberCell
                  label="Tahun"
                  feedback={guess.attributes.year}
                  higherHint="Lebih baru"
                  lowerHint="Lebih lama"
                  animate={isLatest}
                  delaySec={0.07}
                />

                <NumberCell
                  label="Durasi"
                  feedback={guess.attributes.runtime}
                  unit="mnt"
                  higherHint="Lebih panjang"
                  lowerHint="Lebih singkat"
                  animate={isLatest}
                  delaySec={0.14}
                />

                <div className="col-span-2 sm:col-span-3 lg:col-span-1 min-w-0 flex">
                  <div className="w-full min-w-0 flex [&>*]:w-full">
                    <SetCell
                      label="Genre"
                      feedback={guess.attributes.genres}
                      animate={isLatest}
                      delaySec={0.21}
                    />
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-3 lg:col-span-1 min-w-0 flex">
                  <div className="w-full min-w-0 flex [&>*]:w-full">
                    <SetCell
                      label="Pemeran"
                      feedback={guess.attributes.cast}
                      animate={isLatest}
                      delaySec={0.28}
                    />
                  </div>
                </div>

                <SingleCell
                  label="Sutradara"
                  feedback={guess.attributes.director}
                  animate={isLatest}
                  delaySec={0.35}
                />
                <SingleCell
                  label="Studio"
                  feedback={guess.attributes.studio}
                  animate={isLatest}
                  delaySec={0.42}
                />
                <SingleCell
                  label="Rating"
                  feedback={guess.attributes.ageRating}
                  animate={isLatest}
                  delaySec={0.49}
                />
              </div>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
