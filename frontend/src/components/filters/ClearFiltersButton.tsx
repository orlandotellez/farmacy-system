/* Borderless clear action; rendering it only with active filters is the caller's decision. */

import type { JSX } from "react";
import { X } from "lucide-react";
import styles from "./ClearFiltersButton.module.css";

export interface ClearFiltersButtonProps {
  onClick(): void;
  label?: string;
}

export function ClearFiltersButton({ onClick, label = "Limpiar" }: ClearFiltersButtonProps): JSX.Element {
  return (
    <button type="button" className={styles.button} onClick={onClick}>
      <X size={14} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
