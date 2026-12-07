/* Category detail side panel: description, associated medicine count and
   audit dates for the selected catalogue record. */

import { Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import type { Category } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils/format";

export interface CategoryPanelProps {
  category: Category | null;
  onClose(): void;
  onEdit(category: Category): void;
  onDelete(category: Category): void;
}

export function CategoryPanel({ category, onClose, onEdit, onDelete }: CategoryPanelProps) {
  if (!category) return null;

  const sections: DetailSection[] = [
    {
      title: "Detalle",
      items: [
        { label: "Descripción", value: category.description },
        {
          label: "Medicamentos asociados",
          value:
            category.medicine_count === undefined ? undefined : formatNumber(category.medicine_count),
        },
      ],
    },
    {
      title: "Registro",
      items: [
        { label: "Creada", value: formatDate(category.created_at) },
        { label: "Actualizada", value: formatDate(category.updated_at) },
      ],
    },
  ];

  return (
    <SlidePanel
      open
      onClose={onClose}
      title={category.name}
      subtitle={
        category.description && category.description.trim().length > 0
          ? category.description
          : "Categoría del catálogo"
      }
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={() => onEdit(category)}>
            Editar
          </Button>
          <Button type="button" variant="danger" onClick={() => onDelete(category)}>
            Eliminar
          </Button>
        </>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
