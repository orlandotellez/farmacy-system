/* Skeleton placeholders: a standalone bar and table rows meant to render inside a tbody. */

import type { CSSProperties } from "react";
import { cx } from "@/lib/utils/cx";
import styles from "./Skeleton.module.css";

export interface SkeletonProps {
  width?: string;
  height?: string;
  radius?: string;
  className?: string;
  circle?: boolean;
}

export function Skeleton({ width = "100%", height = "1rem", radius, className, circle = false }: SkeletonProps) {
  const style: CSSProperties = {
    width,
    height,
    borderRadius: circle ? "50%" : radius,
  };

  return <span className={cx(styles.skeleton, className)} style={style} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 5, columns }: { rows?: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <tr key={rowIndex}>
          {Array.from({ length: columns }, (_, columnIndex) => (
            <td key={columnIndex} className={styles.cell}>
              <Skeleton height="0.75rem" width={columnIndex === 0 ? "70%" : "45%"} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
