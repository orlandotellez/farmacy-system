/* Client detail panel: identification, contact and clinical sections with
   history, edit and delete actions in the footer. */

import { History, Pencil, Trash2 } from "lucide-react";
import type { Client } from "@/lib/api";
import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import { formatDate } from "@/lib/utils/format";
import styles from "./ClientPanel.module.css";

export interface ClientPanelProps {
  client: Client | null;
  onClose(): void;
  onEdit(client: Client): void;
  onDelete(client: Client): void;
  onHistory(client: Client): void;
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  cedula: "Cédula",
  ruc: "RUC",
  pasaporte: "Pasaporte",
  otro: "Otro",
};

function documentLabel(client: Client): string {
  const type = DOCUMENT_TYPE_LABELS[client.document_type] ?? client.document_type;
  const number = client.document_number?.trim() ?? "";
  return number.length === 0 ? type : `${type} · ${number}`;
}

function sectionsFor(client: Client): DetailSection[] {
  return [
    {
      title: "Identificación",
      items: [
        { label: "Documento", value: documentLabel(client) },
        { label: "Fecha de nacimiento", value: formatDate(client.birth_date) },
      ],
    },
    {
      title: "Contacto",
      items: [
        { label: "Teléfono", value: client.phone ?? "" },
        { label: "Correo", value: client.email ?? "" },
        { label: "Dirección", value: client.address ?? "" },
      ],
    },
    {
      title: "Clínico",
      items: [
        { label: "Alergias", value: client.allergies ?? "" },
        { label: "Enfermedades crónicas", value: client.chronic_diseases ?? "" },
        { label: "Observaciones", value: client.observations ?? "" },
      ],
    },
  ];
}

export function ClientPanel({ client, onClose, onEdit, onDelete, onHistory }: ClientPanelProps) {
  if (!client) return null;

  return (
    <SlidePanel
      open
      onClose={onClose}
      size="md"
      title={client.full_name}
      subtitle={documentLabel(client)}
      footer={
        <>
          <Button type="button" variant="secondary" icon={History} onClick={() => onHistory(client)}>
            Ver historial
          </Button>
          <Button type="button" variant="secondary" icon={Pencil} onClick={() => onEdit(client)}>
            Editar
          </Button>
          <Button type="button" variant="danger" icon={Trash2} onClick={() => onDelete(client)}>
            Eliminar
          </Button>
        </>
      }
    >
      {client.is_frequent ? (
        <div className={styles.statusRow}>
          <Badge tone="primary">Frecuente</Badge>
        </div>
      ) : null}
      <DetailList sections={sectionsFor(client)} />
    </SlidePanel>
  );
}
