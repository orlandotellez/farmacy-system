/* Medicine detail side panel: identity, classification, prices, stock and
   regulatory indicators for the selected catalogue record. */

import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { BadgeTone, DetailSection } from "@/components/ui";
import type { Medicine } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";

export interface MedicinePanelProps {
  medicine: Medicine | null;
  onClose(): void;
  onEdit(medicine: Medicine): void;
  onDelete(medicine: Medicine): void;
}

function describeMedicine(medicine: Medicine): string | undefined {
  const details = [medicine.generic_name, medicine.concentration, medicine.presentation].filter(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  );
  return details.length > 0 ? details.join(" · ") : undefined;
}

function stockStatus(medicine: Medicine): { tone: BadgeTone; label: string } {
  if (medicine.stock <= 0) return { tone: "danger", label: "Sin stock" };
  if (medicine.stock <= medicine.low_stock_threshold) return { tone: "warning", label: "Bajo mínimo" };
  return { tone: "success", label: "Disponible" };
}

export function MedicinePanel({ medicine, onClose, onEdit, onDelete }: MedicinePanelProps) {
  if (!medicine) return null;

  const stock = stockStatus(medicine);

  const sections: DetailSection[] = [
    {
      title: "Identificación",
      items: [
        { label: "Nombre genérico", value: medicine.generic_name },
        { label: "Principio activo", value: medicine.active_ingredient },
        { label: "Concentración", value: medicine.concentration },
        { label: "Presentación", value: medicine.presentation },
        { label: "Forma farmacéutica", value: medicine.pharmaceutical_form },
        { label: "Laboratorio", value: medicine.laboratory },
        { label: "Código de barras", value: medicine.barcode },
        { label: "Código interno", value: medicine.internal_code },
      ],
    },
    {
      title: "Clasificación",
      items: [
        { label: "Categoría", value: medicine.category?.name },
        { label: "Proveedor", value: medicine.supplier?.name },
        { label: "Tipo de unidad", value: medicine.unit_type },
        {
          label: "Cantidad por unidad",
          value:
            medicine.unit_quantity === undefined ? undefined : formatNumber(medicine.unit_quantity),
        },
      ],
    },
    {
      title: "Precios y stock",
      items: [
        { label: "Precio de compra", value: formatCurrency(medicine.purchase_price) },
        { label: "Precio de venta", value: formatCurrency(medicine.sale_price) },
        {
          label: "Stock",
          value: (
            <span>
              {formatNumber(medicine.stock)} <Badge tone={stock.tone}>{stock.label}</Badge>
            </span>
          ),
        },
        {
          label: "Umbral de stock bajo",
          value: formatNumber(medicine.low_stock_threshold),
        },
      ],
    },
    {
      title: "Indicadores",
      items: [
        {
          label: "Receta",
          value: (
            <Badge tone={medicine.requires_prescription ? "rx" : "neutral"}>
              {medicine.requires_prescription ? "Rx" : "Sin receta"}
            </Badge>
          ),
        },
        {
          label: "Control",
          value: (
            <Badge tone={medicine.is_controlled ? "warning" : "neutral"}>
              {medicine.is_controlled ? "Controlado" : "No controlado"}
            </Badge>
          ),
        },
        {
          label: "Estado",
          value: (
            <Badge tone={medicine.active ? "success" : "neutral"}>
              {medicine.active ? "Activo" : "Inactivo"}
            </Badge>
          ),
        },
      ],
    },
    {
      title: "Registro",
      items: [
        { label: "Creado", value: formatDate(medicine.created_at) },
        { label: "Actualizado", value: formatDate(medicine.updated_at) },
      ],
    },
  ];

  return (
    <SlidePanel
      open
      onClose={onClose}
      title={medicine.commercial_name}
      subtitle={describeMedicine(medicine)}
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={() => onEdit(medicine)}>
            Editar
          </Button>
          <Button type="button" variant="danger" onClick={() => onDelete(medicine)}>
            Eliminar
          </Button>
        </>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
