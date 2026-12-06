/* Inventory screen: segmented switch over stock, low stock, batches and expiry
   views, plus the stock movement dialog shared by every view. */

import { useState } from "react";
import { CalendarClock, CalendarX, Layers, PackagePlus, TriangleAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button, PageTitle } from "@/components/ui";
import { cx } from "@/lib/utils/cx";
import { StockView } from "@/components/inventory/StockView";
import { LowStockView } from "@/components/inventory/LowStockView";
import { BatchesView } from "@/components/inventory/BatchesView";
import { MovementModal } from "@/components/inventory/MovementModal";
import styles from "./Inventory.module.css";

type InventoryView = "stock" | "low" | "batches" | "expiring" | "expired";

interface ViewOption {
  id: InventoryView;
  label: string;
  icon: LucideIcon;
}

const VIEWS: ViewOption[] = [
  { id: "stock", label: "Stock", icon: Layers },
  { id: "low", label: "Stock bajo", icon: TriangleAlert },
  { id: "batches", label: "Lotes", icon: PackagePlus },
  { id: "expiring", label: "Por vencer", icon: CalendarClock },
  { id: "expired", label: "Vencidos", icon: CalendarX },
];

export function Inventory() {
  const [view, setView] = useState<InventoryView>("stock");
  const [movementOpen, setMovementOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  function handleSaved() {
    setReloadToken((token) => token + 1);
  }

  return (
    <>
      <PageTitle
        eyebrow="Inventario"
        title="Lotes y stock"
        subtitle="Controlá existencias, lotes y vencimientos desde un solo lugar."
        actions={
          <Button
            type="button"
            variant="primary"
            icon={PackagePlus}
            onClick={() => setMovementOpen(true)}
          >
            Registrar movimiento
          </Button>
        }
      />

      <div className={styles.viewSwitch} role="group" aria-label="Vistas de inventario">
        {VIEWS.map((option) => {
          const Icon = option.icon;
          const active = option.id === view;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              className={cx(styles.viewPill, active && styles.viewPillActive)}
              onClick={() => setView(option.id)}
            >
              <Icon size={14} aria-hidden="true" />
              {option.label}
            </button>
          );
        })}
      </div>

      {view === "stock" ? <StockView reloadToken={reloadToken} /> : null}
      {view === "low" ? <LowStockView reloadToken={reloadToken} /> : null}
      {view === "batches" ? <BatchesView scope="all" reloadToken={reloadToken} /> : null}
      {view === "expiring" ? <BatchesView scope="expiring" reloadToken={reloadToken} /> : null}
      {view === "expired" ? <BatchesView scope="expired" reloadToken={reloadToken} /> : null}

      <MovementModal
        open={movementOpen}
        onClose={() => setMovementOpen(false)}
        onSaved={handleSaved}
      />
    </>
  );
}
