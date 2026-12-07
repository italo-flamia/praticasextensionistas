import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Send, Copy, CheckCircle2 } from "lucide-react";
import MobileOnlyLayout from "@/components/MobileOnlyLayout";
import Header from "@/components/Header";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Card from "@/components/Card";
import { getCurrentUser } from "@/services/authService";
import { createContactMessage } from "@/services/contactService";

const STORAGE_KEY = "collab_travel_contact_reports_v1";

export default function ContactPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nome: "",
    email: "",
    mensagem: "",
  });
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) return;
    setForm((current) => ({
      ...current,
      nome: current.nome || user.nome_usuario || "",
      email: current.email || user.email_usuario || "",
    }));
  }, []);

  const set = (key) => (event) => {
    setSent(false);
    setCopied(false);
    setError("");
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const reportText = buildReport(form);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createContactMessage(form);
      saveLocalReport(form);
      setSent(true);
      setForm((current) => ({ ...current, mensagem: "" }));
    } catch (err) {
      setError(err.message || "Erro ao enviar mensagem.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyReport = async () => {
    await navigator.clipboard.writeText(reportText);
    setCopied(true);
  };

  return (
    <MobileOnlyLayout>
      <Header
        title="Contato"
        subtitle="Fale com o desenvolvedor"
        left={<BackButton onClick={() => navigate({ to: "/viagens" })} />}
      />

      <main className="mx-auto w-full max-w-5xl p-4 md:p-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start lg:gap-6">
          <Card
            className="rounded-[18px] lg:col-span-5 lg:p-6"
            style={{
              background:
                "linear-gradient(180deg, rgba(15,118,110,0.08) 0%, rgba(255,255,255,1) 52%)",
            }}
          >
            <div className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary)] text-[var(--primary-foreground)]">
                <Send size={20} />
              </div>
              <div>
                <h2 className="m-0 text-lg font-extrabold text-[var(--text)] lg:text-xl">
                  Reportar ou sugerir
                </h2>
                <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[var(--muted)] lg:mt-2 lg:text-sm">
                  Descreva o que aconteceu ou qual melhoria voce gostaria de ver.
                </p>
              </div>
            </div>
          </Card>

          <Card className="rounded-[18px] lg:col-span-7 lg:p-6">
            <form onSubmit={submit}>
              <div className="grid grid-cols-1 md:grid-cols-2 md:gap-4">
                <Input label="Seu nome" value={form.nome} onChange={set("nome")} required />
                <Input label="Seu e-mail" type="email" value={form.email} onChange={set("email")} required />
              </div>
              <label className="mb-3.5 block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[var(--text)]">
                  Mensagem
                </span>
                <textarea
                  value={form.mensagem}
                  onChange={set("mensagem")}
                  required
                  minLength={10}
                  rows={6}
                  placeholder="Ex: tentei criar uma despesa e apareceu uma mensagem de erro..."
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-relaxed text-[var(--text)] outline-none transition-colors placeholder:text-[var(--muted)]/70 hover:border-[#cbd5e1] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20"
                />
              </label>

              {error && (
                <div className="mb-3 rounded-xl bg-[#fef2f2] px-3 py-2.5 text-[13px] text-[#991b1b]">
                  {error}
                </div>
              )}

              {sent && (
                <div className="mb-3 flex items-center gap-2 rounded-xl bg-[#ecfdf5] px-3 py-2.5 text-[13px] text-[#166534]">
                  <CheckCircle2 size={17} />
                  Mensagem enviada e salva neste aparelho.
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Button type="submit" fullWidth disabled={form.mensagem.trim().length < 10 || submitting}>
                  Enviar para o desenvolvedor
                </Button>
                <Button type="button" variant="secondary" fullWidth onClick={copyReport}>
                  <Copy size={16} />
                  {copied ? "Mensagem copiada" : "Copiar mensagem"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </main>
    </MobileOnlyLayout>
  );
}

function BackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Voltar"
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] transition-colors hover:border-[#cbd5e1] hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35"
    >
      ←
    </button>
  );
}

function buildReport(form) {
  return [
    `Nome: ${form.nome}`,
    `Email: ${form.email}`,
    "",
    "Mensagem:",
    form.mensagem,
  ].join("\n");
}

function saveLocalReport(form) {
  try {
    const current = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    current.unshift({
      ...form,
      criadoEm: new Date().toISOString(),
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current.slice(0, 20)));
  } catch {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ ...form, criadoEm: new Date().toISOString() }]),
    );
  }
}
