export default function Input({ label, hint, style, className = "", wrapperClassName = "", ...rest }) {
  return (
    <label className={`mb-3 block ${wrapperClassName}`}>
      {label && (
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--text)]">
          {label}
        </span>
      )}
      <input
        {...rest}
        style={style}
        className={`w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-[15px] text-[var(--text)] outline-none transition-colors placeholder:text-[var(--muted)]/70 hover:border-[#cbd5e1] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 ${className}`}
      />
      {hint && (
        <span className="mt-1 block text-xs text-[var(--muted)]">
          {hint}
        </span>
      )}
    </label>
  );
}
