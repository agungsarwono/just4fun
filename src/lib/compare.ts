import type {
  Film,
  GuessResult,
  NumberAttributeFeedback,
  RevealedAnswer,
  SetAttributeFeedback,
  SingleAttributeFeedback,
} from "@/types/film";

export function compareNumber(guess: number, target: number): NumberAttributeFeedback {
  if (guess === target) {
    return { value: guess, status: "exact" };
  }
  return {
    value: guess,
    status: guess < target ? "higher" : "lower",
  };
}

export function compareSet(guessValues: string[], targetValues: string[]): SetAttributeFeedback {
  const normalizedTarget = new Set(targetValues.map((item) => item.trim().toLowerCase()));
  const normalizedGuess = new Set(guessValues.map((item) => item.trim().toLowerCase()));

  const matchedValues = guessValues.filter((item) =>
    normalizedTarget.has(item.trim().toLowerCase()),
  );

  if (matchedValues.length === 0) {
    return {
      value: guessValues,
      matchedValues: [],
      status: "none",
    };
  }

  const isExact =
    normalizedGuess.size === normalizedTarget.size &&
    matchedValues.length === normalizedTarget.size;

  return {
    value: guessValues,
    matchedValues,
    status: isExact ? "exact" : "partial",
  };
}

export function compareSingle(guessValue: string, targetValue: string): SingleAttributeFeedback {
  const isExact = guessValue.trim().toLowerCase() === targetValue.trim().toLowerCase();
  return {
    value: guessValue,
    status: isExact ? "exact" : "none",
  };
}

export function compareFilms(guess: Film, target: Film): GuessResult {
  return {
    filmId: guess.id,
    title: guess.title,
    isCorrect: guess.id === target.id,
    attributes: {
      year: compareNumber(guess.year, target.year),
      runtime: compareNumber(guess.runtime, target.runtime),
      genres: compareSet(guess.genres, target.genres),
      cast: compareSet(guess.cast, target.cast),
      director: compareSingle(guess.director, target.director),
      studio: compareSingle(guess.studio, target.studio),
      ageRating: compareSingle(guess.ageRating, target.ageRating),
    },
  };
}

export function toRevealedAnswer(film: Film): RevealedAnswer {
  return {
    id: film.id,
    title: film.title,
    year: film.year,
    runtime: film.runtime,
    genres: film.genres,
    cast: film.cast,
    director: film.director,
    studio: film.studio,
    ageRating: film.ageRating,
  };
}
