/* List search input: a bare 40px field with a leading icon and no visible label. */

import { useId } from "react";
import type { JSX, KeyboardEvent as ReactKeyboardEvent } from "react";
import { Search } from "lucide-react";
import styles from "./SearchField.module.css";

export interface SearchFieldProps {
  value: string;
  onChange(value: string): void;
  placeholder: string;
  label?: string;
  onClear?(): void;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  onClear,
}: SearchFieldProps): JSX.Element {
  const generatedId = useId();
  const inputId = `${generatedId}-search`;

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape" || !onClear) return;
    event.preventDefault();
    onClear();
  }

  return (
    <div className={styles.wrapper}>
      <label className={styles.srOnly} htmlFor={inputId}>
        {label ?? placeholder}
      </label>
      <Search size={16} className={styles.icon} aria-hidden="true" />
      <input
        id={inputId}
        type="text"
        className={styles.input}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
