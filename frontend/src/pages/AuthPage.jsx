import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Receipt, Users, Vote } from "lucide-react";
import MobileOnlyLayout from "@/components/MobileOnlyLayout";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { login, register } from "@/services/authService";

const HIGHLIGHTS = [
  {
    icon: Users,
    title: "Grupo sempre alinhado",
    description: "Gerencie organizadores e participantes em um só lugar.",
  },
  {
    icon: Vote,
    title: "Decisões por votação",
    description: "Crie enquetes rápidas para destinos, datas e passeios.",
  },
  {
    icon: Receipt,
    title: "Divisão clara de despesas",
    description: "Registre gastos e confira o resumo financeiro no encerramento.",
  },
];

export default function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ nome: "", email: "", senha: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login({ email: form.email, senha: form.senha });
      } else {
        await register({ nome: form.nome, email: form.email, senha: form.senha });
      }
      navigate({ to: "/viagens" });
    } catch (err) {
      setError(err.message || "Erro ao continuar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileOnlyLayout>
      <div className="min-h-screen md:flex md:items-center md:justify-center md:p-8 lg:grid lg:grid-cols-12 lg:p-0">
        <section
          aria-hidden="true"
          className="hidden lg:col-span-6 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:bg-[var(--primary)] lg:p-12 lg:text-[var(--primary-foreground)] xl:col-span-7 xl:p-16"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/15 text-lg font-bold tracking-[-0.02em] text-white backdrop-blur-sm">
              CT
            </div>
            <span className="text-lg font-bold tracking-tight">Collab Travel</span>
          </div>

          <div className="max-w-lg">
            <h2 className="m-0 text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Organize viagens em grupo de forma simples e transparente.
            </h2>
            <p className="mt-4 mb-8 text-base leading-relaxed text-white/80">
              Centralize participantes, votações e divisão de despesas em qualquer dispositivo.
            </p>

            <div className="space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                      <Icon size={20} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-white/75">
                        {item.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-white/65">
            Collab Travel · Planejamento colaborativo de viagens
          </div>
        </section>

        <section className="w-full px-5 pt-12 pb-6 md:max-w-md md:rounded-2xl md:border md:border-[var(--border)] md:bg-[var(--surface)] md:p-8 md:shadow-[0_10px_30px_rgba(17,24,39,0.06)] lg:col-span-6 lg:mx-auto lg:my-auto lg:border-0 lg:bg-transparent lg:p-10 lg:shadow-none xl:col-span-5">
          <div className="lg:rounded-2xl lg:border lg:border-[var(--border)] lg:bg-[var(--surface)] lg:p-8 lg:shadow-[0_10px_30px_rgba(17,24,39,0.06)]">
            <div className="mb-8">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--primary)] text-lg font-bold tracking-[-0.02em] text-white lg:hidden">
                CT
              </div>
              <h1 className="m-0 text-[26px] font-bold tracking-[-0.02em] text-[var(--text)]">
                Collab Travel
              </h1>
              <p className="mt-1.5 mb-0 text-sm leading-relaxed text-[var(--muted)]">
                Organize viagens em grupo de forma simples.
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-[10px] bg-[#eef1f5] p-1">
              {[
                { v: "login", l: "Entrar" },
                { v: "register", l: "Criar conta" },
              ].map((t) => {
                const active = mode === t.v;
                return (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => {
                      setMode(t.v);
                      setError("");
                    }}
                    className={`cursor-pointer rounded-[7px] border-0 p-[9px] text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 ${
                      active
                        ? "bg-[var(--surface)] text-[var(--text)] shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                        : "bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {t.l}
                  </button>
                );
              })}
            </div>

            <form onSubmit={submit}>
              {mode === "register" && (
                <Input
                  label="Nome"
                  placeholder="Seu nome"
                  value={form.nome}
                  onChange={set("nome")}
                  required
                />
              )}
              <Input
                label="E-mail"
                type="email"
                placeholder="voce@email.com"
                value={form.email}
                onChange={set("email")}
                required
              />
              <Input
                label="Senha"
                type="password"
                placeholder="••••••"
                value={form.senha}
                onChange={set("senha")}
                required
              />

              {error && (
                <div className="mb-3 rounded-[10px] bg-[#fef2f2] px-3 py-2.5 text-[13px] text-[#991b1b]">
                  {error}
                </div>
              )}

              <Button type="submit" fullWidth disabled={loading}>
                {mode === "login" ? "Entrar" : "Criar conta"}
              </Button>
            </form>
          </div>
        </section>
      </div>
    </MobileOnlyLayout>
  );
}
