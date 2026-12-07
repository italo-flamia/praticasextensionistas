export default function Tabs({ tabs, value, onChange, className = "" }) {
  return (
    <div
      role="tablist"
      className={`mx-4 grid gap-1 rounded-xl bg-[#eef1f5] p-1 md:mx-0 md:inline-grid md:w-auto ${className}`}
      style={{
        gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`,
      }}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`cursor-pointer rounded-[9px] border-0 px-2 py-[9px] text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 md:min-w-[132px] md:px-5 md:py-2 md:text-sm ${
              active
                ? "bg-[var(--surface)] text-[var(--text)] shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                : "bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
