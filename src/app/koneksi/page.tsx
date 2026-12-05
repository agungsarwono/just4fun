"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ConnectionCard, ConnectionGroup } from "@/lib/connections";
import type { GameMode } from "@/types/film";
import { CountdownTimer } from "@/components/CountdownTimer";
import { ModalDialog } from "@/components/ModalDialog";

interface ConnectionsRoundResponse {
  mode: GameMode;
  dateKey: string;
  edition: number;
  seed: string;
  nextResetIso: string;
  maxMistakes: number;
  cards: ConnectionCard[];
}

interface ConnectionsGuessResponse {
  status: "correct" | "one_away" | "wrong";
  group?: ConnectionGroup;
  isComplete?: boolean;
  mistakesRemaining: number;
  isGameOver?: boolean;
  revealedGroups?: ConnectionGroup[];
}

interface StoredConnectionsState {
  key: string;
  cards: ConnectionCard[];
  solvedGroups: ConnectionGroup[];
  mistakesUsed: number;
  status: "playing" | "won" | "lost";
  attemptHistory: Array<"correct" | "one_away" | "wrong">;
}

const DAILY_STORAGE_KEY = "koneksi_sinema_daily_v1";
const FREE_STORAGE_KEY = "koneksi_sinema_free_v1";

function createSeed(): string {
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

function loadSavedState(
  storageKey: string,
  expectedKey: string,
): StoredConnectionsState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredConnectionsState;
    if (!parsed || parsed.key !== expectedKey || !Array.isArray(parsed.cards)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveState(storageKey: string, state: StoredConnectionsState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage errors.
  }
}

function tierCardStyle(difficulty: 1 | 2 | 3 | 4): string {
  switch (difficulty) {
    case 1:
      return "border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF]";
    case 2:
      return "border-[#B45309] bg-[#FEF3C7] text-[#78350F]";
    case 3:
      return "border-[#6C151E] bg-[#6C151E] text-[#F5DABF]";
    case 4:
      return "border-[#241917] bg-[#241917] text-[#F5DABF]";
  }
}

function tierLabel(difficulty: 1 | 2 | 3 | 4): string {
  switch (difficulty) {
    case 1:
      return "Mudah";
    case 2:
      return "Sedang";
    case 3:
      return "Menantang";
    case 4:
      return "Sulit";
  }
}

export default function KoneksiPage() {
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [mode, setMode] = useState<GameMode>("daily");
  const [meta, setMeta] = useState<Omit<ConnectionsRoundResponse, "cards"> | null>(
    null,
  );
  const [cards, setCards] = useState<ConnectionCard[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [solvedGroups, setSolvedGroups] = useState<ConnectionGroup[]>([]);
  const [mistakesUsed, setMistakesUsed] = useState(0);
  const [roundStatus, setRoundStatus] = useState<"playing" | "won" | "lost">(
    "playing",
  );
  const [attemptHistory, setAttemptHistory] = useState<
    Array<"correct" | "one_away" | "wrong">
  >([]);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [boardShaking, setBoardShaking] = useState(false);
  const [latestGroupId, setLatestGroupId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function triggerBoardShake() {
    setBoardShaking(false);
    requestAnimationFrame(() => {
      setBoardShaking(true);
    });
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setBoardShaking(false), 380);
  }

  const applyPuzzlePayload = useCallback(
    (targetMode: GameMode, data: ConnectionsRoundResponse) => {
      const storageKey =
        targetMode === "daily" ? DAILY_STORAGE_KEY : FREE_STORAGE_KEY;
      const roundKey = targetMode === "daily" ? data.dateKey : data.seed;
      const saved = loadSavedState(storageKey, roundKey);

      setMode(targetMode);
      setMeta({
        mode: data.mode,
        dateKey: data.dateKey,
        edition: data.edition,
        seed: data.seed,
        nextResetIso: data.nextResetIso,
        maxMistakes: data.maxMistakes,
      });

      if (saved) {
        setCards(saved.cards);
        setSolvedGroups(saved.solvedGroups);
        setMistakesUsed(saved.mistakesUsed);
        setRoundStatus(saved.status);
        setAttemptHistory(saved.attemptHistory);
      } else {
        setCards(data.cards);
        setSolvedGroups([]);
        setMistakesUsed(0);
        setRoundStatus("playing");
        setAttemptHistory([]);
        saveState(storageKey, {
          key: roundKey,
          cards: data.cards,
          solvedGroups: [],
          mistakesUsed: 0,
          status: "playing",
          attemptHistory: [],
        });
      }
      setLoading(false);
    },
    [],
  );

  const loadPuzzle = useCallback(
    async (targetMode: GameMode, targetSeed?: string) => {
      setLoading(true);
      setErrorMessage("");
      setFeedbackBanner(null);
      setSelectedIds([]);

      try {
        const params = new URLSearchParams({ mode: targetMode });
        if (targetMode === "free" && targetSeed) {
          params.set("seed", targetSeed);
        }
        const res = await fetch(`/api/connections?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ConnectionsRoundResponse;
        applyPuzzlePayload(targetMode, data);
      } catch {
        setErrorMessage("Gagal memuat puzzle Koneksi Sinema. Coba lagi.");
        setLoading(false);
      }
    },
    [applyPuzzlePayload],
  );

  useEffect(() => {
    let active = true;
    const urlSeed = readUrlSeed();
    const targetMode: GameMode = urlSeed ? "free" : "daily";
    const params = new URLSearchParams({ mode: targetMode });
    if (urlSeed) {
      params.set("seed", urlSeed);
    }

    fetch(`/api/connections?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ConnectionsRoundResponse>;
      })
      .then((data) => {
        if (!active) return;
        applyPuzzlePayload(targetMode, data);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage("Gagal memuat puzzle Koneksi Sinema. Coba lagi.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyPuzzlePayload]);

  function switchGameMode(nextMode: GameMode) {
    setCopiedChallenge(false);
    setCopiedShare(false);
    if (nextMode === "daily") {
      syncUrlSeed(null);
      void loadPuzzle("daily");
    } else {
      const seed = createSeed();
      syncUrlSeed(seed);
      void loadPuzzle("free", seed);
    }
  }

  function startNewFreePuzzle() {
    const seed = createSeed();
    syncUrlSeed(seed);
    setCopiedChallenge(false);
    setCopiedShare(false);
    void loadPuzzle("free", seed);
  }

  function resetCurrentFreePuzzle() {
    if (!meta || mode !== "free") return;
    const allCards = [
      ...cards,
      ...solvedGroups.flatMap((group) => group.items),
    ];
    const uniqueCards = Array.from(
      new Map(allCards.map((c) => [c.id, c])).values(),
    );
    setCards(uniqueCards);
    setSolvedGroups([]);
    setMistakesUsed(0);
    setRoundStatus("playing");
    setAttemptHistory([]);
    setSelectedIds([]);
    setLatestGroupId(null);
    setFeedbackBanner(null);
    saveState(FREE_STORAGE_KEY, {
      key: meta.seed,
      cards: uniqueCards,
      solvedGroups: [],
      mistakesUsed: 0,
      status: "playing",
      attemptHistory: [],
    });
  }

  function toggleCard(cardId: string) {
    if (roundStatus !== "playing" || submitting) return;
    setFeedbackBanner(null);
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= 4) return prev;
      return [...prev, cardId];
    });
  }

  function shuffleBoardCards() {
    setCards((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  }

  async function handleSubmitSelection() {
    if (!meta || selectedIds.length !== 4 || roundStatus !== "playing" || submitting) {
      return;
    }

    setSubmitting(true);
    setFeedbackBanner(null);

    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          dateKey: meta.dateKey,
          seed: meta.seed,
          selectedIds,
          solvedGroupIds: solvedGroups.map((g) => g.id),
          mistakesUsed,
        }),
      });

      if (res.status === 409) {
        await loadPuzzle("daily");
        return;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setFeedbackBanner(
          err && typeof err.error === "string"
            ? err.error
            : "Gagal memeriksa pilihan.",
        );
        triggerBoardShake();
        return;
      }

      const data = (await res.json()) as ConnectionsGuessResponse;
      const storageKey =
        mode === "daily" ? DAILY_STORAGE_KEY : FREE_STORAGE_KEY;
      const roundKey = mode === "daily" ? meta.dateKey : meta.seed;
      const nextHistory = [...attemptHistory, data.status];

      if (data.status === "correct" && data.group) {
        const solvedIds = new Set(data.group.items.map((item) => item.id));
        const nextCards = cards.filter((c) => !solvedIds.has(c.id));
        const nextGroups = [...solvedGroups, data.group];
        const nextStatus: "playing" | "won" = data.isComplete ? "won" : "playing";

        setCards(nextCards);
        setSolvedGroups(nextGroups);
        setLatestGroupId(data.group.id);
        setSelectedIds([]);
        setRoundStatus(nextStatus);
        setAttemptHistory(nextHistory);
        setFeedbackBanner(
          data.isComplete
            ? "Luar biasa! Keempat grup berhasil ditemukan."
            : `Tepat! Grup "${data.group.title}" terpecahkan.`,
        );

        saveState(storageKey, {
          key: roundKey,
          cards: nextCards,
          solvedGroups: nextGroups,
          mistakesUsed,
          status: nextStatus,
          attemptHistory: nextHistory,
        });
      } else {
        const nextMistakes = mistakesUsed + 1;
        const nextStatus: "playing" | "lost" = data.isGameOver ? "lost" : "playing";
        const nextGroups =
          data.isGameOver && data.revealedGroups
            ? [...solvedGroups, ...data.revealedGroups]
            : solvedGroups;
        const nextCards = data.isGameOver ? [] : cards;

        triggerBoardShake();
        setMistakesUsed(nextMistakes);
        setRoundStatus(nextStatus);
        setSolvedGroups(nextGroups);
        setCards(nextCards);
        setAttemptHistory(nextHistory);
        setFeedbackBanner(
          data.isGameOver
            ? "Kesempatan habis! Berikut kunci keempat grupnya."
            : data.status === "one_away"
              ? "Hampir tepat! 3 dari 4 film sudah satu grup."
              : "Belum cocok. Coba kombinasi 4 film lain.",
        );

        saveState(storageKey, {
          key: roundKey,
          cards: nextCards,
          solvedGroups: nextGroups,
          mistakesUsed: nextMistakes,
          status: nextStatus,
          attemptHistory: nextHistory,
        });
      }
    } catch {
      setFeedbackBanner("Koneksi terputus saat memeriksa jawaban.");
      triggerBoardShake();
    } finally {
      setSubmitting(false);
    }
  }

  const maxMistakes = meta?.maxMistakes ?? 4;
  const mistakesRemaining = Math.max(0, maxMistakes - mistakesUsed);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const challengeUrl =
    mode === "free" && meta?.seed && origin
      ? `${origin}/koneksi?seed=${encodeURIComponent(meta.seed)}`
      : undefined;

  const attemptEmojis = attemptHistory
    .map((item) =>
      item === "correct" ? "🟩" : item === "one_away" ? "🟨" : "⬜",
    )
    .join("");

  const shareText = meta
    ? [
        mode === "daily"
          ? `Koneksi Sinema #${meta.edition} (${roundStatus === "won" ? "Selesai" : "Gagal"})`
          : `Koneksi Sinema (Mode Bebas - ${roundStatus === "won" ? "Selesai" : "Gagal"})`,
        `Kesalahan: ${mistakesUsed}/${maxMistakes}`,
        attemptEmojis,
        ...(challengeUrl ? [`Tantang balik: ${challengeUrl}`] : []),
      ].join("\n")
    : "";

  async function handleCopyShare() {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 3000);
    } catch {
      setCopiedShare(false);
    }
  }

  async function handleCopyChallenge() {
    if (!challengeUrl) return;
    try {
      await navigator.clipboard.writeText(challengeUrl);
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 3000);
    } catch {
      setCopiedChallenge(false);
    }
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <output className="block text-base font-semibold text-[#6C151E]">
          Menyiapkan papan Koneksi Sinema...
        </output>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p role="alert" className="text-base font-semibold text-[#6C151E]">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={() => void loadPuzzle(mode, meta?.seed)}
          className="min-h-[48px] rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-6 py-2.5 text-sm font-bold text-[#F5DABF]"
        >
          Coba Lagi
        </button>
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6 space-y-4">
        {/* Top Hub Navigation */}
        <nav
          aria-label="Pilih permainan"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg border-2 border-[#6C151E] bg-[#FFF9F2] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#6C151E] hover:text-[#F5DABF]"
          >
            Tebak Film
          </Link>
          <span
            aria-current="page"
            className="inline-flex min-h-[44px] items-center rounded-lg border-2 border-[#0F3D3A] bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-[#F5DABF]"
          >
            Koneksi Sinema
          </span>
        </nav>

        {/* Top Bento Header */}
        <header className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-7 rounded-xl border-2 border-[#6C151E] bg-[#6C151E] text-[#F5DABF] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#F5DABF] leading-none">
                  Koneksi Sinema
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-[#F5DABF]/90">
                  Kelompokkan 16 film Indonesia menjadi 4 grup berisi 4 film dengan benang merah yang sama.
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
                aria-label="Mode Koneksi Sinema"
                className="inline-flex rounded-lg border-2 border-[#F5DABF]/40 bg-[#521017] p-1 gap-1"
              >
                <button
                  type="button"
                  aria-pressed={mode === "daily"}
                  onClick={() => switchGameMode("daily")}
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
                  onClick={() => switchGameMode("free")}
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
                    onClick={startNewFreePuzzle}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF] bg-[#0F3D3A] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#F5DABF] hover:bg-[#0A2C2A]"
                  >
                    Acak Puzzle Baru
                  </button>
                  <button
                    type="button"
                    disabled={solvedGroups.length === 0 && mistakesUsed === 0}
                    onClick={resetCurrentFreePuzzle}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF]/70 bg-transparent px-3.5 py-2 text-xs sm:text-sm font-bold text-[#F5DABF] hover:bg-[#F5DABF]/15 disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyChallenge()}
                    className="min-h-[44px] rounded-lg border-2 border-[#F5DABF] bg-[#F5DABF] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
                  >
                    {copiedChallenge ? "Link Disalin!" : "Tantang Teman"}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-3 rounded-xl border-2 border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF] p-4 sm:p-5">
            <div className="rounded-lg border border-[#F5DABF]/25 bg-[#0A2C2A] p-3 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#F5DABF]/85">
                Sisa Kesalahan
              </span>
              <motion.span
                key={mistakesUsed}
                animate={
                  mistakesUsed > 0
                    ? { x: [0, -8, 8, -5, 5, 0], scale: [1, 1.15, 1] }
                    : undefined
                }
                transition={{ duration: 0.38 }}
                className="inline-block font-[family-name:var(--font-display)] text-2xl font-bold text-[#F5DABF] tabular-nums"
              >
                {mistakesRemaining} / {maxMistakes}
              </motion.span>
            </div>

            <div className="rounded-lg border border-[#F5DABF]/25 bg-[#0A2C2A] p-3 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#F5DABF]/85">
                {mode === "daily" ? "Reset Harian" : "Grup Selesai"}
              </span>
              {mode === "daily" && meta ? (
                <CountdownTimer nextResetIso={meta.nextResetIso} />
              ) : (
                <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F5DABF] tabular-nums">
                  {solvedGroups.length} / 4
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="col-span-2 min-h-[44px] rounded-lg border border-[#F5DABF]/40 bg-[#F5DABF] px-3 py-2 text-sm font-bold text-[#0F3D3A] hover:bg-[#EBC8A6]"
            >
              Cara Bermain Koneksi
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {feedbackBanner && (
            <motion.output
              key={`${attemptHistory.length}-${feedbackBanner}`}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={
                boardShaking
                  ? { opacity: 1, y: 0, scale: 1, x: [0, -10, 10, -7, 7, 0] }
                  : { opacity: 1, y: 0, scale: 1, x: 0 }
              }
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.32 }}
              className="block rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] px-4 py-3 text-sm font-bold text-[#6C151E]"
            >
              {feedbackBanner}
            </motion.output>
          )}
        </AnimatePresence>

        {/* Solved Groups */}
        {solvedGroups.length > 0 && (
          <section aria-label="Grup yang sudah terbuka" className="space-y-3">
            {solvedGroups.map((group) => (
              <motion.div
                key={group.id}
                layout
                initial={
                  latestGroupId === group.id
                    ? { opacity: 0, scale: 0.9, y: -12 }
                    : false
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 22 }}
                className={`rounded-xl border-2 p-4 ${tierCardStyle(group.difficulty)}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold uppercase tracking-wide">
                    {group.title}
                  </h2>
                  <span className="rounded border border-current px-2 py-0.5 text-xs font-bold uppercase">
                    {tierLabel(group.difficulty)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold">
                  {group.items.map((item) => item.title).join(" · ")}
                </p>
              </motion.div>
            ))}
          </section>
        )}

        {/* 4x4 Unsolved Cards Grid */}
        {cards.length > 0 && (
          <motion.section
            aria-label="Papan kartu film"
            animate={
              boardShaking ? { x: [0, -12, 12, -9, 9, -4, 0] } : { x: 0 }
            }
            transition={{ duration: 0.42, ease: "easeInOut" }}
            className="rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              {cards.map((card) => {
                const isSelected = selectedIds.includes(card.id);
                return (
                  <motion.button
                    key={card.id}
                    layout
                    type="button"
                    aria-pressed={isSelected}
                    disabled={roundStatus !== "playing" || submitting}
                    onClick={() => toggleCard(card.id)}
                    whileHover={
                      roundStatus === "playing" ? { y: -2 } : undefined
                    }
                    whileTap={
                      roundStatus === "playing" ? { scale: 0.94 } : undefined
                    }
                    animate={{ scale: isSelected ? 0.97 : 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className={`min-h-[72px] sm:min-h-[84px] rounded-xl border-2 p-3 text-center text-xs sm:text-sm font-bold leading-snug transition-colors break-words ${
                      isSelected
                        ? "border-[#6C151E] bg-[#6C151E] text-[#F5DABF]"
                        : "border-[#D8C1AA] bg-[#F5DABF]/50 text-[#241917] hover:border-[#6C151E] hover:bg-[#F5DABF]"
                    }`}
                  >
                    {card.title}
                  </motion.button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-[#5C4941] tabular-nums">
                Terpilih: {selectedIds.length} / 4 film
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={shuffleBoardCards}
                  disabled={roundStatus !== "playing"}
                  className="min-h-[44px] rounded-lg border border-[#6C151E] bg-[#FFF9F2] px-4 py-2 text-xs sm:text-sm font-bold text-[#6C151E] hover:bg-[#F5DABF]/60 disabled:opacity-50"
                >
                  Acak Posisi
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  disabled={selectedIds.length === 0 || roundStatus !== "playing"}
                  className="min-h-[44px] rounded-lg border border-[#6C151E] bg-[#FFF9F2] px-4 py-2 text-xs sm:text-sm font-bold text-[#6C151E] hover:bg-[#F5DABF]/60 disabled:opacity-50"
                >
                  Batalkan Pilihan
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitSelection()}
                  disabled={
                    selectedIds.length !== 4 ||
                    roundStatus !== "playing" ||
                    submitting
                  }
                  className="min-h-[44px] rounded-lg border-2 border-[#0F3D3A] bg-[#0F3D3A] px-5 py-2 text-xs sm:text-sm font-bold text-[#F5DABF] hover:bg-[#0A2C2A] disabled:border-[#C5B29E] disabled:bg-[#EFE3D3] disabled:text-[#5C4941]"
                >
                  {submitting ? "Memeriksa..." : "Periksa Grup"}
                </button>
              </div>
            </div>
          </motion.section>
        )}

        {/* End-of-Round Share Card */}
        {roundStatus !== "playing" && meta && (
          <motion.section
            aria-label="Ringkasan dan bagikan hasil Koneksi Sinema"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold uppercase tracking-wide text-[#6C151E]">
                  {roundStatus === "won"
                    ? "Semua Koneksi Terpecahkan!"
                    : "Ronde Selesai"}
                </h2>
                <p className="text-sm text-[#5C4941]">
                  Kesalahan digunakan: {mistakesUsed} / {maxMistakes}{" "}
                  {attemptEmojis ? `· ${attemptEmojis}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={startNewFreePuzzle}
                className="min-h-[44px] rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-4 py-2 text-sm font-bold text-[#F5DABF] hover:bg-[#521017]"
              >
                Main Puzzle Baru
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyShare()}
                className="min-h-[44px] rounded-lg border-2 border-[#0F3D3A] bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-[#F5DABF] hover:bg-[#0A2C2A]"
              >
                {copiedShare ? "Tersalin!" : "Salin Hasil"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6C151E] bg-[#F5DABF] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
              >
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6C151E] bg-[#F5DABF] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#EBC8A6]"
              >
                X / Twitter
              </a>
              {challengeUrl && (
                <button
                  type="button"
                  onClick={() => void handleCopyChallenge()}
                  className="min-h-[44px] rounded-lg border border-[#6C151E] bg-[#FFF9F2] px-4 py-2 text-sm font-bold text-[#6C151E] hover:bg-[#F5DABF]/60"
                >
                  {copiedChallenge ? "Link Tantangan Disalin!" : "Salin Link Tantangan"}
                </button>
              )}
            </div>
          </motion.section>
        )}
      </main>

      <footer className="border-t-2 border-[#6C151E] bg-[#FFF9F2] py-3 text-center text-xs font-medium text-[#5C4941]">
        Sineas Harian &middot; Koneksi Sinema Indonesia &middot; Reset Harian 00:00 WIB
      </footer>

      <ModalDialog
        open={showHelp}
        onClose={() => setShowHelp(false)}
        titleId="koneksi-help-title"
        title="Cara Bermain Koneksi Sinema"
      >
        <div className="space-y-3 text-sm text-[#241917] leading-relaxed">
          <p>
            Temukan <strong>4 grup</strong> berisi masing-masing{" "}
            <strong>4 judul film Indonesia</strong> yang memiliki kesamaan
            (sutradara, studio, pemeran, genre, rating, atau tahun rilis).
          </p>
          <p>
            Pilih 4 kartu lalu tekan <strong>Periksa Grup</strong>. Anda
            memiliki maksimal <strong>4 kesempatan salah</strong>. Jika 3 dari 4
            kartu sudah tepat satu grup, sistem memberi petunjuk bahwa tebakan
            Anda hampir benar.
          </p>
          <p>
            Setiap puzzle disusun secara ketat agar satu film tidak tumpang
            tindih di antara empat kategori pada papan yang sama.
          </p>
        </div>
      </ModalDialog>
    </>
  );
}
