import fs from "node:fs";
import path from "node:path";
import type { Film, FilmOption } from "@/types/film";

let cachedFilms: Film[] | null = null;

export function getAllFilmsServer(): Film[] {
  if (cachedFilms) {
    return cachedFilms;
  }

  const filePath = path.join(process.cwd(), "data", "films.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as Film[];
  cachedFilms = parsed;
  return parsed;
}

export function getFilmOptionsServer(): FilmOption[] {
  return getAllFilmsServer()
    .map((film) => ({
      id: film.id,
      title: film.title,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "id"));
}

export function getAnswerPoolServer(): Film[] {
  return getAllFilmsServer().filter((film) => film.isAnswer);
}
