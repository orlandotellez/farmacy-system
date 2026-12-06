/* Checkout column for the point of sale: client and prescription selection,
   payment capture, totals and the sale submission. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ApiError, clientsApi, prescriptionsApi, salesApi } from "@/lib/api";
import type { Client, PaymentMethod, Prescription, Sale, SaleItemPayload } from "@/lib/api";
import { Badge, Button, Input, Select, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import { cx } from "@/lib/utils/cx";
import { formatCurrency } from "@/lib/utils/format";
import type { UsePosCartResult } from "./usePosCart";
import styles from "./SaleSummary.module.css";

export interface SaleSummaryProps {
  cart: UsePosCartResult;
  clientId: string | null;
  onClientChange(clientId: string | null): void;
  prescriptionId: string | null;
  onPrescriptionChange(prescriptionId: string | null): void;
  onSubmitted(sale: Sale): void;
  onDismissResult(): void;
  lastSale: Sale | null;
}

const CONSUMER_FINAL_VALUE = "";
const CLIENT_LIMIT = 100;
const PRESCRIPTION_LIMIT = 50;

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "efectivo", label: "Efectivo" },
  { value: "tarjeta_debito", label: "Tarjeta de débito" },
  { value: "tarjeta_credito", label: "Tarjeta de crédito" },
  { value: "transferencia", label: "Transferencia" },
  { value: "pago_movil", label: "Pago móvil" },
  { value: "mixto", label: "Mixto" },
];

export const PAYMENT_METHOD_OPTIONS: SelectOption[] = PAYMENT_METHODS.map(({ value, label }) => ({
  value,
  label,
}));

export function paymentMethodLabel(method: PaymentMethod): string {
  const match = PAYMENT_METHODS.find((candidate) => candidate.value === method);
  return match ? match.label : method;
}

export function shortSaleId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function toPaymentMethod(value: string): PaymentMethod {
  const match = PAYMENT_METHODS.find((candidate) => candidate.value === value);
  return match ? match.value : "efectivo";
}

function toAmount(value: string): number {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function clientLabel(client: Client): string {
  return client.document_number
    ? `${client.full_name} · ${client.document_number}`
    : client.full_name;
}

function prescriptionLabel(prescription: Prescription): string {
  return `${prescription.number} · ${prescription.client_name ?? "Sin cliente"}`;
}

export function SaleSummary({
  cart,
  clientId,
  onClientChange,
  prescriptionId,
  onPrescriptionChange,
  onSubmitted,
  onDismissResult,
  lastSale,
}: SaleSummaryProps) {
  const toast = useToast();
  const submitGuard = useRef(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientsError, setClientsError] = useState<string | null>(null);
  const [clientsReload, setClientsReload] = useState(0);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [prescriptionsError, setPrescriptionsError] = useState<string | null>(null);
  const [prescriptionsReload, setPrescriptionsReload] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [amountReceived, setAmountReceived] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setClientsLoading(true);
    setClientsError(null);

    clientsApi
      .list({ limit: CLIENT_LIMIT })
      .then((page) => {
        if (!cancelled) setClients(page.data);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setClients([]);
        setClientsError(
          ApiError.isApiError(cause) ? cause.message : "No se pudo cargar la lista de clientes.",
        );
      })
      .finally(() => {
        if (!cancelled) setClientsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clientsReload]);

  const requiresPrescription = cart.requiresPrescription;

  useEffect(() => {
    if (!requiresPrescription) {
      setPrescriptions([]);
      setPrescriptionsLoading(false);
      setPrescriptionsError(null);
      return;
    }

    let cancelled = false;
    setPrescriptionsLoading(true);
    setPrescriptionsError(null);

    prescriptionsApi
      .list({ status: "pendiente", limit: PRESCRIPTION_LIMIT })
      .then((page) => {
        if (!cancelled) setPrescriptions(page.data);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setPrescriptions([]);
        setPrescriptionsError(
          ApiError.isApiError(cause) ? cause.message : "No se pudieron cargar las recetas pendientes.",
        );
      })
      .finally(() => {
        if (!cancelled) setPrescriptionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requiresPrescription, prescriptionsReload]);

  useEffect(() => {
    if (!requiresPrescription && prescriptionId !== null) onPrescriptionChange(null);
  }, [requiresPrescription, prescriptionId, onPrescriptionChange]);

  const clientOptions = useMemo<SelectOption[]>(
    () => [
      { value: CONSUMER_FINAL_VALUE, label: "Consumidor final" },
      ...clients.map((client) => ({ value: client.id, label: clientLabel(client) })),
    ],
    [clients],
  );

  const prescriptionOptions = useMemo<SelectOption[]>(
    () => prescriptions.map((prescription) => ({ value: prescription.id, label: prescriptionLabel(prescription) })),
    [prescriptions],
  );

  const isCash = paymentMethod === "efectivo";
  const received = isCash ? roundMoney(toAmount(amountReceived)) : cart.total;
  const missingCash = roundMoney(Math.max(cart.total - received, 0));
  const change = roundMoney(Math.max(received - cart.total, 0));
  const prescriptionMissing = requiresPrescription && prescriptionId === null;
  const emptyCart = cart.lines.length === 0;

  let reason: string | null = null;
  if (emptyCart) {
    reason = "Agregá al menos un medicamento al carrito para cobrar.";
  } else if (prescriptionMissing) {
    reason = "El carrito incluye medicamentos con receta: seleccioná la receta que autoriza la venta.";
  } else if (isCash && missingCash > 0) {
    reason =
      received === 0
        ? "Ingresá el efectivo recibido para calcular el cambio."
        : `Faltan ${formatCurrency(missingCash)} de efectivo recibido.`;
  }

  const blocked = emptyCart || prescriptionMissing || submitting || (isCash && missingCash > 0);

  const submit = useCallback(async () => {
    if (submitGuard.current) return;
    if (cart.lines.length === 0 || prescriptionMissing) return;
    if (isCash && missingCash > 0) return;

    const items: SaleItemPayload[] = cart.lines.map((line) => ({
      medicine_id: line.medicine.id,
      quantity: line.quantity,
      unit_price: line.unitPrice,
    }));

    submitGuard.current = true;
    setSubmitting(true);

    try {
      const sale = await salesApi.create({
        items,
        payment_method: paymentMethod,
        amount_received: isCash ? received : undefined,
        client_id: clientId ?? undefined,
        prescription_id: prescriptionId ?? undefined,
      });
      setAmountReceived("");
      onSubmitted(sale);
    } catch (cause) {
      toast.error(
        "No se pudo registrar la venta",
        ApiError.isApiError(cause) ? cause.message : "Revisá la conexión e intentá de nuevo.",
      );
    } finally {
      submitGuard.current = false;
      setSubmitting(false);
    }
  }, [
    cart.lines,
    clientId,
    isCash,
    missingCash,
    onSubmitted,
    paymentMethod,
    prescriptionId,
    prescriptionMissing,
    received,
    toast,
  ]);

  return (
    <section className={styles.summary} aria-label="Cobro de la venta">
      <header className={styles.header}>
        <h2 className={styles.heading}>Cobro</h2>
        {requiresPrescription ? <Badge tone="rx">Receta</Badge> : null}
      </header>

      <div className={styles.fields}>
        <Select
          label="Cliente"
          searchable
          value={clientId ?? CONSUMER_FINAL_VALUE}
          onChange={(value) => onClientChange(value === CONSUMER_FINAL_VALUE ? null : value)}
          options={clientOptions}
          disabled={clientsLoading}
          placeholder={clientsLoading ? "Cargando clientes…" : "Consumidor final"}
          error={clientsError ?? undefined}
        />

        {requiresPrescription ? (
          <Select
            label="Receta"
            value={prescriptionId ?? ""}
            onChange={(value) => onPrescriptionChange(value === "" ? null : value)}
            options={prescriptionOptions}
            disabled={prescriptionsLoading}
            placeholder={prescriptionsLoading ? "Cargando recetas…" : "Seleccionar receta pendiente"}
            error={prescriptionsError ?? undefined}
          />
        ) : null}
      </div>

      {clientsError ? (
        <Button variant="ghost" size="sm" onClick={() => setClientsReload((token) => token + 1)}>
          Reintentar clientes
        </Button>
      ) : null}

      {prescriptionsError ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPrescriptionsReload((token) => token + 1)}
        >
          Reintentar recetas
        </Button>
      ) : null}

      <div className={styles.totals}>
        <div className={styles.row}>
          <span>Subtotal</span>
          <span className={styles.rowValue}>{formatCurrency(cart.subtotal)}</span>
        </div>
        <div className={styles.totalRow}>
          <span className={styles.totalLabel}>Total</span>
          <span className={styles.totalValue}>{formatCurrency(cart.total)}</span>
        </div>
      </div>

      <div className={styles.fields}>
        <Select
          label="Método de pago"
          value={paymentMethod}
          onChange={(value) => setPaymentMethod(toPaymentMethod(value))}
          options={PAYMENT_METHOD_OPTIONS}
        />

        {isCash ? (
          <>
            <Input
              label="Efectivo recibido"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder={formatCurrency(cart.total)}
              value={amountReceived}
              onChange={(event) => setAmountReceived(event.target.value)}
            />
            <div className={cx(styles.change, missingCash > 0 && styles.changeShort)}>
              <span>{missingCash > 0 ? "Falta" : "Cambio"}</span>
              <span className={styles.changeValue}>
                {formatCurrency(missingCash > 0 ? missingCash : change)}
              </span>
            </div>
          </>
        ) : null}
      </div>

      {!lastSale && reason ? (
        <p className={styles.reason} role="status">
          {reason}
        </p>
      ) : null}

      {lastSale ? (
        <Button variant="secondary" size="lg" fullWidth icon={RotateCcw} onClick={onDismissResult}>
          Nueva venta
        </Button>
      ) : (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={blocked}
          onClick={() => void submit()}
        >
          Cobrar {formatCurrency(cart.total)}
        </Button>
      )}
    </section>
  );
}
