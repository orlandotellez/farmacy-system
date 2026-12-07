/* Custom combobox listbox replacing the native select, with full keyboard and ARIA support. */

import { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cx } from "@/lib/utils/cx";
import styles from "./Select.module.css";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange(value: string): void;
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  searchable?: boolean;
  size?: "md" | "compact";
}

const OPEN_KEYS = ["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"];

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    value,
    onChange,
    options,
    label,
    placeholder = "Seleccionar…",
    error,
    disabled = false,
    id,
    name,
    searchable = false,
    size = "md",
  },
  ref,
) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${generatedId}-listbox`;
  const errorId = `${generatedId}-error`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  const filteredOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) => option.label.toLowerCase().includes(term));
  }, [options, query]);

  const selectedOption = options.find((option) => option.value === value);

  const closeListbox = useCallback(() => {
    setOpen(false);
    setQuery("");
    setHighlighted(-1);
  }, []);

  const openListbox = useCallback(() => {
    if (disabled) return;
    const selectedIndex = options.findIndex((option) => option.value === value && !option.disabled);
    setOpen(true);
    setHighlighted(selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled));
  }, [disabled, options, value]);

  const setTriggerRef = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeListbox();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeListbox();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeListbox]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlighted]?.scrollIntoView({ block: "nearest" });
  }, [open, highlighted]);

  function moveHighlight(step: 1 | -1) {
    if (filteredOptions.length === 0) return;
    let next = highlighted;
    for (let attempt = 0; attempt < filteredOptions.length; attempt += 1) {
      next = (next + step + filteredOptions.length) % filteredOptions.length;
      const option = filteredOptions[next];
      if (option && !option.disabled) {
        setHighlighted(next);
        return;
      }
    }
  }

  function edgeHighlight(position: "first" | "last") {
    let index = -1;
    if (position === "first") {
      index = filteredOptions.findIndex((option) => !option.disabled);
    } else {
      filteredOptions.forEach((option, optionIndex) => {
        if (!option.disabled) index = optionIndex;
      });
    }
    if (index >= 0) setHighlighted(index);
  }

  function commit(index: number) {
    const option = filteredOptions[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    closeListbox();
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (disabled) return;
    if (!open) {
      if (OPEN_KEYS.includes(event.key)) {
        event.preventDefault();
        openListbox();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveHighlight(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveHighlight(-1);
        break;
      case "Home":
        event.preventDefault();
        edgeHighlight("first");
        break;
      case "End":
        event.preventDefault();
        edgeHighlight("last");
        break;
      case "Enter":
        event.preventDefault();
        commit(highlighted);
        break;
      case "Escape":
        event.preventDefault();
        closeListbox();
        break;
      case "Tab":
        closeListbox();
        break;
      default:
        break;
    }
  }

  const activeDescendant = open && highlighted >= 0 ? `${listboxId}-option-${highlighted}` : undefined;

  return (
    <div className={styles.field} ref={rootRef}>
      {label ? (
        <label className={styles.label} htmlFor={triggerId}>
          {label}
        </label>
      ) : null}
      <div className={styles.wrapper}>
        <button
          ref={setTriggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={activeDescendant}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cx(styles.trigger, size === "compact" && styles.compact, error && styles.triggerError)}
          disabled={disabled}
          onClick={() => (open ? closeListbox() : openListbox())}
          onKeyDown={handleKeyDown}
        >
          <span className={cx(styles.value, !selectedOption && styles.placeholder)}>
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown size={16} className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
        </button>
        {name ? <input type="hidden" name={name} value={value} /> : null}
        {open ? (
          <div className={styles.panel}>
            {searchable ? (
              <div className={styles.searchRow}>
                <Search size={14} className={styles.searchIcon} aria-hidden="true" />
                <input
                  ref={searchRef}
                  className={styles.searchInput}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setHighlighted(0);
                  }}
                  onKeyDown={handleKeyDown}
                  aria-label={label ? `Buscar ${label}` : "Buscar opción"}
                  aria-controls={listboxId}
                  aria-activedescendant={activeDescendant}
                  aria-autocomplete="list"
                />
              </div>
            ) : null}
            <ul id={listboxId} role="listbox" className={styles.list} aria-label={label}>
              {filteredOptions.length === 0 ? <li className={styles.noResults}>Sin resultados</li> : null}
              {filteredOptions.map((option, index) => (
                <li
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  role="option"
                  aria-selected={option.value === value}
                  aria-disabled={option.disabled || undefined}
                  className={cx(
                    styles.option,
                    index === highlighted && styles.optionHighlighted,
                    option.disabled && styles.optionDisabled,
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={() => commit(index)}
                >
                  <span className={styles.optionLabel}>{option.label}</span>
                  {option.value === value ? <Check size={14} className={styles.check} aria-hidden="true" /> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {error ? (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});
