import Card from "./Card";
import Badge from "./Badge";
import Button from "./Button";
import { formatCurrency } from "@/utils/formatCurrency";
import { Trash2 } from "lucide-react";

export default function TripCard({ trip, onClick, onDelete, deleting }) {
  return (
    <Card onClick={onClick} interactive className="flex h-full flex-col justify-between md:p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="m-0 min-w-0 flex-1 break-words text-base font-semibold tracking-[-0.01em] text-[var(--text)] md:text-[17px]">
            {trip.titulo_viagem}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <Badge status={trip.status} />
            {onDelete ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Excluir viagem ${trip.titulo_viagem}`}
                disabled={deleting}
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete(trip);
                }}
                className="hover:enabled:bg-[#fee2e2]"
                style={{
                  minHeight: 32,
                  width: 32,
                  padding: 0,
                  borderRadius: 10,
                  color: "#b91c1c",
                }}
              >
                <Trash2 size={16} />
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-3.5 flex gap-5 text-[12.5px] text-[var(--muted)]">
          <Stat label="Participantes" value={trip._participantesCount} />
          <Stat label="Votações" value={trip._votacoesCount} />
        </div>
      </div>

      <div className="mt-3.5 flex items-baseline justify-between border-t border-dashed border-[var(--border)] pt-3">
        <span className="text-xs text-[var(--muted)]">Total de despesas</span>
        <strong className="text-base tracking-[-0.01em] text-[var(--text)] md:text-[17px]">
          {formatCurrency(trip._despesasTotal)}
        </strong>
      </div>
    </Card>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="text-[15px] font-semibold text-[var(--text)]">{value ?? "—"}</div>
      <div>{label}</div>
    </div>
  );
}
