import { Link, useRouterState } from "@tanstack/react-router";
import { Home, MessageSquare } from "lucide-react";

const items = [
  { to: "/viagens", label: "Viagens", icon: Home },
  { to: "/contato", label: "Contato", icon: MessageSquare },
];

export default function BottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-[var(--border)] bg-[rgba(246,247,249,0.92)] backdrop-blur-md backdrop-saturate-150 md:hidden"
      style={{
        padding: "8px 14px calc(8px + env(safe-area-inset-bottom))",
      }}
    >
      <div
        className="grid w-full max-w-[500px] gap-2"
        style={{
          gridTemplateColumns: `repeat(${items.length}, 1fr)`,
        }}
      >
        {items.map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-[3px] rounded-[14px] text-[11.5px] font-bold no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--primary)]"
                  : "bg-transparent text-[var(--muted)] hover:bg-[#e5e7eb]/50 hover:text-[var(--text)]"
              }`}
            >
              <Icon size={18} strokeWidth={2.3} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
