import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Janela modal"}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(17,24,39,0.45)] p-0 md:items-center md:p-6"
      style={{ animation: "ct-fade .15s ease" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[90vh] overflow-y-auto rounded-t-[20px] bg-[var(--surface)] p-5 shadow-[0_-8px_30px_rgba(17,24,39,0.15)] md:max-w-lg md:rounded-2xl md:p-6 md:shadow-[0_20px_50px_rgba(17,24,39,0.2)]"
        style={{ animation: "ct-slide .2s ease" }}
      >
        <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-[#e5e7eb] md:hidden" />
        {title && (
          <div className="mb-3.5 flex items-center justify-between gap-3 md:mb-5">
            <h2 className="m-0 text-[17px] font-semibold tracking-[-0.01em] text-[var(--text)] md:text-lg">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-[var(--muted)] transition-colors hover:bg-[#f3f4f6] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 md:inline-flex"
            >
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
