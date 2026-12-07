export default function Header({ title, subtitle, left, right }) {
  return (
    <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[rgba(246,247,249,0.92)] backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex min-h-[56px] w-full max-w-6xl items-center gap-3 px-4 py-3.5 md:min-h-[68px] md:px-6 lg:px-8">
        {left}
        <div className="min-w-0 flex-1">
          <h1 className="m-0 truncate text-[17px] font-semibold tracking-[-0.01em] text-[var(--text)] md:text-xl md:font-bold">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 mb-0 truncate text-xs text-[var(--muted)] md:text-[13px]">
              {subtitle}
            </p>
          )}
        </div>
        {right}
      </div>
    </header>
  );
}
