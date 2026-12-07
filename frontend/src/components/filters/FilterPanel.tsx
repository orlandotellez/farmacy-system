/* Inline filter disclosure: a wrapping row of compact fields, always present for aria-controls. */

import type { JSX, ReactNode } from "react";
import styles from "./FilterPanel.module.css";

export const FILTER_PANEL_ID = "filter-panel";

export interface FilterPanelProps {
  open: boolean;
  children: ReactNode;
  id?: string;
}

export function FilterPanel({ open, children, id = FILTER_PANEL_ID }: FilterPanelProps): JSX.Element {
  return (
    <div id={id} role="group" className={styles.panel} hidden={!open}>
      {children}
    </div>
  );
}
