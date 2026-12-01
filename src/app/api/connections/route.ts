import { connection, NextResponse } from "next/server";
import {
  CONNECTIONS_MAX_MISTAKES,
  buildConnectionsPuzzle,
  type ConnectionGroup,
} from "@/lib/connections";
import {
  getEditionNumber,
  getNextWibResetIso,
  getWibDateKey,
} from "@/lib/daily";
import { getAllFilmsServer } from "@/lib/films-server";
import type { GameMode } from "@/types/film";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const mode: GameMode = searchParams.get("mode") === "free" ? "free" : "daily";
  const dateKey = getWibDateKey();
  const edition = getEditionNumber(dateKey);

  const rawSeed = searchParams.get("seed")?.trim() ?? "";
  const seed = mode === "free" ? rawSeed || `free-${Date.now()}` : dateKey;

  const puzzle = buildConnectionsPuzzle(getAllFilmsServer(), mode, seed);

  return NextResponse.json(
    {
      mode,
      dateKey,
      edition,
      seed,
      nextResetIso: getNextWibResetIso(dateKey),
      maxMistakes: CONNECTIONS_MAX_MISTAKES,
      cards: puzzle.cards,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

interface CheckConnectionsBody {
  mode?: unknown;
  dateKey?: unknown;
  seed?: unknown;
  selectedIds?: unknown;
  solvedGroupIds?: unknown;
  mistakesUsed?: unknown;
}

export async function POST(request: Request) {
  let body: CheckConnectionsBody;
  try {
    body = (await request.json()) as CheckConnectionsBody;
  } catch {
    return NextResponse.json(
      { error: "Permintaan JSON tidak valid." },
      { status: 400 },
    );
  }

  const mode: GameMode = body.mode === "free" ? "free" : "daily";
  const currentDateKey = getWibDateKey();

  if (
    mode === "daily" &&
    typeof body.dateKey === "string" &&
    body.dateKey !== currentDateKey
  ) {
    return NextResponse.json(
      {
        error: "Ronde harian sudah berganti pada 00:00 WIB.",
        code: "DAY_ROLLED_OVER",
      },
      { status: 409 },
    );
  }

  const seed =
    mode === "free"
      ? typeof body.seed === "string" && body.seed.trim()
        ? body.seed.trim()
        : ""
      : currentDateKey;

  if (mode === "free" && !seed) {
    return NextResponse.json(
      { error: "Seed ronde bebas wajib diisi." },
      { status: 400 },
    );
  }

  const selectedIds = Array.isArray(body.selectedIds)
    ? Array.from(
        new Set(
          body.selectedIds.filter((id): id is string => typeof id === "string"),
        ),
      )
    : [];

  if (selectedIds.length !== 4) {
    return NextResponse.json(
      { error: "Pilih tepat 4 film untuk diperiksa." },
      { status: 400 },
    );
  }

  const solvedGroupIds = Array.isArray(body.solvedGroupIds)
    ? new Set(
        body.solvedGroupIds.filter((id): id is string => typeof id === "string"),
      )
    : new Set<string>();

  const mistakesUsed =
    typeof body.mistakesUsed === "number" && body.mistakesUsed >= 0
      ? Math.floor(body.mistakesUsed)
      : 0;

  const puzzle = buildConnectionsPuzzle(getAllFilmsServer(), mode, seed);
  const selectedSet = new Set(selectedIds);
  const unsolvedGroups = puzzle.groups.filter((g) => !solvedGroupIds.has(g.id));

  let matchedGroup: ConnectionGroup | null = null;
  let isOneAway = false;

  for (const group of unsolvedGroups) {
    const overlapCount = group.items.filter((item) =>
      selectedSet.has(item.id),
    ).length;
    if (overlapCount === 4) {
      matchedGroup = group;
      break;
    }
    if (overlapCount === 3) {
      isOneAway = true;
    }
  }

  if (matchedGroup) {
    const nextSolvedCount = solvedGroupIds.size + 1;
    const isComplete = nextSolvedCount >= puzzle.groups.length;
    return NextResponse.json(
      {
        status: "correct",
        group: matchedGroup,
        isComplete,
        mistakesRemaining: CONNECTIONS_MAX_MISTAKES - mistakesUsed,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const nextMistakesUsed = mistakesUsed + 1;
  const isGameOver = nextMistakesUsed >= CONNECTIONS_MAX_MISTAKES;

  return NextResponse.json(
    {
      status: isOneAway ? "one_away" : "wrong",
      mistakesRemaining: Math.max(0, CONNECTIONS_MAX_MISTAKES - nextMistakesUsed),
      isGameOver,
      ...(isGameOver ? { revealedGroups: unsolvedGroups } : {}),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
