"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  DailyMeta,
  FilmOption,
  GameMode,
  GuessApiResponse,
  GuessResult,
  RevealedAnswer,
} from "@/types/film";
import {
  type RoundStatus,
  type StoredStats,
  createEmptyStats,
  loadStoredFreeRound,
  loadStoredRound,
  loadStoredStats,
  recordFreeRoundCompletion,
  recordRoundCompletion,
  saveStoredFreeRound,
  saveStoredRound,
} from "@/lib/storage";
import { AnswerReveal } from "@/components/AnswerReveal";
import { CountdownTimer } from "@/components/CountdownTimer";
import { FilmSearchCombobox } from "@/components/FilmSearchCombobox";
import { GuessBoard } from "@/components/GuessBoard";
import { HowToPlayModal } from "@/components/HowToPlayModal";
import { ShareResultCard } from "@/components/ShareResultCard";
import { StatsModal } from "@/components/StatsModal";
import {
  ToastNotification,
  type ToastItem,
  type ToastVariant,
} from "@/components/ToastNotification";

type LoadState = "loading" | "ready" | "error";

interface RoundState {
  guesses: GuessResult[];
  status: RoundStatus;
  answer: RevealedAnswer | null;
}

const EMPTY_ROUND: RoundState = {
  guesses: [],
  status: "playing",
  answer: null,
};

function createFreeToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function readUrlSeed(): string | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("seed");
  if (!raw) return null;
  const cleaned = raw.trim().slice(0, 64);
  return /^[a-zA-Z0-9_-]+$/.test(cleaned) ? cleaned : null;
}

function syncUrlSeed(seed: string | null): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (seed) {
    url.searchParams.set("seed", seed);
  } else {
    url.searchParams.delete("seed");
  }
  window.history.replaceState(null, "", url.pathname + url.search);
}

