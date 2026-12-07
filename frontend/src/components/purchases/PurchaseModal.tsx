/* Purchase order dialog: supplier, expected date, notes and an item builder with
   a live total, mapped onto the create-purchase DTO. */

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert, Plus, Trash2 } from "lucide-react";
import { ApiError, purchasesApi, suppliersApi } from "@/lib/api";
import type { PurchaseItemPayload, PurchasePayload, Supplier } from "@/lib/api";
import { Button, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import { MedicinePicker } from "@/components/inventory/MedicinePicker";
import { formatCurrency } from "@/lib/utils/format";
import styles from "./PurchaseModal.module.css";

export interface PurchaseModalProps {
  open: boolean;
  onClose(): void;
  onSaved(): void;
}

interface DraftItem {
  key: string;
  medicineId: string;
  quantity: string;
  unitCost: string;
}

interface DraftErrors {
  medicineId?: string;
  quantity?: string;
  unitCost?: string;
}

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function emptyDraft(key: string): DraftItem {
  return { key, medicineId: "", quantity: "", unitCost: "" };
}

function lineTotal(draft: DraftItem): number {
  const quantity = parseNumber(draft.quantity);
  const unitCost = parseNumber(draft.unitCost);
  if (quantity === null || unitCost === null || quantity <= 0 || unitCost < 0) return 0;
  return quantity * unitCost;
}

function validateDrafts(drafts: DraftItem[]): Record<string, DraftErrors> {
  const errors: Record<string, DraftErrors> = {};
  const used = new Set<string>();

  for (const draft of drafts) {
    const draftErrors: DraftErrors = {};

    if (draft.medicineId.length === 0) {
      draftErrors.medicineId = "Elegí un medicamento.";
    } else if (used.has(draft.medicineId)) {
      draftErrors.medicineId = "Ya agregaste este medicamento en otra línea.";
    } else {
      used.add(draft.medicineId);
    }

    const quantity = parseNumber(draft.quantity);
    if (quantity === null || !Number.isInteger(quantity) || quantity <= 0) {
      draftErrors.quantity = "Ingresá un entero mayor a 0.";
    }

    const unitCost = parseNumber(draft.unitCost);
    if (unitCost === null || unitCost < 0) {
      draftErrors.unitCost = "Ingresá un número mayor o igual a 0.";
    }

    if (Object.keys(draftErrors).length > 0) errors[draft.key] = draftErrors;
  }

  return errors;
}

export function PurchaseModal({ open, onClose, onSaved }: PurchaseModalProps) {
  const formId = useId();
  const toast = useToast();
  const nextKey = useRef(0);

  const [supplierId, setSupplierId] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [drafts, setDrafts] = useState<DraftItem[]>([emptyDraft("draft-0")]);
  const [errors, setErrors] = useState<Record<string, DraftErrors>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  useEffect(() => {
    if (!open) return;
    nextKey.current = 0;
    setSupplierId("");
    setExpectedDate("");
    setNotes("");
    setDrafts([emptyDraft("draft-0")]);
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    suppliersApi
      .list({ limit: 100 })
      .then((result) => {
        if (!cancelled) setSuppliers(result.data);
      })
      .catch(() => {
        if (!cancelled) setSuppliers([]);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const total = useMemo(
    () => drafts.reduce((sum, draft) => sum + lineTotal(draft), 0),
    [drafts],
  );

  function addDraft() {
    nextKey.current += 1;
    setDrafts((current) => [...current, emptyDraft(`draft-${nextKey.current}`)]);
    setServerError(null);
  }

  function removeDraft(key: string) {
    setDrafts((current) => current.filter((draft) => draft.key !== key));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setServerError(null);
  }

  function updateDraft(key: string, patch: Partial<Omit<DraftItem, "key">>) {
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)),
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (drafts.length === 0) {
      setServerError("Agregá al menos un artículo a la orden.");
      return;
    }

    const nextErrors = validateDrafts(drafts);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const items: PurchaseItemPayload[] = drafts.map((draft) => ({
      medicine_id: draft.medicineId,
      quantity: parseNumber(draft.quantity) ?? 0,
      unit_cost: parseNumber(draft.unitCost) ?? 0,
    }));

    const payload: PurchasePayload = { items };
    if (supplierId.length > 0) payload.supplier_id = supplierId;
    if (expectedDate.length > 0) payload.expected_date = expectedDate;
    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 0) payload.notes = trimmedNotes;

    setSaving(true);
    setServerError(null);

    try {
      await purchasesApi.create(payload);
      toast.success("Orden creada", "La orden quedó en borrador y se puede aprobar.");
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo crear la orden.");
    } finally {
      setSaving(false);
    }
  }

  const supplierOptions: SelectOption[] = [
    { value: "", label: "Sin proveedor" },
    ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Nueva orden de compra"
      subtitle="Armá la orden con los artículos y costos pactados con el proveedor."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Guardar orden
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        <div className={styles.grid}>
          <Select
            label="Proveedor"
            options={supplierOptions}
            value={supplierId}
            searchable
            onChange={(value) => {
              setSupplierId(value);
              setServerError(null);
            }}
          />
          <Input
            label="Fecha esperada"
            type="date"
            value={expectedDate}
            onChange={(event) => {
              setExpectedDate(event.target.value);
              setServerError(null);
            }}
          />
        </div>

        <Textarea
          label="Notas"
          rows={2}
          placeholder="Condiciones de pago, referencia o aclaración…"
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            setServerError(null);
          }}
        />

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Artículos</h3>

          {drafts.map((draft, index) => {
            const draftErrors = errors[draft.key];
            return (
              <div key={draft.key} className={styles.itemCard}>
                <div className={styles.itemHeader}>
                  <span className={styles.itemTitle}>Artículo {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar artículo ${index + 1}`}
                    disabled={drafts.length === 1}
                    onClick={() => removeDraft(draft.key)}
                  >
                    <Trash2 size={16} className={styles.removeIcon} aria-hidden="true" />
                  </Button>
                </div>

                <MedicinePicker
                  label="Medicamento *"
                  value={draft.medicineId}
                  error={draftErrors?.medicineId}
                  onChange={(value) => updateDraft(draft.key, { medicineId: value })}
                />

                <div className={styles.itemFields}>
                  <Input
                    label="Cantidad *"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={draft.quantity}
                    error={draftErrors?.quantity}
                    onChange={(event) => updateDraft(draft.key, { quantity: event.target.value })}
                  />
                  <Input
                    label="Costo unitario *"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={draft.unitCost}
                    error={draftErrors?.unitCost}
                    onChange={(event) => updateDraft(draft.key, { unitCost: event.target.value })}
                  />
                  <div className={styles.lineTotal}>
                    <span className={styles.lineTotalLabel}>Subtotal</span>
                    <span className={styles.lineTotalValue}>{formatCurrency(lineTotal(draft))}</span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className={styles.itemsFooter}>
            <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={addDraft}>
              Agregar artículo
            </Button>
            <div className={styles.total}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalValue}>{formatCurrency(total)}</span>
            </div>
          </div>
        </section>
      </form>
    </Modal>
  );
}
