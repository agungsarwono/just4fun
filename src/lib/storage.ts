import type {
  GameMode,
  GuessResult,
  NumberMatchStatus,
  RevealedAnswer,
  SetMatchStatus,
  SingleMatchStatus,
} from "@/types/film";

export type RoundStatus = "playing" | "won" | "lost";

export interface StoredRound {
  dateKey: string;
  edition: number;
  guesses: GuessResult[];
  status: RoundStatus;
  answer?: RevealedAnswer;
}

export interface StoredFreeRound {
  roundToken: string;
  guesses: GuessResult[];
  status: RoundStatus;
  answer?: RevealedAnswer;
}

export interface StoredStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastCompletedDateKey: string | null;
  guessDistribution: Record<string, number>;
  freeGamesPlayed: number;
  freeGamesWon: number;
}

const ROUND_STORAGE_KEY = "sineas_harian_round_v1";
const FREE_ROUND_STORAGE_KEY = "sineas_bebas_round_v1";
const STATS_STORAGE_KEY = "sineas_harian_stats_v1";

export function createEmptyStats(): StoredStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDateKey: null,
    guessDistribution: {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      "5": 0,
      "6": 0,
      "7": 0,
      "8": 0,
    },
    freeGamesPlayed: 0,
    freeGamesWon: 0,
  };
}

export function loadStoredRound(currentDateKey: string): StoredRound | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ROUND_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRound;
    if (!parsed || parsed.dateKey !== currentDateKey || !Array.isArray(parsed.guesses)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredRound(round: StoredRound): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify(round));
  } catch {
    // Ignore quota/storage errors in restricted browsing modes.
  }
}

export function loadStoredFreeRound(): StoredFreeRound | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FREE_ROUND_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredFreeRound;
    if (!parsed || typeof parsed.roundToken !== "string" || !Array.isArray(parsed.guesses)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredFreeRound(round: StoredFreeRound): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FREE_ROUND_STORAGE_KEY, JSON.stringify(round));
  } catch {
    // Ignore storage errors.
  }
}

export function loadStoredStats(): StoredStats {
  if (typeof window === "undefined") return createEmptyStats();
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    const empty = createEmptyStats();
    return {
      gamesPlayed: typeof parsed.gamesPlayed === "number" ? parsed.gamesPlayed : 0,
      gamesWon: typeof parsed.gamesWon === "number" ? parsed.gamesWon : 0,
      currentStreak: typeof parsed.currentStreak === "number" ? parsed.currentStreak : 0,
      maxStreak: typeof parsed.maxStreak === "number" ? parsed.maxStreak : 0,
      lastCompletedDateKey:
        typeof parsed.lastCompletedDateKey === "string"
          ? parsed.lastCompletedDateKey
          : null,
      guessDistribution: {
        ...empty.guessDistribution,
        ...parsed.guessDistribution,
      },
      freeGamesPlayed:
        typeof parsed.freeGamesPlayed === "number" ? parsed.freeGamesPlayed : 0,
      freeGamesWon:
        typeof parsed.freeGamesWon === "number" ? parsed.freeGamesWon : 0,
    };
  } catch {
    return createEmptyStats();
  }
}

function getPreviousDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const prev = new Date(Date.UTC(year, month - 1, day - 1));
  const py = prev.getUTCFullYear();
  const pm = String(prev.getUTCMonth() + 1).padStart(2, "0");
  const pd = String(prev.getUTCDate()).padStart(2, "0");
  return `${py}-${pm}-${pd}`;
}

export function recordRoundCompletion(
  stats: StoredStats,
  dateKey: string,
  won: boolean,
  guessCount: number,
): StoredStats {
  if (stats.lastCompletedDateKey === dateKey) {
    return stats;
  }

  const next: StoredStats = {
    ...stats,
    guessDistribution: { ...stats.guessDistribution },
  };

  next.gamesPlayed += 1;
  next.lastCompletedDateKey = dateKey;

  if (won) {
    next.gamesWon += 1;
    const yesterdayKey = getPreviousDateKey(dateKey);
    next.currentStreak =
      stats.lastCompletedDateKey === yesterdayKey ? stats.currentStreak + 1 : 1;
    next.maxStreak = Math.max(next.maxStreak, next.currentStreak);
    const key = String(Math.min(8, Math.max(1, guessCount)));
    next.guessDistribution[key] = (next.guessDistribution[key] ?? 0) + 1;
  } else {
    next.currentStreak = 0;
  }

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write failures.
    }
  }

  return next;
}

export function recordFreeRoundCompletion(
  stats: StoredStats,
  won: boolean,
): StoredStats {
  const next: StoredStats = {
    ...stats,
    freeGamesPlayed: stats.freeGamesPlayed + 1,
    freeGamesWon: stats.freeGamesWon + (won ? 1 : 0),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write failures.
    }
  }

  return next;
}

function numberToEmoji(status: NumberMatchStatus): string {
  if (status === "exact") return "🟩";
  return status === "higher" ? "⬆️" : "⬇️";
}

function setToEmoji(status: SetMatchStatus): string {
  if (status === "exact") return "🟩";
  if (status === "partial") return "🟨";
  return "⬜";
}

function singleToEmoji(status: SingleMatchStatus): string {
  return status === "exact" ? "🟩" : "⬜";
}

export function buildEmojiRows(guesses: GuessResult[]): string[] {
  return guesses.map((guess) => {
    const { attributes } = guess;
    return [
      numberToEmoji(attributes.year.status),
      numberToEmoji(attributes.runtime.status),
      setToEmoji(attributes.genres.status),
      setToEmoji(attributes.cast.status),
      singleToEmoji(attributes.director.status),
      singleToEmoji(attributes.studio.status),
      singleToEmoji(attributes.ageRating.status),
    ].join("");
  });
}

export function buildShareText(params: {
  mode: GameMode;
  edition: number;
  guesses: GuessResult[];
  status: RoundStatus;
  maxGuesses: number;
  challengeUrl?: string;
}): string {
  const score =
    params.status === "won"
      ? `${params.guesses.length}/${params.maxGuesses}`
      : `X/${params.maxGuesses}`;
  const label =
    params.mode === "daily"
      ? `Sineas Harian #${params.edition}`
      : "Sineas Harian (Mode Bebas)";
  const header = `${label} (${score})`;
  const rows = buildEmojiRows(params.guesses).join("\n");
  if (params.challengeUrl) {
    return `${header}\n${rows}\nTantang balik: ${params.challengeUrl}`;
  }
  return `${header}\n${rows}`;
}