export default function HomePage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [films, setFilms] = useState<FilmOption[]>([]);
  const [meta, setMeta] = useState<DailyMeta | null>(null);

  const [mode, setMode] = useState<GameMode>("daily");
  const [dailyRound, setDailyRound] = useState<RoundState>(EMPTY_ROUND);
  const [freeRound, setFreeRound] = useState<RoundState>(EMPTY_ROUND);
  const [freeToken, setFreeToken] = useState<string>("");
  const [latestGuessId, setLatestGuessId] = useState<string | null>(null);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [stats, setStats] = useState<StoredStats>(createEmptyStats);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const boardBottomRef = useRef<HTMLDivElement>(null);
  const toastIdRef = useRef(0);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "error") => {
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message, variant });
    },
    [],
  );

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const applyLoadedPayload = useCallback(
    (data: { films: FilmOption[]; meta: DailyMeta }) => {
      setFilms(data.films);
      setMeta(data.meta);

      const storedDaily = loadStoredRound(data.meta.dateKey);
      if (storedDaily) {
        setDailyRound({
          guesses: storedDaily.guesses,
          status: storedDaily.status,
          answer: storedDaily.answer ?? null,
        });
      } else {
        setDailyRound(EMPTY_ROUND);
      }

      const urlSeed = readUrlSeed();
      const storedFree = loadStoredFreeRound();

      if (urlSeed) {
        setMode("free");
        setFreeToken(urlSeed);
        if (storedFree && storedFree.roundToken === urlSeed) {
          setFreeRound({
            guesses: storedFree.guesses,
            status: storedFree.status,
            answer: storedFree.answer ?? null,
          });
        } else {
          setFreeRound(EMPTY_ROUND);
          saveStoredFreeRound({
            roundToken: urlSeed,
            guesses: [],
            status: "playing",
          });
        }
      } else if (storedFree) {
        setFreeToken(storedFree.roundToken);
        setFreeRound({
          guesses: storedFree.guesses,
          status: storedFree.status,
          answer: storedFree.answer ?? null,
        });
      } else {
        const freshToken = createFreeToken();
        setFreeToken(freshToken);
        setFreeRound(EMPTY_ROUND);
      }

      setStats(loadStoredStats());
      setLoadState("ready");
    },
    [],
  );

  const fetchFilms = useCallback(async () => {
    setLoadState("loading");
    setErrorMessage("");
    try {
      const response = await fetch("/api/films");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      applyLoadedPayload(data);
    } catch {
      setErrorMessage("Gagal memuat data film. Periksa koneksi dan coba lagi.");
      setLoadState("error");
    }
  }, [applyLoadedPayload]);

  useEffect(() => {
    let active = true;
    fetch("/api/films")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        applyLoadedPayload(data);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage("Gagal memuat data film. Periksa koneksi dan coba lagi.");
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [applyLoadedPayload]);

  const activeRound = mode === "daily" ? dailyRound : freeRound;
  const guessedIds = new Set(activeRound.guesses.map((g) => g.filmId));

  function switchMode(nextMode: GameMode) {
    setMode(nextMode);
    setErrorMessage("");
    setToast(null);
    setLatestGuessId(null);
    setChallengeCopied(false);
    if (nextMode === "daily") {
      syncUrlSeed(null);
    } else {
      const token = freeToken || createFreeToken();
      if (!freeToken) setFreeToken(token);
      syncUrlSeed(token);
    }
  }

  function startNewFreeRound() {
    const nextToken = createFreeToken();
    setFreeToken(nextToken);
    setFreeRound(EMPTY_ROUND);
    setMode("free");
    setErrorMessage("");
    setToast(null);
    setLatestGuessId(null);
    setChallengeCopied(false);
    syncUrlSeed(nextToken);
    saveStoredFreeRound({
      roundToken: nextToken,
      guesses: [],
      status: "playing",
    });
  }

  async function handleCopyChallenge() {
    if (typeof window === "undefined") return;
    const token = freeToken || createFreeToken();
    if (!freeToken) setFreeToken(token);
    syncUrlSeed(token);
    const challengeUrl = `${window.location.origin}/?seed=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(challengeUrl);
      setChallengeCopied(true);
      setTimeout(() => setChallengeCopied(false), 3000);
    } catch {
      setChallengeCopied(false);
    }
  }

  function resetFreeRound() {
    const currentToken = freeToken || createFreeToken();
    if (!freeToken) {
      setFreeToken(currentToken);
    }
    setFreeRound(EMPTY_ROUND);
    setErrorMessage("");
    setToast(null);
    setLatestGuessId(null);
    saveStoredFreeRound({
      roundToken: currentToken,
      guesses: [],
      status: "playing",
    });
  }

  async function handleSubmitFilm(filmId: string) {
    if (!meta || activeRound.status !== "playing" || submitting) return;

    const currentToken = mode === "free" ? freeToken || createFreeToken() : "";
    if (mode === "free" && !freeToken) {
      setFreeToken(currentToken);
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filmId,
          mode,
          dateKey: meta.dateKey,
          roundToken: mode === "free" ? currentToken : undefined,
          previousGuessIds: activeRound.guesses.map((g) => g.filmId),
        }),
      });

      if (response.status === 409) {
        await fetchFilms();
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const msg =
          errorData && typeof errorData.error === "string"
            ? errorData.error
            : "Terjadi kesalahan saat mengirim tebakan.";
        showToast(msg, "error");
        return;
      }

      const data: GuessApiResponse = await response.json();
      setLatestGuessId(data.result.filmId);
      const updatedGuesses = [...activeRound.guesses, data.result];

      let newStatus: RoundStatus = "playing";
      if (data.result.isCorrect) {
        newStatus = "won";
      } else if (updatedGuesses.length >= meta.maxGuesses) {
        newStatus = "lost";
      }

      const nextRoundState: RoundState = {
        guesses: updatedGuesses,
        status: newStatus,
        answer: data.answer ?? activeRound.answer,
      };

      if (mode === "daily") {
        setDailyRound(nextRoundState);
        saveStoredRound({
          dateKey: meta.dateKey,
          edition: meta.edition,
          guesses: updatedGuesses,
          status: newStatus,
          answer: data.answer,
        });

        if (newStatus !== "playing") {
          const updatedStats = recordRoundCompletion(
            loadStoredStats(),
            meta.dateKey,
            newStatus === "won",
            updatedGuesses.length,
          );
          setStats(updatedStats);
        }
      } else {
        setFreeRound(nextRoundState);
        saveStoredFreeRound({
          roundToken: currentToken,
          guesses: updatedGuesses,
          status: newStatus,
          answer: data.answer,
        });

        if (newStatus !== "playing") {
          const updatedStats = recordFreeRoundCompletion(
            loadStoredStats(),
            newStatus === "won",
          );
          setStats(updatedStats);
        }
      }

      setErrorMessage("");
      if (newStatus === "lost") {
        showToast("Kesempatan habis! Jawaban ronde ini telah dibuka.", "error");
      } else if (!data.result.isCorrect) {
        showToast(
          `"${data.result.title}" belum tepat. Cek petunjuk atribut!`,
          "error",
        );
      }

      requestAnimationFrame(() => {
        boardBottomRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      });
    } catch {
      showToast("Koneksi terputus. Coba lagi.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <output className="block text-base font-semibold text-[#6C151E]">
          Memuat data film...
        </output>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-base font-semibold text-[#6C151E]" role="alert">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={() => void fetchFilms()}
          className="min-h-[48px] rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-6 py-2.5 text-sm font-bold text-[#F5DABF] hover:bg-[#521017] active:bg-[#3D0B10]"
        >
          Coba Lagi
        </button>
      </main>
    );
  }

  const maxGuesses = meta?.maxGuesses ?? 8;
  const isFinished = activeRound.status !== "playing";

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6 space-y-4">
        {/* Top Hub Navigation */}
        <nav
          aria-label="Pilih permainan"
          className="flex flex-wrap items-center gap-2"
        >
          <span
            aria-current="page"
            className="inline-flex min-h-[44px] items-center rounded-lg border-2 border-[#0F3D3A] bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-[#F5DABF]"
          >
            Tebak Film
          </span>
          <Link
            href="/koneksi"
            className="inline-flex min-h-[44px] items-center rounded-lg border-2 border-[#6C151E] bg-[#FFF9F2] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#6C151E] hover:text-[#F5DABF]"
          >
            Koneksi Sinema
          </Link>
        </nav>

        {/* Top Bento Grid */}
        <header className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-7 rounded-xl border-2 border-[#6C151E] bg-[#6C151E] text-[#F5DABF] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#F5DABF] leading-none">
                  Sineas Harian
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-[#F5DABF]/90">
                  Tebak film Indonesia dari petunjuk tahun, durasi, genre, pemeran, sutradara, studio, dan rating.
                </p>
              </div>
              {meta && (
                <span className="shrink-0 rounded-lg border border-[#F5DABF]/40 bg-[#F5DABF] px-3 py-1.5 text-xs font-bold text-[#6C151E] tabular-nums">
                  {mode === "daily" ? `Edisi #${meta.edition}` : "Mode Bebas"}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Pilih mode permainan"
                className="inline-flex rounded-lg border-2 border-[#F5DABF]/40 bg-[#521017] p-1 gap-1"
              >
                <button
                  type="button"
                  aria-pressed={mode === "daily"}
                  onClick={() => switchMode("daily")}
                  className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors ${
                    mode === "daily"
                      ? "bg-[#F5DABF] text-[#6C151E]"
                      : "text-[#F5DABF] hover:bg-[#F5DABF]/15"
                  }`}
                >
                  Harian
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "free"}
                  onClick={() => switchMode("free")}
                  className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors ${
                    mode === "free"
                      ? "bg-[#F5DABF] text-[#6C151E]"
                      : "text-[#F5DABF] hover:bg-[#F5DABF]/15"
                  }`}
                >
                  Bebas (Tanpa Batas)
                </button>
              </div>

              {mode === "free" && (
                <>
                  <button
                    type="button"
                    onClick={startNewFreeRound}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF] bg-[#0F3D3A] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#F5DABF] hover:bg-[#0A2C2A]"
                  >
                    Acak Film Baru
                  </button>
                  <button
                    type="button"
                    disabled={freeRound.guesses.length === 0}
                    onClick={resetFreeRound}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF]/70 bg-transparent px-3.5 py-2 text-xs sm:text-sm font-bold text-[#F5DABF] hover:bg-[#F5DABF]/15 disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyChallenge()}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF] bg-[#F5DABF] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
                  >
                    {challengeCopied ? "Link Disalin!" : "Tantang Teman"}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-3 rounded-xl border-2 border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF] p-4 sm:p-5">
            <div className="rounded-lg border border-[#F5DABF]/25 bg-[#0A2C2A] p-3 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#F5DABF]/85">
                Tebakan Ronde
              </span>
              <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F5DABF] tabular-nums">
                {activeRound.guesses.length} / {maxGuesses}
              </span>
            </div>

            <div className="rounded-lg border border-[#F5DABF]/25 bg-[#0A2C2A] p-3 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#F5DABF]/85">
                {mode === "daily" ? "Reset Harian" : "Streak Harian"}
              </span>
              {mode === "daily" && meta ? (
                <CountdownTimer nextResetIso={meta.nextResetIso} />
              ) : (
                <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F5DABF] tabular-nums">
                  {stats.currentStreak}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              className="min-h-[44px] rounded-lg border border-[#F5DABF]/40 bg-[#F5DABF] px-3 py-2 text-sm font-bold text-[#0F3D3A] hover:bg-[#EBC8A6]"
            >
              Cara Bermain
            </button>

            <button
              type="button"
              onClick={() => setShowStats(true)}
              className="min-h-[44px] rounded-lg border border-[#F5DABF]/40 bg-[#F5DABF] px-3 py-2 text-sm font-bold text-[#0F3D3A] hover:bg-[#EBC8A6]"
            >
              Statistik
            </button>
          </div>
        </header>

        {/* Search Bento Tile */}
        <section
          aria-label="Kolom pencarian tebakan"
          className="rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] p-4 sm:p-5"
        >
          <FilmSearchCombobox
            films={films}
            guessedIds={guessedIds}
            disabled={isFinished}
            submitting={submitting}
            remainingGuesses={maxGuesses - activeRound.guesses.length}
            onSubmitFilm={handleSubmitFilm}
            onValidationError={(msg) => showToast(msg, "error")}
          />
        </section>

        {/* End-of-Round Bento Grid (Answer + Share Result Card) */}
        {isFinished && activeRound.answer && meta && (
          <div className="space-y-4">
            <AnswerReveal
              answer={activeRound.answer}
              won={activeRound.status === "won"}
              guessCount={activeRound.guesses.length}
            />
            <ShareResultCard
              mode={mode}
              edition={meta.edition}
              freeToken={freeToken}
              guesses={activeRound.guesses}
              status={activeRound.status}
              maxGuesses={maxGuesses}
              answer={activeRound.answer}
              stats={stats}
              onPlayFreeRound={startNewFreeRound}
            />
          </div>
        )}

        <GuessBoard
          guesses={activeRound.guesses}
          maxGuesses={maxGuesses}
          latestGuessId={latestGuessId}
        />

        <div ref={boardBottomRef} />
      </main>

      <footer className="border-t-2 border-[#6C151E] bg-[#FFF9F2] py-3 text-center text-xs font-medium text-[#5C4941]">
        Sineas Harian &middot; Tebak film Indonesia &middot; Mode Harian (00:00 WIB) &amp; Mode Bebas
      </footer>

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />
      <StatsModal
        open={showStats}
        onClose={() => setShowStats(false)}
        stats={stats}
      />

      <ToastNotification toast={toast} onDismiss={dismissToast} />
    </>
  );
}
