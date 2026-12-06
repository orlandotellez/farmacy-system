/* Invoice issuance dialog: pick a completed sale, choose the comprobante type
   and override the client block allowed by the create DTO. */

import { useEffect, useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert, Search } from "lucide-react";
import { ApiError, invoicesApi, salesApi } from "@/lib/api";
import type { Invoice, InvoicePayload, Sale } from "@/lib/api";
import { Button, Input, Modal, Select, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import { shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import styles from "./InvoiceModal.module.css";

const SALE_SEARCH_DEBOUNCE_MS = 250;
const SALE_LIMIT = 20;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INVOICE_TYPE_OPTIONS: SelectOption[] = [
  { value: "simplificada", label: "Simplificada" },
  { value: "fiscal", label: "Fiscal" },
];

type InvoiceTypeOption = "simplificada" | "fiscal";

interface InvoiceFormState {
  sale_id: string;
  invoice_type: InvoiceTypeOption;
  client_name: string;
  client_document: string;
  client_address: string;
  client_phone: string;
  client_email: string;
}

type FieldErrors = Partial<Record<keyof InvoiceFormState, string>>;

const EMPTY_FORM: InvoiceFormState = {
  sale_id: "",
  invoice_type: "simplificada",
  client_name: "",
  client_document: "",
  client_address: "",
  client_phone: "",
  client_email: "",
};

export interface InvoiceModalProps {
  open: boolean;
  onClose(): void;
  onCreated(invoice: Invoice): void;
}

function saleLabel(sale: Sale): string {
  return `#${shortSaleId(sale.id)} · ${formatCurrency(sale.total)} · ${formatDate(sale.created_at)}`;
}

function buildPayload(form: InvoiceFormState): InvoicePayload {
  const payload: InvoicePayload = {
    sale_id: form.sale_id,
    invoice_type: form.invoice_type,
  };

  const name = form.client_name.trim();
  if (name.length > 0) payload.client_name = name;

  const document = form.client_document.trim();
  if (document.length > 0) payload.client_document = document;

  const address = form.client_address.trim();
  if (address.length > 0) payload.client_address = address;

  const phone = form.client_phone.trim();
  if (phone.length > 0) payload.client_phone = phone;

  const email = form.client_email.trim();
  if (email.length > 0) payload.client_email = email;

  return payload;
}

function validate(form: InvoiceFormState): FieldErrors {
  const errors: FieldErrors = {};

  if (form.sale_id.length === 0) {
    errors.sale_id = "Seleccioná la venta que se va a facturar.";
  }

  const email = form.client_email.trim();
  if (email.length > 0 && !EMAIL_PATTERN.test(email)) {
    errors.client_email = "Ingresá un correo válido.";
  }

  return errors;
}

export function InvoiceModal({ open, onClose, onCreated }: InvoiceModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<InvoiceFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saleSearch, setSaleSearch] = useState("");
  const [debouncedSaleSearch, setDebouncedSaleSearch] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY_FORM);
    setErrors({});
    setServerError(null);
    setSaving(false);
    setSaleSearch("");
    setDebouncedSaleSearch("");
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSaleSearch(saleSearch.trim()), SALE_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [saleSearch]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setSalesLoading(true);
    setSalesError(null);

    salesApi
      .list({
        status: "completada",
        search: debouncedSaleSearch.length > 0 ? debouncedSaleSearch : undefined,
        limit: SALE_LIMIT,
      })
      .then((result) => {
        if (!cancelled) setSales(result.data);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setSales([]);
        setSalesError(
          ApiError.isApiError(cause) ? cause.message : "No se pudieron cargar las ventas.",
        );
      })
      .finally(() => {
        if (!cancelled) setSalesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, debouncedSaleSearch]);

  const saleOptions = useMemo<SelectOption[]>(
    () => sales.map((sale) => ({ value: sale.id, label: saleLabel(sale) })),
    [sales],
  );

  function updateText(field: Exclude<keyof InvoiceFormState, "sale_id" | "invoice_type">, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setServerError(null);
  }

  function selectSale(saleId: string) {
    const sale = sales.find((candidate) => candidate.id === saleId);
    setForm((current) => ({
      ...current,
      sale_id: saleId,
      client_name: sale?.client_name ?? current.client_name,
    }));
    setErrors((current) => ({ ...current, sale_id: undefined }));
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setServerError(null);

    try {
      const invoice = await invoicesApi.create(buildPayload(form));
      toast.success("Factura emitida", invoice.number);
      onCreated(invoice);
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo emitir la factura.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Emitir factura"
      subtitle="Elegí una venta completada y el tipo de comprobante a emitir."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Emitir factura
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate>
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Comprobante</h3>
          <div className={styles.grid}>
            <Input
              label="Buscar venta"
              type="search"
              icon={Search}
              autoComplete="off"
              placeholder="Número de venta o cliente…"
              value={saleSearch}
              onChange={(event) => setSaleSearch(event.target.value)}
            />
            <Select
              label="Venta *"
              searchable
              options={saleOptions}
              value={form.sale_id}
              disabled={salesLoading}
              placeholder={salesLoading ? "Cargando ventas…" : "Seleccionar venta"}
              error={errors.sale_id ?? salesError ?? undefined}
              onChange={selectSale}
            />
            <Select
              label="Tipo de comprobante"
              options={INVOICE_TYPE_OPTIONS}
              value={form.invoice_type}
              onChange={(value) => {
                setForm((current) => ({
                  ...current,
                  invoice_type: value === "fiscal" ? "fiscal" : "simplificada",
                }));
                setServerError(null);
              }}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Cliente</h3>
          <div className={styles.grid}>
            <Input
              label="Nombre o razón social"
              autoComplete="off"
              value={form.client_name}
              error={errors.client_name}
              onChange={(event) => updateText("client_name", event.target.value)}
            />
            <Input
              label="Documento"
              autoComplete="off"
              value={form.client_document}
              error={errors.client_document}
              onChange={(event) => updateText("client_document", event.target.value)}
            />
            <Input
              label="Dirección"
              autoComplete="off"
              value={form.client_address}
              error={errors.client_address}
              onChange={(event) => updateText("client_address", event.target.value)}
            />
            <Input
              label="Teléfono"
              type="tel"
              autoComplete="off"
              value={form.client_phone}
              error={errors.client_phone}
              onChange={(event) => updateText("client_phone", event.target.value)}
            />
            <Input
              label="Correo"
              type="email"
              autoComplete="off"
              value={form.client_email}
              error={errors.client_email}
              onChange={(event) => updateText("client_email", event.target.value)}
            />
          </div>
        </section>
      </form>
    </Modal>
  );
}
