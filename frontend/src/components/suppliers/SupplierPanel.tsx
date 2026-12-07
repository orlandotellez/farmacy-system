/* Supplier detail side panel: identification, contact details, notes and
   audit dates for the selected catalogue record. */

import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import type { Supplier } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils/format";

export interface SupplierPanelProps {
  supplier: Supplier | null;
  onClose(): void;
  onEdit(supplier: Supplier): void;
  onDelete(supplier: Supplier): void;
}

function describeContact(supplier: Supplier): string {
  const details = [supplier.contact_name, supplier.phone].filter(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  );
  return details.length > 0 ? details.join(" · ") : "Sin contacto registrado";
}

export function SupplierPanel({ supplier, onClose, onEdit, onDelete }: SupplierPanelProps) {
  if (!supplier) return null;

  const sections: DetailSection[] = [
    {
      title: "Identificación",
      items: [
        { label: "Empresa", value: supplier.company },
        { label: "RUC", value: supplier.ruc },
        {
          label: "Medicamentos asociados",
          value:
            supplier.medicine_count === undefined ? undefined : formatNumber(supplier.medicine_count),
        },
        {
          label: "Estado",
          value: (
            <Badge tone={supplier.is_active ? "success" : "neutral"}>
              {supplier.is_active ? "Activo" : "Inactivo"}
            </Badge>
          ),
        },
      ],
    },
    {
      title: "Contacto",
      items: [
        { label: "Contacto", value: supplier.contact_name },
        { label: "Teléfono", value: supplier.phone },
        { label: "Correo", value: supplier.email },
        { label: "Dirección", value: supplier.address },
      ],
    },
    {
      title: "Notas",
      items: [{ label: "Notas", value: supplier.notes }],
    },
    {
      title: "Registro",
      items: [
        { label: "Creado", value: formatDate(supplier.created_at) },
        { label: "Actualizado", value: formatDate(supplier.updated_at) },
      ],
    },
  ];

  return (
    <SlidePanel
      open
      onClose={onClose}
      title={supplier.name}
      subtitle={describeContact(supplier)}
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={() => onEdit(supplier)}>
            Editar
          </Button>
          <Button type="button" variant="danger" onClick={() => onDelete(supplier)}>
            Eliminar
          </Button>
        </>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
