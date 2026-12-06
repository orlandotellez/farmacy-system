/* Point of sale screen: barcode search, the cart under review and the sticky
   checkout summary column that registers the sale. */

import { useCallback, useState } from "react";
import { CircleCheck, ScanLine, Trash2 } from "lucide-react";
import { CartLine } from "@/components/pos/CartLine";
import { SaleSearch } from "@/components/pos/SaleSearch";
import { SaleSummary, paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { usePosCart } from "@/components/pos/usePosCart";
import { Badge, Button, ConfirmDialog, EmptyState, PageTitle } from "@/components/ui";
import type { Sale } from "@/lib/api";
import { formatCurrency } from "@/lib/utils/format";
import styles from "./Pos.module.css";

function describeShift(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "turno matutino";
  if (hour < 19) return "turno vespertino";
  return "turno nocturno";
}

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
      <PageTitle
        eyebrow="Operación"
        title="Punto de venta"
        subtitle={`Cobro y dispensación del ${describeShift()}.`}
      />

      <div className={styles.layout}>
        <div className={styles.work}>
          {lastSale ? (
            <section className={styles.result} role="status" aria-live="polite">
              <span className={styles.resultIcon} aria-hidden="true">
                <CircleCheck size={18} />
              </span>
              <div className={styles.resultText}>
                <p className={styles.resultTitle}>Venta #{shortSaleId(lastSale.id)} registrada</p>
                <p className={styles.resultMeta}>
                  <span className={styles.resultAmount}>{formatCurrency(lastSale.total)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{paymentMethodLabel(lastSale.payment_method)}</span>
                  {changeGiven !== null ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Cambio {formatCurrency(changeGiven)}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <Button variant="secondary" size="md" onClick={dismissResult}>
                Nueva venta
              </Button>
            </section>
          ) : null}

          <SaleSearch key={searchKey} onAdd={add} />

          <section className={styles.cartPanel} aria-label="Carrito de la venta">
            <header className={styles.cartHeader}>
              <div className={styles.cartTitle}>
                <h2 className={styles.cartHeading}>Carrito</h2>
                <Badge tone={cart.itemCount > 0 ? "primary" : "neutral"}>
                  {itemCountLabel(cart.itemCount)}
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                onClick={() => setClearOpen(true)}
                disabled={cart.lines.length === 0}
              >
                Vaciar
              </Button>
            </header>

            {cart.lines.length === 0 ? (
              <div className={styles.cartEmpty}>
                <EmptyState
                  icon={ScanLine}
                  title="El carrito está vacío"
                  message="Escaneá el código de barras o buscá el medicamento por nombre para empezar la venta."
                />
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
          </section>
        </div>

        <aside className={styles.summary}>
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
      </div>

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
