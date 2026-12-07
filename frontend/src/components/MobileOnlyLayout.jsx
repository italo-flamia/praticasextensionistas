import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, LogOut, MessageSquare } from "lucide-react";
import BottomNav from "./BottomNav";
import { getCurrentUser, logout } from "@/services/authService";

const NAV_ITEMS = [
  { to: "/viagens", label: "Viagens", icon: Home },
  { to: "/contato", label: "Contato", icon: MessageSquare },
];

export default function MobileOnlyLayout({ children }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [user, setUser] = useState(null);
  const showNav = pathname !== "/auth";

  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  const handleLogout = () => {
    logout();
    setUser(null);
    navigate({ to: "/auth" });
  };

  if (!showNav) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        {children}
      </div>
    );
  }

  const initials = String(user?.nome_usuario || "U")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-[92px] md:flex md:pb-0">
      <aside
        aria-label="Navegação principal"
        className="hidden md:flex md:w-60 lg:w-64 md:shrink-0 md:flex-col md:sticky md:top-0 md:h-screen bg-[var(--surface)] border-r border-[var(--border)]"
      >
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[var(--border)]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-bold tracking-tight">
            CT
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold tracking-tight text-[var(--text)]">
              Collab Travel
            </div>
            <div className="truncate text-xs text-[var(--muted)]">
              Viagens em grupo
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--primary)]"
                    : "text-[var(--muted)] hover:bg-[#f3f4f6] hover:text-[var(--text)]"
                }`}
              >
                <Icon size={18} strokeWidth={2.2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-[var(--border)] p-3.5">
            <div className="mb-2.5 flex items-center gap-2.5 px-1.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--primary)]">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-[var(--text)]">
                  {user.nome_usuario}
                </div>
                {user.email_usuario && (
                  <div className="truncate text-xs text-[var(--muted)]">
                    {user.email_usuario}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)] transition-colors hover:bg-[#f3f4f6] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35"
            >
              <LogOut size={15} />
              <span>Sair da conta</span>
            </button>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {children}
      </div>

      <BottomNav />
    </div>
  );
}
