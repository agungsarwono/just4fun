import { connection, NextResponse } from "next/server";
import {
  MAX_GUESSES,
  getEditionNumber,
  getNextWibResetIso,
  getWibDateKey,
} from "@/lib/daily";
import { getFilmOptionsServer } from "@/lib/films-server";
import type { FilmsApiResponse } from "@/types/film";

export async function GET() {
  await connection();
  const dateKey = getWibDateKey();
  const payload: FilmsApiResponse = {
    films: getFilmOptionsServer(),
    meta: {
      dateKey,
      edition: getEditionNumber(dateKey),
      nextResetIso: getNextWibResetIso(dateKey),
      maxGuesses: MAX_GUESSES,
    },
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
