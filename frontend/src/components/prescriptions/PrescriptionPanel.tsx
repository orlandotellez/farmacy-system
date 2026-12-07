/* Prescription detail panel: status, summary, notes and the item table with the
   quantities authorized during validation. */

import { CheckCircle2, CircleAlert, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import type { Prescription, PrescriptionItem } from "@/lib/api";
import { Badge, Button, DataTable, DetailList, SlidePanel } from "@/components/ui";
import type { BadgeTone, Column, DetailSection } from "@/components/ui";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./PrescriptionPanel.module.css";

export interface PrescriptionPanelProps {
  prescription: Prescription | null;
  onClose(): void;
  onValidate(prescription: Prescription): void;
  onEdit(prescription: Prescription): void;
  onDelete(prescription: Prescription): void;
}

const STATUS_LABELS: Record<Prescription["status"], string> = {
  pendiente: "Pendiente",
  validada: "Validada",
  expirada: "Expirada",
  anulada: "Anulada",
};

const STATUS_TONES: Record<Prescription["status"], BadgeTone> = {
  pendiente: "warning",
  validada: "success",
  expirada: "danger",
  anulada: "neutral",
};

const ITEM_COLUMNS: Column<PrescriptionItem>[] = [
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => <span className={styles.itemName}>{row.medicine_name}</span>,
  },
  {
    key: "quantity",
    header: "Cantidad",
    align: "right",
    width: "110px",
    render: (row) => <span className={styles.itemValue}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "authorized_quantity",
    header: "Autorizado",
    align: "right",
    width: "120px",
    render: (row) =>
      row.authorized_quantity > 0 ? (
        <span className={styles.itemValue}>{formatNumber(row.authorized_quantity)}</span>
      ) : (
        <span className={styles.mutedValue}>Sin autorizar</span>
      ),
  },
];

function sectionsFor(prescription: Prescription): DetailSection[] {
  return [
    {
      title: "Receta",
      items: [
        { label: "Número", value: prescription.number },
        { label: "Cliente", value: prescription.client_name ?? "Sin cliente asociado" },
        { label: "Médico", value: prescription.doctor_name ?? "Sin médico registrado" },
        { label: "Centro médico", value: prescription.medical_center ?? "" },
        { label: "Emisión", value: formatDate(prescription.issue_date) },
        { label: "Vencimiento", value: formatDate(prescription.expiry_date) },
        {
          label: "Estado",
          value: <Badge tone={STATUS_TONES[prescription.status]}>{STATUS_LABELS[prescription.status]}</Badge>,
        },
        { label: "Notas", value: prescription.notes ?? "" },
      ],
    },
  ];
}

export function PrescriptionPanel({ prescription, onClose, onValidate, onEdit, onDelete }: PrescriptionPanelProps) {
  if (!prescription) return null;

  const isPending = prescription.status === "pendiente";

  return (
    <SlidePanel
      open
      onClose={onClose}
      size="lg"
      title={`Receta ${prescription.number}`}
      subtitle={
        prescription.doctor_name
          ? `Prescripta por ${prescription.doctor_name}`
          : "Resumen de la prescripción registrada."
      }
      footer={
        <>
          {isPending ? (
            <Button
              type="button"
              variant="primary"
              icon={CheckCircle2}
              onClick={() => onValidate(prescription)}
            >
              Validar
            </Button>
          ) : null}
          {isPending ? (
            <Button type="button" variant="secondary" icon={Pencil} onClick={() => onEdit(prescription)}>
              Editar
            </Button>
          ) : null}
          <Button type="button" variant="danger" icon={Trash2} onClick={() => onDelete(prescription)}>
            Eliminar
          </Button>
        </>
      }
    >
      <div className={styles.statusRow}>
        <Badge tone={STATUS_TONES[prescription.status]}>{STATUS_LABELS[prescription.status]}</Badge>
        {prescription.validated_at ? (
          <span className={styles.validated}>
            <ShieldCheck size={14} aria-hidden="true" />
            Validada el {formatDateTime(prescription.validated_at)}
          </span>
        ) : (
          <span className={styles.mutedNote}>
            <CircleAlert size={14} aria-hidden="true" />
            Todavía no fue validada
          </span>
        )}
      </div>

      <DetailList sections={sectionsFor(prescription)} />

      <section className={styles.items} aria-labelledby="prescription-panel-items">
        <h3 className={styles.itemsTitle} id="prescription-panel-items">
          <CheckCircle2 size={14} aria-hidden="true" />
          Medicamentos prescriptos
        </h3>
        <DataTable<PrescriptionItem>
          columns={ITEM_COLUMNS}
          rows={prescription.items}
          rowKey={(row) => row.id}
          emptyTitle="Sin medicamentos"
          emptyMessage="Esta receta no tiene medicamentos registrados."
          skeletonRows={2}
        />
      </section>
    </SlidePanel>
  );
}
