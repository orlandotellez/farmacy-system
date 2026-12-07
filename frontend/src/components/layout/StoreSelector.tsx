/* Store selector for the app shell: shows the active store and its branch label, lists the stores
   the signed-in person belongs to to change the session, and keeps archived branches apart as
   read-only entries that hand their history to the caller. */

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown, Loader2, Store as StoreIcon } from "lucide-react";

import { ApiError } from "@/lib/api";
import type { BusinessStore } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./StoreSelector.module.css";

const PRIMARY_LABEL = "Sucursal principal";
const BRANCH_LABEL = "Sucursal";
const ACCESS_DENIED_MESSAGE = "No tenés acceso a esa sucursal.";
const SWITCH_FAILED_MESSAGE = "No se pudo cambiar de sucursal.";

export interface StoreSelectorProps {
  onSelectArchived?(store: BusinessStore): void;
}

function switchErrorMessage(error: unknown): string {
  if (error instanceof ApiError && (error.code === "STORE_ACCESS_DENIED" || error.status === 403)) {
    return ACCESS_DENIED_MESSAGE;
  }
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return SWITCH_FAILED_MESSAGE;
}

export function StoreSelector({ onSelectArchived }: StoreSelectorProps) {
  const store = useAuthStore((state) => state.store);
  const stores = useAuthStore((state) => state.stores);
  const archivedStores = useAuthStore((state) => state.archivedStores);
  const switchingStoreId = useAuthStore((state) => state.switchingStoreId);
  const loadStores = useAuthStore((state) => state.loadStores);
  const switchStore = useAuthStore((state) => state.switchStore);

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pendingFocus = useRef<number | null>(null);

  const activeId = store?.id ?? null;
  const busy = switchingStoreId !== null;
  const interactive = stores.length > 1 || archivedStores.length > 0;
  const total = stores.length + archivedStores.length;
  const activeStore = stores.find((entry) => entry.id === activeId) ?? null;
  const activeName = activeStore?.name ?? store?.name ?? PRIMARY_LABEL;
  const branchLabel = activeStore === null || activeStore.is_primary ? PRIMARY_LABEL : BRANCH_LABEL;

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      pendingFocus.current = null;
      return;
    }
    const index = pendingFocus.current;
    pendingFocus.current = null;
    if (index === null || total === 0) return;
    const target = index < 0 ? total - 1 : Math.min(index, total - 1);
    optionRefs.current[target]?.focus();
  }, [open, total]);

  useEffect(() => {
    if (interactive) return;
    setOpen(false);
    setError(null);
  }, [interactive]);

  const choose = useCallback(
    async (storeId: string) => {
      if (busy) return;
      if (storeId === activeId) {
        setOpen(false);
        return;
      }
      setError(null);
      try {
        await switchStore(storeId);
        setOpen(false);
      } catch (cause) {
        setError(switchErrorMessage(cause));
      }
    },
    [activeId, busy, switchStore],
  );

  function openList(index: number): void {
    pendingFocus.current = index;
    setOpen(true);
  }

  function moveFocus(from: number, step: 1 | -1): void {
    if (total === 0) return;
    const next = (from + step + total) % total;
    optionRefs.current[next]?.focus();
  }

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>): void {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    if (!open) {
      openList(step === 1 ? 0 : -1);
      return;
    }
    moveFocus(step === 1 ? -1 : total, step);
  }

  function handleOptionKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number): void {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveFocus(index, 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        moveFocus(index, -1);
        return;
      case "Home":
        event.preventDefault();
        optionRefs.current[0]?.focus();
        return;
      case "End":
        event.preventDefault();
        optionRefs.current[total - 1]?.focus();
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        return;
    }
  }

  function selectArchived(entry: BusinessStore): void {
    setOpen(false);
    setError(null);
    onSelectArchived?.(entry);
  }

  const identity = (
    <>
      <StoreIcon className={styles.icon} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.name} title={activeName}>
          {activeName}
        </span>
        <span className={styles.branch}>{branchLabel}</span>
      </span>
    </>
  );

  if (!interactive) {
    return (
      <div className={styles.wrapper} ref={rootRef}>
        <div className={styles.static} role="group" aria-label={`Sucursal: ${activeName}`}>
          {identity}
          <span className={styles.chevronSpace} aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Sucursal: ${activeName}`}
        disabled={busy}
      >
        {identity}
        {busy ? (
          <Loader2 className={`${styles.chevron} ${styles.spinner}`} aria-hidden="true" />
        ) : (
          <ChevronDown
            className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div className={styles.panel} role="menu" aria-label="Sucursales">
          {stores.map((option, index) => {
            const active = option.id === activeId;
            return (
              <button
                key={option.id}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                tabIndex={-1}
                className={styles.option}
                disabled={busy}
                onClick={() => void choose(option.id)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
              >
                <span className={styles.optionText}>
                  <span className={styles.optionName}>{option.name}</span>
                  <span className={styles.optionMetaRow}>
                    <span className={styles.optionMeta}>{ROLE_LABELS[option.role]}</span>
                    {option.is_primary && (
                      <span className={styles.optionPrimary}>Principal</span>
                    )}
                  </span>
                </span>
                {active && <Check className={styles.check} aria-hidden="true" />}
              </button>
            );
          })}

          {archivedStores.length > 0 && (
            <div className={styles.archivedGroup} role="group" aria-label="Sucursales archivadas">
              <p className={styles.archivedHeading}>Archivadas</p>
              {archivedStores.map((option, offset) => {
                const index = stores.length + offset;
                return (
                  <button
                    key={option.id}
                    ref={(node) => {
                      optionRefs.current[index] = node;
                    }}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    className={styles.option}
                    disabled={busy}
                    onClick={() => selectArchived(option)}
                    onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  >
                    <span className={styles.optionText}>
                      <span className={styles.optionName}>{option.name}</span>
                      <span className={styles.optionMetaRow}>
                        <span className={styles.archivedBadge}>Archivada</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {error !== null && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
