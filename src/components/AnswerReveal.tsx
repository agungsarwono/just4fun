"use client";

import { motion } from "motion/react";
import type { RevealedAnswer } from "@/types/film";

interface AnswerRevealProps {
  answer: RevealedAnswer;
  won: boolean;
  guessCount: number;
}

export function AnswerReveal({ answer, won, guessCount }: AnswerRevealProps) {
  return (
    <motion.output
      initial={won ? { opacity: 0, scale: 0.92, y: 12 } : { opacity: 0, x: 0 }}
      animate={
        won
          ? { opacity: 1, scale: [0.94, 1.02, 1], y: 0 }
          : { opacity: 1, x: [0, -10, 10, -8, 8, -4, 0] }
      }
      transition={
        won
          ? { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
          : { duration: 0.45, ease: "easeInOut" }
      }
      className={`block rounded-xl border-2 p-4 sm:p-5 ${
        won
          ? "border-[#0F3D3A] bg-[#0F3D3A] text-[#F5DABF]"
          : "border-[#6C151E] bg-[#6C151E] text-[#F5DABF]"
      }`}
    >
      <p className="font-[family-name:var(--font-display)] text-xl font-bold uppercase tracking-wide">
        {won
          ? `Selamat! Anda menemukan filmnya dalam ${guessCount} tebakan.`
          : "Sayang sekali, 8 tebakan habis."}
      </p>
      <div className="mt-3 rounded-lg border border-[#D8C1AA] bg-[#FFF9F2] p-3.5 text-[#241917]">
        <p className="text-xs font-bold uppercase tracking-wide text-[#6C151E] mb-1">
          Film jawaban
        </p>
        <p className="text-base font-bold text-[#241917] leading-snug">
          {answer.title} ({answer.year})
        </p>
        <p className="mt-1 text-sm text-[#5C4941]">
          {answer.director} &middot; {answer.studio} &middot; {answer.runtime}{" "}
          menit &middot; {answer.ageRating}
        </p>
        <p className="mt-1 text-sm text-[#5C4941]">
          {answer.genres.join(", ")}
        </p>
      </div>
    </motion.output>
  );
}
