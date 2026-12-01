import type { Film, GameMode } from "@/types/film";

export const CONNECTIONS_MAX_MISTAKES = 4;

export interface ConnectionCard {
  id: string;
  title: string;
}

export interface ConnectionGroup {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4;
  items: ConnectionCard[];
}

export interface ConnectionsPuzzle {
  cards: ConnectionCard[];
  groups: ConnectionGroup[];
}

interface CategoryRule {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4;
  matches: (film: Film) => boolean;
}

const CONNECTIONS_SALT = "koneksi-sinema-v1";

function hasCast(film: Film, actor: string): boolean {
  const needle = actor.toLowerCase();
  return film.cast.some((name) => name.toLowerCase() === needle);
}

function hasGenre(film: Film, genre: string): boolean {
  const needle = genre.toLowerCase();
  return film.genres.some((g) => g.toLowerCase() === needle);
}

const CATEGORY_RULES: CategoryRule[] = [
  // Difficulty 1: Sutradara & Studio populer
  {
    id: "dir-joko-anwar",
    title: "Disutradarai Joko Anwar",
    difficulty: 1,
    matches: (f) => f.director === "Joko Anwar",
  },
  {
    id: "dir-riri-riza",
    title: "Disutradarai Riri Riza",
    difficulty: 1,
    matches: (f) => f.director === "Riri Riza",
  },
  {
    id: "dir-hanung",
    title: "Disutradarai Hanung Bramantyo",
    difficulty: 1,
    matches: (f) => f.director === "Hanung Bramantyo",
  },
  {
    id: "dir-ernest",
    title: "Disutradarai Ernest Prakasa",
    difficulty: 1,
    matches: (f) => f.director === "Ernest Prakasa",
  },
  {
    id: "dir-angga",
    title: "Disutradarai Angga Dwimas Sasongko",
    difficulty: 1,
    matches: (f) => f.director === "Angga Dwimas Sasongko",
  },
  {
    id: "dir-yandy",
    title: "Disutradarai Yandy Laurens",
    difficulty: 1,
    matches: (f) => f.director === "Yandy Laurens",
  },
  {
    id: "studio-miles",
    title: "Produksi Miles Films",
    difficulty: 1,
    matches: (f) => f.studio === "Miles Films",
  },
  {
    id: "studio-imajinari",
    title: "Produksi Imajinari",
    difficulty: 1,
    matches: (f) => f.studio === "Imajinari",
  },
  // Difficulty 2: Rumah produksi & genre spesifik
  {
    id: "studio-visinema",
    title: "Produksi Visinema Pictures",
    difficulty: 2,
    matches: (f) => f.studio === "Visinema Pictures",
  },
  {
    id: "studio-falcon",
    title: "Produksi Falcon Pictures",
    difficulty: 2,
    matches: (f) => f.studio === "Falcon Pictures",
  },
  {
    id: "studio-rapi",
    title: "Produksi Rapi Films",
    difficulty: 2,
    matches: (f) => f.studio === "Rapi Films",
  },
  {
    id: "studio-md",
    title: "Produksi MD Pictures",
    difficulty: 2,
    matches: (f) => f.studio === "MD Pictures",
  },
  {
    id: "studio-starvision",
    title: "Produksi Starvision Plus",
    difficulty: 2,
    matches: (f) => f.studio === "Starvision Plus",
  },
  {
    id: "genre-musikal-animasi",
    title: "Film Musikal atau Animasi",
    difficulty: 2,
    matches: (f) => hasGenre(f, "Musikal") || hasGenre(f, "Animasi"),
  },
  // Difficulty 3: Pemeran terkenal
  {
    id: "cast-reza",
    title: "Dibintangi Reza Rahadian",
    difficulty: 3,
    matches: (f) => hasCast(f, "Reza Rahadian"),
  },
  {
    id: "cast-dian",
    title: "Dibintangi Dian Sastrowardoyo",
    difficulty: 3,
    matches: (f) => hasCast(f, "Dian Sastrowardoyo"),
  },
  {
    id: "cast-iko",
    title: "Dibintangi Iko Uwais",
    difficulty: 3,
    matches: (f) => hasCast(f, "Iko Uwais"),
  },
  {
    id: "cast-vino",
    title: "Dibintangi Vino G. Bastian",
    difficulty: 3,
    matches: (f) => hasCast(f, "Vino G. Bastian"),
  },
  {
    id: "cast-marsha",
    title: "Dibintangi Marsha Timothy",
    difficulty: 3,
    matches: (f) => hasCast(f, "Marsha Timothy"),
  },
  {
    id: "cast-tara",
    title: "Dibintangi Tara Basro",
    difficulty: 3,
    matches: (f) => hasCast(f, "Tara Basro"),
  },
  {
    id: "cast-iqbaal",
    title: "Dibintangi Iqbaal Ramadhan",
    difficulty: 3,
    matches: (f) => hasCast(f, "Iqbaal Ramadhan"),
  },
  {
    id: "cast-rio",
    title: "Dibintangi Rio Dewanto",
    difficulty: 3,
    matches: (f) => hasCast(f, "Rio Dewanto"),
  },
  // Difficulty 4: Era, durasi, rating, & kriteria silang
  {
    id: "era-2025",
    title: "Film Rilisan Tahun 2025",
    difficulty: 4,
    matches: (f) => f.year === 2025,
  },
  {
    id: "era-klasik",
    title: "Rilis Sebelum Tahun 2005",
    difficulty: 4,
    matches: (f) => f.year < 2005,
  },
  {
    id: "rating-su",
    title: "Klasifikasi Semua Umur (SU)",
    difficulty: 4,
    matches: (f) => f.ageRating === "SU",
  },
  {
    id: "genre-biografi",
    title: "Film Biografi",
    difficulty: 4,
    matches: (f) => hasGenre(f, "Biografi"),
  },
  {
    id: "genre-kriminal",
    title: "Film Kriminal",
    difficulty: 4,
    matches: (f) => hasGenre(f, "Kriminal"),
  },
  {
    id: "runtime-long",
    title: "Durasi 130 Menit ke Atas",
    difficulty: 4,
    matches: (f) => f.runtime >= 130,
  },
];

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

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function tryBuildFromRules(
  films: Film[],
  selectedRules: CategoryRule[],
  rng: () => number,
): ConnectionGroup[] | null {
  const usedIds = new Set<string>();
  const groups: ConnectionGroup[] = [];

  for (const rule of selectedRules) {
    const otherRules = selectedRules.filter((r) => r.id !== rule.id);
    // Only pick films matching this rule exclusively so cards have zero cross-group ambiguity.
    const candidates = shuffleWithRng(
      films.filter(
        (film) =>
          !usedIds.has(film.id) &&
          rule.matches(film) &&
          otherRules.every((other) => !other.matches(film)),
      ),
      rng,
    );

    if (candidates.length < 4) {
      return null;
    }

    const chosen = candidates.slice(0, 4);
    for (const film of chosen) {
      usedIds.add(film.id);
    }

    groups.push({
      id: rule.id,
      title: rule.title,
      difficulty: rule.difficulty,
      items: chosen.map((film) => ({ id: film.id, title: film.title })),
    });
  }

  return groups;
}

