/* Point of sale screen: one surface split by a single divider, with the scan
   field and cart scrolling on the left and the checkout column on the right. */

import { useCallback, useState } from "react";
import { CircleCheck, ScanLine } from "lucide-react";
import { CartLine } from "@/components/pos/CartLine";
import { SaleSearch } from "@/components/pos/SaleSearch";
import { SaleSummary, paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { usePosCart } from "@/components/pos/usePosCart";
import { Button, ConfirmDialog } from "@/components/ui";
import type { Sale } from "@/lib/api";
import { formatCurrency } from "@/lib/utils/format";
import styles from "./Pos.module.css";

function itemCountLabel(count: number): string {
  return count === 1 ? "1 ítem" : `${count} ítems`;
}

export function Pos() {
  const cart = usePosCart();
  const [clientId, setClientId] = useState<string | null>(null);
  const [prescriptionId, setPrescriptionId] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [searchKey, setSearchKey] = useState(0);

  const { add, increment, decrement, setQuantity, remove, clear } = cart;

  const handleSubmitted = useCallback(
    (sale: Sale) => {
      setLastSale(sale);
      setClientId(null);
      setPrescriptionId(null);
      clear();
    },
    [clear],
  );

  const dismissResult = useCallback(() => {
    setLastSale(null);
    setSearchKey((key) => key + 1);
  }, []);

  const confirmClear = useCallback(() => {
    clear();
    setPrescriptionId(null);
    setClearOpen(false);
  }, [clear]);

  const changeGiven = lastSale?.change_given ?? null;

  return (
    <div className={styles.page}>
      <div className={styles.leftPanel}>
        {lastSale ? (
          <div className={styles.result} role="status" aria-live="polite">
            <CircleCheck className={styles.resultIcon} size={16} aria-hidden="true" />
            <p className={styles.resultText}>
              <span className={styles.resultTitle}>
                Venta #{shortSaleId(lastSale.id)} registrada
              </span>
              <span className={styles.resultMeta}>
                {formatCurrency(lastSale.total)} · {paymentMethodLabel(lastSale.payment_method)}
                {changeGiven !== null ? ` · Cambio ${formatCurrency(changeGiven)}` : ""}
              </span>
            </p>
            <Button variant="ghost" size="sm" onClick={dismissResult}>
              Nueva venta
            </Button>
          </div>
        ) : null}

        <div className={styles.searchArea}>
          <SaleSearch key={searchKey} onAdd={add} />
        </div>

        <div className={styles.cartArea} aria-label="Carrito de la venta">
          <div className={styles.cartBar}>
            <span className={styles.cartCount}>{itemCountLabel(cart.itemCount)}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setClearOpen(true)}
              disabled={cart.lines.length === 0}
            >
              Vaciar
            </Button>
          </div>

          {cart.lines.length === 0 ? (
            <div className={styles.cartEmpty}>
              <ScanLine size={22} aria-hidden="true" />
              <p>Escanea un producto</p>
            </div>
          ) : (
            <div className={styles.cartList}>
              {cart.lines.map((line) => (
                <CartLine
                  key={line.medicine.id}
                  line={line}
                  onIncrement={() => increment(line.medicine.id)}
                  onDecrement={() => decrement(line.medicine.id)}
                  onQuantityChange={(quantity) => setQuantity(line.medicine.id, quantity)}
                  onRemove={() => remove(line.medicine.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className={styles.summaryPanel}>
        <SaleSummary
          cart={cart}
          clientId={clientId}
          onClientChange={setClientId}
          prescriptionId={prescriptionId}
          onPrescriptionChange={setPrescriptionId}
          onSubmitted={handleSubmitted}
          onDismissResult={dismissResult}
          lastSale={lastSale}
        />
      </aside>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={confirmClear}
        title="¿Vaciar el carrito?"
        message="Se quitarán todos los medicamentos del carrito. Esta acción no se puede deshacer."
        confirmLabel="Vaciar carrito"
        tone="danger"
      />
    </div>
  );
}
