/* Inline filter disclosure: a wrapping row of compact fields that renders nothing while closed. */

import type { JSX, ReactNode } from "react";
import styles from "./FilterPanel.module.css";

export const FILTER_PANEL_ID = "filter-panel";

export interface FilterPanelProps {
  open: boolean;
  children: ReactNode;
  id?: string;
}

export function FilterPanel({ open, children, id = FILTER_PANEL_ID }: FilterPanelProps): JSX.Element | null {
  if (!open) return null;

  return (
    <div id={id} role="group" className={styles.panel}>
      {children}
    </div>
  );
}
