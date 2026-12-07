export default function Select({ label, children, className = "", wrapperClassName = "", ...rest }) {
  return (
    <label className={`mb-3 block ${wrapperClassName}`}>
      {label && (
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--text)]">
          {label}
        </span>
      )}
      <select
        {...rest}
        className={`w-full appearance-none rounded-[10px] border border-[var(--border)] bg-[var(--surface)] py-3 pr-9 pl-3.5 text-[15px] text-[var(--text)] outline-none transition-colors hover:border-[#cbd5e1] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 ${className}`}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='none' stroke='%236B7280' stroke-width='2' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 14px center",
        }}
      >
        {children}
      </select>
    </label>
  );
}
