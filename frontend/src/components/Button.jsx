export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  onClick,
  disabled,
  style,
  className = "",
  fullWidth,
  ...rest
}) {
  const sizeClasses =
    size === "sm"
      ? "min-h-[36px] px-3 py-2 text-[13px]"
      : "min-h-[46px] px-4 py-3 text-[15px]";

  const variantClasses = {
    primary:
      "border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:enabled:bg-[#0d655e] active:enabled:scale-[0.99]",
    secondary:
      "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:enabled:border-[#d1d5db] hover:enabled:bg-[#f9fafb] active:enabled:scale-[0.99]",
    ghost:
      "border-transparent bg-transparent text-[var(--text)] hover:enabled:bg-[#f3f4f6] active:enabled:scale-[0.99]",
    danger:
      "border-transparent bg-[#fee2e2] text-[#991b1b] hover:enabled:bg-[#fecaca] active:enabled:scale-[0.99]",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border font-semibold tracking-[-0.005em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 ${
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer"
      } ${fullWidth ? "w-full" : ""} ${sizeClasses} ${
        variantClasses[variant] || variantClasses.primary
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
