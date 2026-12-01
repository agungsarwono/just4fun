import type { Film } from "@/types/film";

export const MAX_GUESSES = 8;

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const EPOCH_DATE_KEY = "2026-11-30";
const DAILY_SEED_SALT = "tebak-film-indonesia-v1";

export function getWibDateKey(now: Date = new Date()): string {
  const wibTime = new Date(now.getTime() + WIB_OFFSET_MS);
  const year = wibTime.getUTCFullYear();
  const month = String(wibTime.getUTCMonth() + 1).padStart(2, "0");
  const day = String(wibTime.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getNextWibResetIso(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const nextMidnightWibAsUtc = Date.UTC(year, month - 1, day + 1, 0, 0, 0) - WIB_OFFSET_MS;
  return new Date(nextMidnightWibAsUtc).toISOString();
}

export function getEditionNumber(dateKey: string): number {
  const [ey, em, ed] = EPOCH_DATE_KEY.split("-").map(Number);
  const [cy, cm, cd] = dateKey.split("-").map(Number);
  const epochMs = Date.UTC(ey, em - 1, ed);
  const currentMs = Date.UTC(cy, cm - 1, cd);
  const diffDays = Math.floor((currentMs - epochMs) / (24 * 60 * 60 * 1000));
  return Math.max(1, diffDays + 1);
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function selectDailyAnswer(answerPool: Film[], dateKey: string): Film {
  if (answerPool.length === 0) {
    throw new Error("Tidak ada film dengan isAnswer=true pada data/films.json");
  }
  // Sort by id so answer selection stays stable regardless of JSON array ordering.
  const sorted = [...answerPool].sort((a, b) => a.id.localeCompare(b.id));
  const rng = mulberry32(hashSeed(`${DAILY_SEED_SALT}:${dateKey}`));
  const index = Math.floor(rng() * sorted.length);
  return sorted[index];
}

export function selectFreeAnswer(answerPool: Film[], roundToken: string): Film {
  if (answerPool.length === 0) {
    throw new Error("Tidak ada film dengan isAnswer=true pada data/films.json");
  }
  const sorted = [...answerPool].sort((a, b) => a.id.localeCompare(b.id));
  const rng = mulberry32(hashSeed(`${DAILY_SEED_SALT}:free:${roundToken}`));
  const index = Math.floor(rng() * sorted.length);
  return sorted[index];
}