export function buildConnectionsPuzzle(
  films: Film[],
  mode: GameMode,
  seedKey: string,
): ConnectionsPuzzle {
  const rng = mulberry32(hashSeed(`${CONNECTIONS_SALT}:${mode}:${seedKey}`));
  const byTier: Record<1 | 2 | 3 | 4, CategoryRule[]> = {
    1: shuffleWithRng(CATEGORY_RULES.filter((r) => r.difficulty === 1), rng),
    2: shuffleWithRng(CATEGORY_RULES.filter((r) => r.difficulty === 2), rng),
    3: shuffleWithRng(CATEGORY_RULES.filter((r) => r.difficulty === 3), rng),
    4: shuffleWithRng(CATEGORY_RULES.filter((r) => r.difficulty === 4), rng),
  };

  for (let attempt = 0; attempt < 150; attempt += 1) {
    const candidateRules: CategoryRule[] = [
      byTier[1][Math.floor(rng() * byTier[1].length)],
      byTier[2][Math.floor(rng() * byTier[2].length)],
      byTier[3][Math.floor(rng() * byTier[3].length)],
      byTier[4][Math.floor(rng() * byTier[4].length)],
    ];

    const groups = tryBuildFromRules(films, candidateRules, rng);
    if (groups) {
      const cards = shuffleWithRng(
        groups.flatMap((g) => g.items),
        rng,
      );
      return { cards, groups };
    }
  }

  // Deterministic guaranteed fallback using 4 completely disjoint categories.
  const fallbackRules = [
    CATEGORY_RULES.find((r) => r.id === "dir-joko-anwar")!,
    CATEGORY_RULES.find((r) => r.id === "studio-imajinari")!,
    CATEGORY_RULES.find((r) => r.id === "cast-iko")!,
    CATEGORY_RULES.find((r) => r.id === "rating-su")!,
  ];
  const fallbackGroups = tryBuildFromRules(films, fallbackRules, rng);
  if (!fallbackGroups) {
    throw new Error("Gagal membentuk puzzle Koneksi Sinema.");
  }

  return {
    cards: shuffleWithRng(
      fallbackGroups.flatMap((g) => g.items),
      rng,
    ),
    groups: fallbackGroups,
  };
}
