/* Medicine stock detail panel with the availability badge and its movement shortcut. */

import { PackagePlus } from "lucide-react";
import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import type { ProductStock } from "@/lib/api";
import { formatNumber } from "@/lib/utils/format";
import { stockLabel, stockTone } from "./inventoryOptions";

export interface StockPanelProps {
  open: boolean;
  stock: ProductStock | null;
  onClose(): void;
  onMovement(stock: ProductStock): void;
}

export function StockPanel({ open, stock, onClose, onMovement }: StockPanelProps) {
  if (!stock) return null;

  const sections: DetailSection[] = [
    {
      items: [
        { label: "Medicamento", value: stock.medicine_name },
        { label: "Stock", value: formatNumber(stock.stock) },
        { label: "Umbral mínimo", value: formatNumber(stock.low_stock_threshold) },
        { label: "Estado", value: <Badge tone={stockTone(stock)}>{stockLabel(stock)}</Badge> },
      ],
    },
  ];

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      size="sm"
      title={stock.medicine_name}
      subtitle="Stock disponible y umbral mínimo"
      footer={
        <Button
          type="button"
          variant="primary"
          icon={PackagePlus}
          onClick={() => onMovement(stock)}
        >
          Registrar movimiento
        </Button>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
