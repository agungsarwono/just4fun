export type AgeRating = "SU" | "13+" | "17+" | "21+";

export interface Film {
  id: string;
  title: string;
  year: number;
  runtime: number;
  genres: string[];
  cast: string[];
  director: string;
  studio: string;
  ageRating: AgeRating;
  isAnswer: boolean;
}

export interface FilmOption {
  id: string;
  title: string;
}

export type NumberMatchStatus = "exact" | "higher" | "lower";
export type SetMatchStatus = "exact" | "partial" | "none";
export type SingleMatchStatus = "exact" | "none";

export interface NumberAttributeFeedback {
  value: number;
  status: NumberMatchStatus;
}

export interface SetAttributeFeedback {
  value: string[];
  matchedValues: string[];
  status: SetMatchStatus;
}

export interface SingleAttributeFeedback {
  value: string;
  status: SingleMatchStatus;
}

export interface GuessAttributesFeedback {
  year: NumberAttributeFeedback;
  runtime: NumberAttributeFeedback;
  genres: SetAttributeFeedback;
  cast: SetAttributeFeedback;
  director: SingleAttributeFeedback;
  studio: SingleAttributeFeedback;
  ageRating: SingleAttributeFeedback;
}

export interface GuessResult {
  filmId: string;
  title: string;
  isCorrect: boolean;
  attributes: GuessAttributesFeedback;
}

export interface RevealedAnswer {
  id: string;
  title: string;
  year: number;
  runtime: number;
  genres: string[];
  cast: string[];
  director: string;
  studio: string;
  ageRating: AgeRating;
}

export type GameMode = "daily" | "free";

export interface DailyMeta {
  dateKey: string;
  edition: number;
  nextResetIso: string;
  maxGuesses: number;
}

export interface FilmsApiResponse {
  films: FilmOption[];
  meta: DailyMeta;
}

export interface GuessApiResponse {
  mode: GameMode;
  dateKey: string;
  edition: number;
  result: GuessResult;
  answer?: RevealedAnswer;
}
