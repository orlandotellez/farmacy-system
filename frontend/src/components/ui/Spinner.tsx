/* Indeterminate loading indicator driven by the primary token. */

import type { CSSProperties } from "react";
import { cx } from "@/lib/utils/cx";
import styles from "./Spinner.module.css";

export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  const style: CSSProperties = { width: size, height: size };

  return <span className={cx(styles.spinner, className)} style={style} role="status" aria-label="Cargando" />;
}
