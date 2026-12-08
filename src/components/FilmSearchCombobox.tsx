"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { FilmOption } from "@/types/film";

interface FilmSearchComboboxProps {
  films: FilmOption[];
  guessedIds: Set<string>;
  disabled: boolean;
  submitting: boolean;
  remainingGuesses: number;
  onSubmitFilm: (filmId: string) => Promise<void> | void;
  onValidationError?: (message: string) => void;
}

export function FilmSearchCombobox({
  films,
  guessedIds,
  disabled,
  submitting,
  remainingGuesses,
  onSubmitFilm,
  onValidationError,
}: FilmSearchComboboxProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function triggerInputShake() {
    setShaking(false);
    requestAnimationFrame(() => {
      setShaking(true);
    });
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setShaking(false), 380);
  }

  const inputId = useId();
  const listboxId = useId();
  const hintId = useId();

  const filteredFilms = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return films.slice(0, 12);
    }
    const prefixMatches: FilmOption[] = [];
    const substringMatches: FilmOption[] = [];
    for (const film of films) {
      const titleLower = film.title.toLowerCase();
      if (titleLower.startsWith(normalized)) {
        prefixMatches.push(film);
      } else if (titleLower.includes(normalized)) {
        substringMatches.push(film);
      }
    }
    return [...prefixMatches, ...substringMatches].slice(0, 12);
  }, [films, query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (activeIndex >= 0 && optionRefs.current[activeIndex]) {
      optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  function findNextEnabledIndex(start: number, direction: 1 | -1): number {
    if (filteredFilms.length === 0) return -1;
    for (let step = 1; step <= filteredFilms.length; step += 1) {
      const idx =
        (start + step * direction + filteredFilms.length) %
        filteredFilms.length;
      if (!guessedIds.has(filteredFilms[idx].id)) {
        return idx;
      }
    }
    return -1;
  }

  function reportValidationError(message: string) {
    setValidationError(message);
    onValidationError?.(message);
    triggerInputShake();
  }

  async function submitOption(film: FilmOption) {
    if (disabled || submitting) return;
    if (guessedIds.has(film.id)) {
      reportValidationError(`"${film.title}" sudah ditebak pada ronde ini.`);
      return;
    }
    setValidationError(null);
    setQuery("");
    setIsOpen(false);
    setActiveIndex(-1);
    await onSubmitFilm(film.id);
    inputRef.current?.focus();
  }

  async function handleFormSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (disabled || submitting) return;

    if (activeIndex >= 0 && filteredFilms[activeIndex]) {
      await submitOption(filteredFilms[activeIndex]);
      return;
    }

    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      reportValidationError("Ketik judul film Indonesia terlebih dahulu.");
      setIsOpen(true);
      return;
    }

    const exact = films.find((film) => film.title.toLowerCase() === normalized);
    if (exact) {
      await submitOption(exact);
      return;
    }

    const availableMatches = filteredFilms.filter((f) => !guessedIds.has(f.id));
    if (availableMatches.length === 1) {
      await submitOption(availableMatches[0]);
      return;
    }

    setIsOpen(true);
    reportValidationError("Pilih salah satu judul film dari daftar di bawah.");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled || submitting) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(findNextEnabledIndex(-1, 1));
      } else {
        setActiveIndex((prev) => findNextEnabledIndex(prev, 1));
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(findNextEnabledIndex(0, -1));
      } else {
        setActiveIndex((prev) => findNextEnabledIndex(prev === -1 ? 0 : prev, -1));
      }
      return;
    }

    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === "Enter" && isOpen && activeIndex >= 0) {
      const targetFilm = filteredFilms[activeIndex];
      if (targetFilm) {
        event.preventDefault();
        void submitOption(targetFilm);
      }
    }
  }

  const activeOptionId =
    isOpen && activeIndex >= 0 && filteredFilms[activeIndex]
      ? `${listboxId}-opt-${filteredFilms[activeIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor={inputId}
              className="text-sm font-bold text-[#6C151E]"
            >
              Cari dan pilih judul film
            </label>
            <span id={hintId} className="text-xs font-semibold text-[#0F3D3A] tabular-nums">
              Sisa {remainingGuesses} tebakan
            </span>
          </div>

          <motion.div
            animate={shaking ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="relative"
          >
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isOpen}
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              aria-describedby={hintId}
              value={query}
              disabled={disabled || submitting}
              autoComplete="off"
              placeholder={
                disabled
                  ? "Ronde hari ini sudah selesai"
                  : "Contoh: Pengabdi Setan, Laskar Pelangi, Agak Laen"
              }
              onFocus={() => {
                if (!disabled) {
                  setIsOpen(true);
                  inputRef.current?.scrollIntoView({
                    block: "nearest",
                    behavior: "smooth",
                  });
                }
              }}
              onChange={(event) => {
                setQuery(event.target.value);
                setValidationError(null);
                setIsOpen(true);
                setActiveIndex(-1);
              }}
              onKeyDown={handleKeyDown}
              className="w-full min-h-[48px] rounded-lg border-2 border-[#6C151E] bg-[#FFFFFF] pl-3.5 pr-12 py-2.5 text-base text-[#241917] placeholder:text-[#5C4941]/80 focus:border-[#0F3D3A] disabled:bg-[#EFE3D3] disabled:text-[#5C4941]"
            />

            {query.length > 0 && !disabled && !submitting && (
              <button
                type="button"
                aria-label="Hapus kata kunci"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(-1);
                  setValidationError(null);
                  inputRef.current?.focus();
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded text-[#6C151E] hover:bg-[#F5DABF]/60"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              </button>
            )}
          </motion.div>
        </div>

        <button
          type="submit"
          disabled={disabled || submitting}
          className="min-h-[48px] shrink-0 rounded-lg border-2 border-[#6C151E] bg-[#6C151E] px-6 py-2.5 text-sm font-bold text-[#F5DABF] hover:bg-[#521017] active:bg-[#3D0B10] active:scale-[0.97] transition-transform disabled:border-[#C5B29E] disabled:bg-[#EFE3D3] disabled:text-[#5C4941]"
        >
          {submitting ? "Memeriksa..." : "Kirim Tebakan"}
        </button>
      </form>

      <AnimatePresence>
        {validationError && !onValidationError && (
          <motion.p
            key={validationError}
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="mt-1.5 text-sm font-semibold text-[#6C151E]"
          >
            {validationError}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && !disabled && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label="Daftar judul film Indonesia"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-lg border-2 border-[#6C151E] bg-[#FFF9F2] py-1 shadow-lg"
          >
            {filteredFilms.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-[#5C4941]">
                Tidak ada film yang cocok dengan &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filteredFilms.map((film, index) => {
                const alreadyGuessed = guessedIds.has(film.id);
                const isActive = index === activeIndex;
                return (
                  <li
                    key={film.id}
                    id={`${listboxId}-opt-${film.id}`}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    role="option"
                    aria-selected={isActive}
                    aria-disabled={alreadyGuessed}
                    onMouseEnter={() => {
                      if (!alreadyGuessed) setActiveIndex(index);
                    }}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      if (!alreadyGuessed) {
                        void submitOption(film);
                      }
                    }}
                    className={`flex min-h-[44px] items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${alreadyGuessed
                        ? "bg-[#EFE3D3]/70 text-[#5C4941] opacity-75"
                        : isActive
                          ? "bg-[#0F3D3A] text-[#F5DABF]"
                          : "text-[#241917] hover:bg-[#F5DABF]/60"
                      }`}
                  >
                    <span className="font-medium">{film.title}</span>
                    {alreadyGuessed && (
                      <span className="shrink-0 rounded border border-[#6C151E] px-2 py-0.5 text-xs font-semibold text-[#6C151E]">
                        Sudah ditebak
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
