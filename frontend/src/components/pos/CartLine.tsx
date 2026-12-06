/* One cart line: medicine identity, unit price, a stock-capped quantity stepper,
   the line total and a remove action. */

import { Minus, Plus, Trash2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { formatCurrency } from "@/lib/utils/format";
import type { PosCartLine } from "./usePosCart";
import styles from "./CartLine.module.css";

export interface CartLineProps {
  line: PosCartLine;
  onIncrement(): void;
  onDecrement(): void;
  onQuantityChange(quantity: number): void;
  onRemove(): void;
}

function describe(line: PosCartLine): string {
  const details = [line.medicine.concentration, line.medicine.presentation].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return details.length > 0 ? details.join(" · ") : "Presentación no registrada";
}

export function CartLine({
  line,
  onIncrement,
  onDecrement,
  onQuantityChange,
  onRemove,
}: CartLineProps) {
  const { medicine, quantity, unitPrice, lineTotal } = line;
  const atMinimum = quantity <= 1;
  const atStockLimit = quantity >= medicine.stock;

  return (
    <div className={styles.line}>
      <div className={styles.info}>
        <p className={styles.name}>{medicine.commercial_name}</p>
        <p className={styles.meta}>
          <span className={styles.unit}>{formatCurrency(unitPrice)} c/u</span>
          <span className={styles.separator} aria-hidden="true">
            ·
          </span>
          <span>{describe(line)}</span>
        </p>
      </div>

      <div className={styles.stepper}>
        <button
          type="button"
          className={styles.step}
          onClick={onDecrement}
          disabled={atMinimum}
          aria-label={`Quitar una unidad de ${medicine.commercial_name}`}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <Input
          className={styles.quantity}
          type="number"
          inputMode="numeric"
          min={1}
          max={Math.max(medicine.stock, 1)}
          value={quantity}
          onChange={(event) => onQuantityChange(Number(event.target.value))}
          aria-label={`Cantidad de ${medicine.commercial_name}`}
        />
        <button
          type="button"
          className={styles.step}
          onClick={onIncrement}
          disabled={atStockLimit}
          aria-label={`Agregar una unidad de ${medicine.commercial_name}`}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>

      <p className={styles.total}>{formatCurrency(lineTotal)}</p>

      <Button
        variant="ghost"
        size="icon"
        icon={Trash2}
        onClick={onRemove}
        className={styles.remove}
        aria-label={`Quitar ${medicine.commercial_name} del carrito`}
      />
    </div>
  );
}
