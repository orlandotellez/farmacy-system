/* Filter disclosure button: compact 36px control with an active state and a count badge. */

import type { JSX } from "react";
import { SlidersHorizontal } from "lucide-react";
import { cx } from "@/lib/utils/cx";
import { FILTER_PANEL_ID } from "./FilterPanel";
import styles from "./FilterButton.module.css";

export interface FilterButtonProps {
  open: boolean;
  count: number;
  onToggle(): void;
  label?: string;
  controls?: string;
}

export function FilterButton({
  open,
  count,
  onToggle,
  label = "Filtros",
  controls = FILTER_PANEL_ID,
}: FilterButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.button, open && styles.active)}
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
    >
      <SlidersHorizontal size={14} aria-hidden="true" />
      <span>{label}</span>
      {count > 0 ? <span className={styles.badge}>{count}</span> : null}
    </button>
  );
}
