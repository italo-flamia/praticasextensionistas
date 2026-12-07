import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import MobileOnlyLayout from "@/components/MobileOnlyLayout";
import Header from "@/components/Header";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Select from "@/components/Select";
import Modal from "@/components/Modal";
import TripCard from "@/components/TripCard";
import EmptyState from "@/components/EmptyState";
import { getCurrentUser, logout } from "@/services/authService";
import { getTrips, createTrip, deleteTrip } from "@/services/tripsService";

const STATUSES = ["Planejamento", "Em votacao", "Em andamento", "Finalizada"];

export default function TripsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [trips, setTrips] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ titulo_viagem: "", status: "Planejamento" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingTripId, setDeletingTripId] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const currentUser = getCurrentUser();
      if (!currentUser) {
        navigate({ to: "/auth" });
        return;
      }

      setUser(currentUser);

      try {
        const data = await getTrips();
        if (active) setTrips(data);
      } catch (err) {
        if (active) setError(err.message || "Erro ao carregar viagens.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.titulo_viagem.trim()) return;

    setError("");

    try {
      await createTrip(form);
      setTrips(await getTrips());
      setForm({ titulo_viagem: "", status: "Planejamento" });
      setOpen(false);
    } catch (err) {
      setError(err.message || "Erro ao criar viagem.");
    }
  };

  const handleLogout = () => {
    logout();
    navigate({ to: "/auth" });
  };

  const handleDeleteTrip = async (trip) => {
    const confirmed = window.confirm(`Excluir a viagem "${trip.titulo_viagem}"?`);
    if (!confirmed) return;

    setError("");
    setDeletingTripId(trip.id_viagem);

    try {
      await deleteTrip(trip.id_viagem);
      setTrips((current) => current.filter((item) => item.id_viagem !== trip.id_viagem));
    } catch (err) {
      setError(err.message || "Erro ao excluir viagem.");
    } finally {
      setDeletingTripId(null);
    }
  };

  if (!user) return null;

  return (
    <MobileOnlyLayout>
      <Header
        title="Collab Travel"
        subtitle={`Ola, ${String(user.nome_usuario || "usuario").split(" ")[0]}`}
        right={
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-lg border-0 bg-transparent px-2 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[#e5e7eb]/60 hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 md:hidden"
          >
            Sair
          </button>
        }
      />

      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-6 md:px-6 md:py-7 lg:px-8">
        <div className="mb-3.5 flex items-center justify-between gap-3 md:mb-6">
          <h2 className="m-0 text-xl font-bold tracking-[-0.02em] text-[var(--text)] md:text-2xl">
            Suas viagens
          </h2>
          <Button size="sm" onClick={() => setOpen(true)}>
            + Nova
          </Button>
        </div>

        {error && (
          <div className="mb-3 rounded-[10px] bg-[#fef2f2] px-3 py-2.5 text-[13px] text-[#991b1b] md:mb-4">
            {error}
          </div>
        )}

        {loading ? (
          <EmptyState title="Carregando viagens" description="Aguarde enquanto buscamos os dados do backend." />
        ) : trips.length === 0 ? (
          <EmptyState
            title="Nenhuma viagem ainda"
            description="Crie sua primeira viagem para comecar a organizar o grupo."
            action={<Button onClick={() => setOpen(true)}>Nova viagem</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3 xl:gap-5">
            {trips.map((trip) => (
              <TripCard
                key={trip.id_viagem}
                trip={trip}
                onClick={() => navigate({ to: "/viagens/$id", params: { id: String(trip.id_viagem) } })}
                onDelete={handleDeleteTrip}
                deleting={deletingTripId === trip.id_viagem}
              />
            ))}
          </div>
        )}
      </main>

      <Modal open={open} onClose={() => setOpen(false)} title="Nova viagem">
        <form onSubmit={submit}>
          <Input
            label="Titulo da viagem"
            placeholder="Ex: Fim de ano em Floripa"
            value={form.titulo_viagem}
            onChange={(e) => setForm((current) => ({ ...current, titulo_viagem: e.target.value }))}
            required
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm((current) => ({ ...current, status: e.target.value }))}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <div className="mt-2 flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" fullWidth>
              Criar
            </Button>
          </div>
        </form>
      </Modal>
    </MobileOnlyLayout>
  );
}
