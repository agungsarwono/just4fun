"use client";

import { ModalDialog } from "./ModalDialog";

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="howtoplay-title"
      title="Cara Bermain"
    >
      <div className="space-y-4 text-sm text-[#181715] leading-relaxed">
        <p>
          Tebak film Indonesia rahasia dalam{" "}
          <strong>maksimal 8 tebakan</strong>. Tersedia{" "}
          <strong>Mode Harian</strong> (reset tiap 00:00 WIB) dan{" "}
          <strong>Mode Bebas</strong> untuk bermain berkali-kali tanpa batas.
        </p>

        <div>
          <h3 className="font-bold mb-1.5">Mekanisme Tebakan</h3>
          <p>
            Ketik judul film pada kolom pencarian, pilih dari daftar, lalu kirim.
            Setiap tebakan menampilkan umpan balik 7 atribut: tahun, durasi,
            genre, pemeran, sutradara, studio, dan rating usia.
          </p>
        </div>

        <div>
          <h3 className="font-bold mb-1.5">Membaca Umpan Balik</h3>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-2.5">
              <span
                className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded bg-[#0F3D3A]"
                aria-hidden="true"
              />
              <span>
                <strong className="text-[#0F3D3A]">Hijau</strong> berarti
                atribut tersebut cocok persis dengan film jawaban.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded border border-[#B45309] bg-[#FEF3C7]"
                aria-hidden="true"
              />
              <span>
                <strong className="text-[#B45309]">Kuning</strong> berarti ada
                sebagian elemen yang cocok (genre atau pemeran yang beririsan).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded border border-[#C5B29E] bg-[#EFE3D3]"
                aria-hidden="true"
              />
              <span>
                <strong className="text-[#5C4941]">Abu-abu</strong> berarti
                tidak cocok sama sekali.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1 shrink-0 text-sm font-bold" aria-hidden="true">
                ↑ ↓
              </span>
              <span>
                <strong>Panah</strong> menunjukkan arah angka yang benar.
                Contoh: panah <strong>↑</strong> pada tahun berarti film jawaban
                rilis lebih baru.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-md border border-[#D8C1AA] bg-[#F5DABF]/50 px-3 py-2.5 text-xs text-[#5C4941]">
          Data film bersumber dari informasi publik Wikipedia dan sumber terbuka
          lainnya. Tidak ada poster atau aset berhak cipta yang digunakan.
        </div>
      </div>
    </ModalDialog>
  );
}
