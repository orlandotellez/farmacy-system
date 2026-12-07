/* Medicine create/edit dialog: grouped form sections, client-side validation and
   payload mapping against the medicines API. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, categoriesApi, medicinesApi, suppliersApi } from "@/lib/api";
import type { CategorySimple, Medicine, MedicinePayload, Supplier, UnitType } from "@/lib/api";
import { Button, Input, Modal, Select, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import styles from "./MedicineModal.module.css";

export interface MedicineModalProps {
  open: boolean;
  medicine: Medicine | null;
  onClose(): void;
  onSaved(): void;
}

interface MedicineFormState {
  commercial_name: string;
  generic_name: string;
  active_ingredient: string;
  concentration: string;
  presentation: string;
  pharmaceutical_form: string;
  laboratory: string;
  barcode: string;
  internal_code: string;
  category_id: string;
  supplier_id: string;
  unit_type: string;
  unit_quantity: string;
  purchase_price: string;
  sale_price: string;
  stock: string;
  low_stock_threshold: string;
  requires_prescription: boolean;
  is_controlled: boolean;
  active: boolean;
}

type TextField =
  | "commercial_name"
  | "generic_name"
  | "active_ingredient"
  | "concentration"
  | "presentation"
  | "pharmaceutical_form"
  | "laboratory"
  | "barcode"
  | "internal_code"
  | "unit_quantity"
  | "purchase_price"
  | "sale_price"
  | "stock"
  | "low_stock_threshold";

type FlagField = "requires_prescription" | "is_controlled" | "active";

type FieldErrors = Partial<Record<keyof MedicineFormState, string>>;

const UNIT_TYPES: UnitType[] = [
  "unidad",
  "paquete",
  "caja",
  "frasco",
  "tubo",
  "sobre",
  "blister",
  "ampolleta",
  "gotero",
  "aerosol",
  "crema",
  "jarabe",
  "tableta",
  "capsula",
  "botella",
  "bolsa",
];

const UNIT_TYPE_OPTIONS: SelectOption[] = [
  { value: "", label: "Sin especificar" },
  ...UNIT_TYPES.map((unit) => ({ value: unit, label: unit.charAt(0).toUpperCase() + unit.slice(1) })),
];

const TEXT_PAYLOAD_FIELDS = [
  "generic_name",
  "active_ingredient",
  "concentration",
  "presentation",
  "pharmaceutical_form",
  "laboratory",
  "barcode",
  "internal_code",
] as const;

const EMPTY_FORM: MedicineFormState = {
  commercial_name: "",
  generic_name: "",
  active_ingredient: "",
  concentration: "",
  presentation: "",
  pharmaceutical_form: "",
  laboratory: "",
  barcode: "",
  internal_code: "",
  category_id: "",
  supplier_id: "",
  unit_type: "",
  unit_quantity: "",
  purchase_price: "",
  sale_price: "",
  stock: "0",
  low_stock_threshold: "0",
  requires_prescription: false,
  is_controlled: false,
  active: true,
};

function text(value: string | undefined): string {
  return value ?? "";
}

function numberText(value: number | undefined): string {
  return value === undefined ? "" : String(value);
}

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function isNonNegativeInteger(value: string): boolean {
  const parsed = parseNumber(value);
  return parsed !== null && Number.isInteger(parsed) && parsed >= 0;
}

function formFromMedicine(medicine: Medicine): MedicineFormState {
  return {
    commercial_name: medicine.commercial_name,
    generic_name: text(medicine.generic_name),
    active_ingredient: text(medicine.active_ingredient),
    concentration: text(medicine.concentration),
    presentation: text(medicine.presentation),
    pharmaceutical_form: text(medicine.pharmaceutical_form),
    laboratory: text(medicine.laboratory),
    barcode: text(medicine.barcode),
    internal_code: text(medicine.internal_code),
    category_id: text(medicine.category_id),
    supplier_id: text(medicine.supplier_id),
    unit_type: text(medicine.unit_type),
    unit_quantity: numberText(medicine.unit_quantity),
    purchase_price: numberText(medicine.purchase_price),
    sale_price: numberText(medicine.sale_price),
    stock: numberText(medicine.stock),
    low_stock_threshold: numberText(medicine.low_stock_threshold),
    requires_prescription: medicine.requires_prescription,
    is_controlled: medicine.is_controlled,
    active: medicine.active,
  };
}

function validate(form: MedicineFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.commercial_name.trim();

  if (name.length === 0) {
    errors.commercial_name = "Ingresá el nombre comercial del medicamento.";
  } else if (name.length < 2) {
    errors.commercial_name = "El nombre comercial debe tener al menos 2 caracteres.";
  }

  const salePrice = parseNumber(form.sale_price);
  if (form.sale_price.trim().length === 0) {
    errors.sale_price = "Ingresá el precio de venta.";
  } else if (salePrice === null || salePrice < 0) {
    errors.sale_price = "El precio de venta debe ser un número mayor o igual a 0.";
  }

  if (form.purchase_price.trim().length > 0) {
    const purchasePrice = parseNumber(form.purchase_price);
    if (purchasePrice === null || purchasePrice < 0) {
      errors.purchase_price = "El precio de compra debe ser un número mayor o igual a 0.";
    }
  }

  if (!isNonNegativeInteger(form.stock)) {
    errors.stock = "El stock debe ser un número entero mayor o igual a 0.";
  }

  if (!isNonNegativeInteger(form.low_stock_threshold)) {
    errors.low_stock_threshold = "El umbral debe ser un número entero mayor o igual a 0.";
  }

  if (form.unit_quantity.trim().length > 0 && !isNonNegativeInteger(form.unit_quantity)) {
    errors.unit_quantity = "La cantidad por unidad debe ser un número entero mayor o igual a 0.";
  }

  return errors;
}

function buildPayload(form: MedicineFormState): MedicinePayload {
  const payload: MedicinePayload = {
    commercial_name: form.commercial_name.trim(),
    sale_price: parseNumber(form.sale_price) ?? 0,
    stock: parseNumber(form.stock) ?? 0,
    low_stock_threshold: parseNumber(form.low_stock_threshold) ?? 0,
    requires_prescription: form.requires_prescription,
    is_controlled: form.is_controlled,
    active: form.active,
  };

  for (const field of TEXT_PAYLOAD_FIELDS) {
    const value = form[field].trim();
    if (value.length > 0) payload[field] = value;
  }

  const purchasePrice = parseNumber(form.purchase_price);
  if (purchasePrice !== null) payload.purchase_price = purchasePrice;

  const unitQuantity = parseNumber(form.unit_quantity);
  if (unitQuantity !== null) payload.unit_quantity = unitQuantity;

  payload.category_id = form.category_id.length > 0 ? form.category_id : null;
  payload.supplier_id = form.supplier_id.length > 0 ? form.supplier_id : null;
  payload.unit_type = UNIT_TYPES.find((unit) => unit === form.unit_type) ?? null;

  return payload;
}

export function MedicineModal({ open, medicine, onClose, onSaved }: MedicineModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<MedicineFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  useEffect(() => {
    if (!open) return;
    setForm(medicine ? formFromMedicine(medicine) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, medicine]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    categoriesApi
      .listSimple()
      .then((list) => {
        if (!cancelled) setCategories(list);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });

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

  function updateText(field: TextField, value: string) {
    setForm((current) => {
      const next = { ...current };
      next[field] = value;
      return next;
    });
    setErrors((current) => {
      const next = { ...current };
      next[field] = undefined;
      return next;
    });
    setServerError(null);
  }

  function updateFlag(field: FlagField, value: boolean) {
    setForm((current) => {
      const next = { ...current };
      next[field] = value;
      return next;
    });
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
      const payload = buildPayload(form);
      if (medicine) await medicinesApi.update(medicine.id, payload);
      else await medicinesApi.create(payload);

      toast.success(
        medicine ? "Medicamento actualizado" : "Medicamento creado",
        form.commercial_name.trim(),
      );
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo guardar el medicamento.",
      );
    } finally {
      setSaving(false);
    }
  }

  const categoryOptions: SelectOption[] = [
    { value: "", label: "Sin categoría" },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];

  const supplierOptions: SelectOption[] = [
    { value: "", label: "Sin proveedor" },
    ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={medicine ? "Editar medicamento" : "Nuevo medicamento"}
      subtitle={
        medicine
          ? "Actualizá los datos del medicamento y guardá los cambios."
          : "Completá la ficha del medicamento para sumarlo al catálogo."
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Guardar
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
          <h3 className={styles.sectionTitle}>Identificación</h3>
          <div className={styles.grid}>
            <Input
              label="Nombre comercial *"
              value={form.commercial_name}
              error={errors.commercial_name}
              autoComplete="off"
              onChange={(event) => updateText("commercial_name", event.target.value)}
            />
            <Input
              label="Nombre genérico"
              value={form.generic_name}
              error={errors.generic_name}
              autoComplete="off"
              onChange={(event) => updateText("generic_name", event.target.value)}
            />
            <Input
              label="Principio activo"
              value={form.active_ingredient}
              error={errors.active_ingredient}
              autoComplete="off"
              onChange={(event) => updateText("active_ingredient", event.target.value)}
            />
            <Input
              label="Concentración"
              value={form.concentration}
              error={errors.concentration}
              autoComplete="off"
              placeholder="500 mg"
              onChange={(event) => updateText("concentration", event.target.value)}
            />
            <Input
              label="Presentación"
              value={form.presentation}
              error={errors.presentation}
              autoComplete="off"
              placeholder="Caja con 20 tabletas"
              onChange={(event) => updateText("presentation", event.target.value)}
            />
            <Input
              label="Forma farmacéutica"
              value={form.pharmaceutical_form}
              error={errors.pharmaceutical_form}
              autoComplete="off"
              placeholder="Tableta"
              onChange={(event) => updateText("pharmaceutical_form", event.target.value)}
            />
            <Input
              label="Laboratorio"
              value={form.laboratory}
              error={errors.laboratory}
              autoComplete="off"
              onChange={(event) => updateText("laboratory", event.target.value)}
            />
            <Input
              label="Código de barras"
              value={form.barcode}
              error={errors.barcode}
              autoComplete="off"
              onChange={(event) => updateText("barcode", event.target.value)}
            />
            <Input
              label="Código interno"
              value={form.internal_code}
              error={errors.internal_code}
              autoComplete="off"
              onChange={(event) => updateText("internal_code", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Clasificación</h3>
          <div className={styles.grid}>
            <Select
              label="Categoría"
              options={categoryOptions}
              value={form.category_id}
              onChange={(value) => {
                setForm((current) => ({ ...current, category_id: value }));
                setServerError(null);
              }}
            />
            <Select
              label="Proveedor"
              options={supplierOptions}
              value={form.supplier_id}
              searchable
              onChange={(value) => {
                setForm((current) => ({ ...current, supplier_id: value }));
                setServerError(null);
              }}
            />
            <Select
              label="Tipo de unidad"
              options={UNIT_TYPE_OPTIONS}
              value={form.unit_type}
              onChange={(value) => {
                setForm((current) => ({ ...current, unit_type: value }));
                setServerError(null);
              }}
            />
            <Input
              label="Cantidad por unidad"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.unit_quantity}
              error={errors.unit_quantity}
              onChange={(event) => updateText("unit_quantity", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Precios y stock</h3>
          <div className={styles.grid}>
            <Input
              label="Precio de compra"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={form.purchase_price}
              error={errors.purchase_price}
              onChange={(event) => updateText("purchase_price", event.target.value)}
            />
            <Input
              label="Precio de venta *"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={form.sale_price}
              error={errors.sale_price}
              onChange={(event) => updateText("sale_price", event.target.value)}
            />
            <Input
              label="Stock"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.stock}
              error={errors.stock}
              onChange={(event) => updateText("stock", event.target.value)}
            />
            <Input
              label="Umbral de stock bajo"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.low_stock_threshold}
              error={errors.low_stock_threshold}
              onChange={(event) => updateText("low_stock_threshold", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Indicadores</h3>
          <div className={styles.checkboxes}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.requires_prescription}
                onChange={(event) => updateFlag("requires_prescription", event.target.checked)}
              />
              <span>Requiere receta</span>
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.is_controlled}
                onChange={(event) => updateFlag("is_controlled", event.target.checked)}
              />
              <span>Medicamento controlado</span>
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => updateFlag("active", event.target.checked)}
              />
              <span>Activo en el catálogo</span>
            </label>
          </div>
        </section>
      </form>
    </Modal>
  );
}
