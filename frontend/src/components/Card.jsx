export default function Card({ children, onClick, style, interactive, className = "" }) {
  const isClickable = Boolean(interactive || onClick);

  return (
    <div
      onClick={onClick}
      style={style}
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition-all duration-150 ${
        isClickable
          ? "cursor-pointer hover:border-[#cbd5e1] hover:shadow-[0_6px_18px_rgba(17,24,39,0.06)] active:scale-[0.995]"
          : "cursor-default"
      } ${className}`}
    >
      {children}
    </div>
  );
}
