import Card from "./Card";
import Badge from "./Badge";
import Button from "./Button";
import { Pencil } from "lucide-react";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/formatDate";

export default function ExpenseCard({ expense, onEdit }) {
  return (
    <Card className="h-full p-3.5 md:p-4">
      <div className="flex h-full items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="primary">{expense.categoria_despesa}</Badge>
            <span className="text-xs text-[var(--muted)]">{formatDate(expense.data_despesa)}</span>
          </div>
          <div className="truncate text-[14.5px] font-semibold text-[var(--text)] md:text-[15px]">
            {expense.descricao_despesa}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            Pago por <strong className="text-[var(--text)]">{expense._pagador_nome}</strong> · reg.{" "}
            {expense._registrado_nome}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end justify-between gap-2">
          <div className="whitespace-nowrap text-base font-bold tracking-[-0.01em] text-[var(--text)] md:text-[17px]">
            {formatCurrency(expense.valor_despesa)}
          </div>
          {onEdit ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(expense)}>
              <Pencil size={14} />
              Editar
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
