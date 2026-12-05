"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  titleId,
  title,
  children,
}: ModalDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl border-2 border-[#6C151E] bg-[#FFF9F2] p-5 sm:p-6 shadow-xl text-[#241917] sm:max-w-lg"
      >
        <DialogHeader className="border-b border-[#D8C1AA] pb-3 pr-8">
          <DialogTitle
            id={titleId}
            className="font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-wide text-[#6C151E]"
          >
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
