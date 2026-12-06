/* Prescription dialog for creating and editing a prescription: patient, doctor
   and dates plus a medicine item builder mapped onto the payload contract. */

import { useEffect, useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert, Plus, Search, Trash2 } from "lucide-react";
import { ApiError, clientsApi, medicinesApi, prescriptionsApi } from "@/lib/api";
import type { Client, Medicine, Prescription, PrescriptionPayload } from "@/lib/api";
import { Button, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import styles from "./PrescriptionModal.module.css";

export interface PrescriptionModalProps {
  open: boolean;
  prescription?: Prescription | null;
  onClose(): void;
  onSaved(): void;
}

interface PrescriptionFormState {
  number: string;
  client_id: string;
  doctor_name: string;
  medical_center: string;
  issue_date: string;
  expiry_date: string;
  notes: string;
}

interface ItemDraft {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
}

type TextField = keyof PrescriptionFormState;

type FieldErrors = Partial<Record<keyof PrescriptionFormState | "items", string>>;

const SEARCH_DEBOUNCE_MS = 250;
const MEDICINE_LIMIT = 20;

const EMPTY_FORM: PrescriptionFormState = {
  number: "",
  client_id: "",
  doctor_name: "",
  medical_center: "",
  issue_date: "",
  expiry_date: "",
  notes: "",
};

function describeMedicine(medicine: Medicine): string {
  const concentration = medicine.concentration?.trim();
  return concentration ? `${medicine.commercial_name} · ${concentration}` : medicine.commercial_name;
}

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

function formFromPrescription(prescription: Prescription): PrescriptionFormState {
  return {
    number: prescription.number,
    client_id: prescription.client_id ?? "",
    doctor_name: prescription.doctor_name ?? "",
    medical_center: prescription.medical_center ?? "",
    issue_date: toDateInput(prescription.issue_date),
    expiry_date: toDateInput(prescription.expiry_date),
    notes: prescription.notes ?? "",
  };
}

function itemsFromPrescription(prescription: Prescription): ItemDraft[] {
  return prescription.items.map((item) => ({
    medicine_id: item.medicine_id,
    medicine_name: item.medicine_name,
    quantity: item.quantity,
  }));
}

function validate(form: PrescriptionFormState, items: ItemDraft[]): FieldErrors {
  const errors: FieldErrors = {};

  if (form.number.trim().length === 0) {
    errors.number = "Ingresá el número de la receta.";
  }

  if (form.doctor_name.trim().length === 0) {
    errors.doctor_name = "Ingresá el nombre del médico que prescribe.";
  }

  if (form.issue_date.length === 0) {
    errors.issue_date = "Seleccioná la fecha de emisión.";
  }

  if (
    form.expiry_date.length > 0 &&
    form.issue_date.length > 0 &&
    form.expiry_date < form.issue_date
  ) {
    errors.expiry_date = "El vencimiento no puede ser anterior a la emisión.";
  }

  if (items.length === 0) {
    errors.items = "Agregá al menos un medicamento a la receta.";
  }

  return errors;
}

function buildPayload(form: PrescriptionFormState, items: ItemDraft[]): PrescriptionPayload {
  const payload: PrescriptionPayload = {
    number: form.number.trim(),
    issue_date: form.issue_date,
    client_id: form.client_id.length > 0 ? form.client_id : null,
    items: items.map((item) => ({ medicine_id: item.medicine_id, quantity: item.quantity })),
  };

  const doctorName = form.doctor_name.trim();
  if (doctorName.length > 0) payload.doctor_name = doctorName;

  const medicalCenter = form.medical_center.trim();
  if (medicalCenter.length > 0) payload.medical_center = medicalCenter;

  if (form.expiry_date.length > 0) payload.expiry_date = form.expiry_date;

  const notes = form.notes.trim();
  if (notes.length > 0) payload.notes = notes;

  return payload;
}

export function PrescriptionModal({ open, prescription = null, onClose, onSaved }: PrescriptionModalProps) {
  const formId = useId();
  const toast = useToast();
  const editing = prescription !== null;

  const [form, setForm] = useState<PrescriptionFormState>(EMPTY_FORM);
  const [items, setItems] = useState<ItemDraft[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [clients, setClients] = useState<Client[]>([]);
  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [quantityText, setQuantityText] = useState("1");
  const [quantityError, setQuantityError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    setForm(prescription ? formFromPrescription(prescription) : { ...EMPTY_FORM });
    setItems(prescription ? itemsFromPrescription(prescription) : []);
    setErrors({});
    setServerError(null);
    setSaving(false);
    setMedicineSearch("");
    setSelectedMedicine(null);
    setQuantityText("1");
    setQuantityError(undefined);
  }, [open, prescription]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    clientsApi
      .list({ limit: 100 })
      .then((result) => {
        if (!cancelled) setClients(result.data);
      })
      .catch(() => {
        if (!cancelled) setClients([]);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const term = medicineSearch.trim();

    const timer = window.setTimeout(() => {
      medicinesApi
        .list({ search: term.length > 0 ? term : undefined, limit: MEDICINE_LIMIT })
        .then((result) => {
          if (!cancelled) setMedicines(result.data);
        })
        .catch(() => {
          if (!cancelled) setMedicines([]);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, medicineSearch]);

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

  function addItem() {
    if (!selectedMedicine) return;

    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 1) {
      setQuantityError("La cantidad debe ser un número entero mayor o igual a 1.");
      return;
    }

    setQuantityError(undefined);
    setItems((current) => {
      const existing = current.find((item) => item.medicine_id === selectedMedicine.id);
      if (existing) {
        return current.map((item) =>
          item.medicine_id === selectedMedicine.id
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }
      return [
        ...current,
        {
          medicine_id: selectedMedicine.id,
          medicine_name: describeMedicine(selectedMedicine),
          quantity,
        },
      ];
    });
    setErrors((current) => ({ ...current, items: undefined }));
    setSelectedMedicine(null);
    setQuantityText("1");
  }

  function removeItem(medicineId: string) {
    setItems((current) => current.filter((item) => item.medicine_id !== medicineId));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form, items);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setServerError(null);

    try {
      if (prescription) {
        await prescriptionsApi.update(prescription.id, buildPayload(form, items));
        toast.success("Receta actualizada", form.number.trim());
      } else {
        await prescriptionsApi.create(buildPayload(form, items));
        toast.success("Receta creada", form.number.trim());
      }
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo guardar la receta.",
      );
    } finally {
      setSaving(false);
    }
  }

  const clientOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: "Sin cliente asociado" },
      ...clients.map((client) => ({ value: client.id, label: client.full_name })),
    ],
    [clients],
  );

  const medicineOptions = useMemo<SelectOption[]>(() => {
    const options = medicines.map((medicine) => ({
      value: medicine.id,
      label: describeMedicine(medicine),
    }));
    if (selectedMedicine && !medicines.some((medicine) => medicine.id === selectedMedicine.id)) {
      options.unshift({ value: selectedMedicine.id, label: describeMedicine(selectedMedicine) });
    }
    return options;
  }, [medicines, selectedMedicine]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `Editar receta ${prescription?.number ?? ""}`.trim() : "Nueva receta"}
      subtitle={
        editing
          ? "Actualizá la prescripción médica y los medicamentos mientras siga pendiente de validación."
          : "Registrá la prescripción médica y los medicamentos autorizados para despachar."
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            {editing ? "Guardar cambios" : "Guardar"}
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
          <h3 className={styles.sectionTitle}>Receta</h3>
          <div className={styles.grid}>
            <Input
              label="Número de receta *"
              value={form.number}
              error={errors.number}
              autoComplete="off"
              placeholder="RX-0001"
              onChange={(event) => updateText("number", event.target.value)}
            />
            <Select
              label="Cliente"
              options={clientOptions}
              value={form.client_id}
              searchable
              onChange={(value) => updateText("client_id", value)}
            />
            <Input
              label="Médico *"
              value={form.doctor_name}
              error={errors.doctor_name}
              autoComplete="off"
              placeholder="Dr. Nombre Apellido"
              onChange={(event) => updateText("doctor_name", event.target.value)}
            />
            <Input
              label="Centro médico"
              value={form.medical_center}
              error={errors.medical_center}
              autoComplete="off"
              onChange={(event) => updateText("medical_center", event.target.value)}
            />
            <Input
              label="Fecha de emisión *"
              type="date"
              value={form.issue_date}
              error={errors.issue_date}
              onChange={(event) => updateText("issue_date", event.target.value)}
            />
            <Input
              label="Fecha de vencimiento"
              type="date"
              value={form.expiry_date}
              error={errors.expiry_date}
              onChange={(event) => updateText("expiry_date", event.target.value)}
            />
          </div>
          <Textarea
            label="Notas"
            rows={2}
            value={form.notes}
            error={errors.notes}
            placeholder="Indicaciones del médico, dosis o aclaraciones."
            onChange={(event) => updateText("notes", event.target.value)}
          />
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Medicamentos</h3>
          <div className={styles.builder}>
            <Input
              label="Buscar medicamento"
              type="search"
              icon={Search}
              autoComplete="off"
              placeholder="Nombre, principio activo o código…"
              value={medicineSearch}
              onChange={(event) => setMedicineSearch(event.target.value)}
            />
            <Select
              label="Medicamento"
              options={medicineOptions}
              value={selectedMedicine?.id ?? ""}
              placeholder="Elegí un medicamento…"
              searchable
              onChange={(value) => {
                const found =
                  medicines.find((medicine) => medicine.id === value) ??
                  (selectedMedicine?.id === value ? selectedMedicine : null);
                setSelectedMedicine(found);
              }}
            />
            <Input
              label="Cantidad"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={quantityText}
              error={quantityError}
              onChange={(event) => {
                setQuantityText(event.target.value);
                setQuantityError(undefined);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              icon={Plus}
              className={styles.addButton}
              disabled={selectedMedicine === null}
              onClick={addItem}
            >
              Agregar
            </Button>
          </div>

          {errors.items ? (
            <p className={styles.itemsError} role="alert">
              {errors.items}
            </p>
          ) : null}

          {items.length === 0 ? (
            <p className={styles.itemsEmpty}>
              Todavía no agregaste medicamentos. Buscá uno, indicá la cantidad y usá «Agregar».
            </p>
          ) : (
            <ul className={styles.items}>
              {items.map((item) => (
                <li key={item.medicine_id} className={styles.item}>
                  <span className={styles.itemName}>{item.medicine_name}</span>
                  <span className={styles.itemQuantity}>{item.quantity} uds.</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar ${item.medicine_name}`}
                    onClick={() => removeItem(item.medicine_id)}
                  >
                    <Trash2 size={16} className={styles.itemRemove} aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </form>
    </Modal>
  );
}
