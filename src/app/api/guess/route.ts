import { NextResponse } from "next/server";
import { compareFilms, toRevealedAnswer } from "@/lib/compare";
import {
  MAX_GUESSES,
  getEditionNumber,
  getNextWibResetIso,
  getWibDateKey,
  selectDailyAnswer,
  selectFreeAnswer,
} from "@/lib/daily";
import { getAllFilmsServer, getAnswerPoolServer } from "@/lib/films-server";
import type { GameMode, GuessApiResponse } from "@/types/film";

interface GuessRequestBody {
  filmId?: unknown;
  mode?: unknown;
  dateKey?: unknown;
  roundToken?: unknown;
  previousGuessIds?: unknown;
}

export async function POST(request: Request) {
  let body: GuessRequestBody;
  try {
    body = (await request.json()) as GuessRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Permintaan JSON tidak valid." },
      { status: 400 },
    );
  }

  const filmId = typeof body.filmId === "string" ? body.filmId.trim() : "";
  if (!filmId) {
    return NextResponse.json(
      { error: "ID film wajib diisi." },
      { status: 400 },
    );
  }

  const mode: GameMode = body.mode === "free" ? "free" : "daily";
  const roundToken =
    typeof body.roundToken === "string" ? body.roundToken.trim() : "";

  if (mode === "free" && !roundToken) {
    return NextResponse.json(
      { error: "Token ronde wajib diisi untuk mode bebas." },
      { status: 400 },
    );
  }

  const currentDateKey = getWibDateKey();
  const edition = getEditionNumber(currentDateKey);

  if (
    mode === "daily" &&
    typeof body.dateKey === "string" &&
    body.dateKey !== currentDateKey
  ) {
    return NextResponse.json(
      {
        error: "Ronde harian sudah berganti pada 00:00 WIB. Memuat ronde terbaru.",
        code: "DAY_ROLLED_OVER",
        meta: {
          dateKey: currentDateKey,
          edition,
          nextResetIso: getNextWibResetIso(currentDateKey),
          maxGuesses: MAX_GUESSES,
        },
      },
      { status: 409 },
    );
  }

  const allFilms = getAllFilmsServer();
  const filmMap = new Map(allFilms.map((film) => [film.id, film]));
  const guessFilm = filmMap.get(filmId);

  if (!guessFilm) {
    return NextResponse.json(
      { error: "Film tidak ditemukan dalam daftar." },
      { status: 404 },
    );
  }

  const previousIds = Array.isArray(body.previousGuessIds)
    ? body.previousGuessIds.filter(
        (id): id is string =>
          typeof id === "string" && id !== filmId && filmMap.has(id),
      )
    : [];
  const uniquePreviousCount = new Set(previousIds).size;
  const attemptNumber = uniquePreviousCount + 1;

  if (attemptNumber > MAX_GUESSES) {
    return NextResponse.json(
      { error: "Batas maksimum 8 tebakan untuk ronde ini sudah tercapai." },
      { status: 400 },
    );
  }

  const answerPool = getAnswerPoolServer();
  const targetFilm =
    mode === "free"
      ? selectFreeAnswer(answerPool, roundToken)
      : selectDailyAnswer(answerPool, currentDateKey);

  const result = compareFilms(guessFilm, targetFilm);
  const shouldRevealAnswer = result.isCorrect || attemptNumber >= MAX_GUESSES;

  const responsePayload: GuessApiResponse = {
    mode,
    dateKey: currentDateKey,
    edition,
    result,
    ...(shouldRevealAnswer ? { answer: toRevealedAnswer(targetFilm) } : {}),
  };

  return NextResponse.json(responsePayload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
