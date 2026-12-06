/* Card surface with optional padding and hover lift, plus header, body and footer slots. */

import type { HTMLAttributes } from "react";
import { cx } from "@/lib/utils/cx";
import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  interactive?: boolean;
}

export function Card({ padded = false, interactive = false, className, ...rest }: CardProps) {
  return <div {...rest} className={cx(styles.card, padded && styles.padded, interactive && styles.interactive, className)} />;
}

export function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx(styles.header, className)} />;
}

export function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx(styles.body, className)} />;
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx(styles.footer, className)} />;
}
