/* Read-only prescription dialog: header summary, status, notes and the item
   table with the quantities authorized during validation. */

import { CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react";
import type { Prescription, PrescriptionItem } from "@/lib/api";
import { Badge, Button, DataTable, Modal } from "@/components/ui";
import type { BadgeTone, Column } from "@/components/ui";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./PrescriptionDetailModal.module.css";

export interface PrescriptionDetailModalProps {
  open: boolean;
  prescription: Prescription | null;
  onClose(): void;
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

export function PrescriptionDetailModal({ open, prescription, onClose }: PrescriptionDetailModalProps) {
  const columns: Column<PrescriptionItem>[] = [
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

  const status = prescription?.status ?? "pendiente";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={prescription ? `Receta ${prescription.number}` : "Detalle de la receta"}
      subtitle={
        prescription?.doctor_name
          ? `Prescripta por ${prescription.doctor_name}`
          : "Resumen de la prescripción registrada."
      }
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      {prescription ? (
        <div className={styles.panel}>
          <div className={styles.statusRow}>
            <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>
            {prescription.validated_at ? (
              <span className={styles.validated}>
                <ShieldCheck size={14} aria-hidden="true" />
                Validada el {formatDateTime(prescription.validated_at)}
              </span>
            ) : (
              <span className={styles.mutedValue}>
                <CircleAlert size={14} aria-hidden="true" />
                Todavía no fue validada
              </span>
            )}
          </div>

          <dl className={styles.summary}>
            <div className={styles.field}>
              <dt className={styles.label}>Cliente</dt>
              <dd className={styles.value}>{prescription.client_name ?? "Sin cliente asociado"}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.label}>Centro médico</dt>
              <dd className={styles.value}>{prescription.medical_center ?? "Sin centro médico"}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.label}>Emisión</dt>
              <dd className={styles.value}>{formatDate(prescription.issue_date)}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.label}>Vencimiento</dt>
              <dd className={styles.value}>{formatDate(prescription.expiry_date)}</dd>
            </div>
          </dl>

          {prescription.notes ? (
            <section className={styles.notes} aria-labelledby="prescription-notes">
              <h3 className={styles.notesTitle} id="prescription-notes">
                Notas
              </h3>
              <p className={styles.notesBody}>{prescription.notes}</p>
            </section>
          ) : null}

          <section className={styles.items} aria-labelledby="prescription-items">
            <h3 className={styles.notesTitle} id="prescription-items">
              <CheckCircle2 size={14} aria-hidden="true" />
              Medicamentos prescriptos
            </h3>
            <DataTable<PrescriptionItem>
              columns={columns}
              rows={prescription.items}
              rowKey={(row) => row.id}
              emptyTitle="Sin medicamentos"
              emptyMessage="Esta receta no tiene medicamentos registrados."
              skeletonRows={2}
            />
          </section>
        </div>
      ) : (
        <p className={styles.mutedValue}>Seleccioná una receta para ver su detalle.</p>
      )}
    </Modal>
  );
}
