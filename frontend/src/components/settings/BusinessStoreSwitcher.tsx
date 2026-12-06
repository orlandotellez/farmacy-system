/* Branch switcher of the Ajustes header: business and active branch, the live branches that change
   the session through the auth store, the archived ones that open their read-only history, and the
   entry to the new branch form. */

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown, Loader2, Plus, Store as StoreIcon } from "lucide-react";

import { ApiError } from "@/lib/api";
import type { BusinessStore, Role } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";
import { cx } from "@/lib/utils/cx";
import menuStyles from "@/components/layout/StoreSelector.module.css";
import { ArchivedStoreHistory } from "@/components/reports/ArchivedStoreHistory";
import { NewStorePanel } from "./NewStorePanel";
import { useCanManageStores } from "./useCanManageStores";
import styles from "./BusinessStoreSwitcher.module.css";

const PRIMARY_LABEL = "Sucursal principal";
const BRANCH_LABEL = "Sucursal";
const ACCESS_DENIED_MESSAGE = "No tenés acceso a esa sucursal.";
const SWITCH_FAILED_MESSAGE = "No se pudo cambiar de sucursal.";

interface SwitcherOption {
  id: string;
  name: string;
  is_primary: boolean;
  role: Role | null;
  business_name: string | null;
}

function switchErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError && (cause.code === "STORE_ACCESS_DENIED" || cause.status === 403)) {
    return ACCESS_DENIED_MESSAGE;
  }
  if (cause instanceof Error && cause.message.trim().length > 0) return cause.message;
  return SWITCH_FAILED_MESSAGE;
}

export function BusinessStoreSwitcher() {
  const user = useAuthStore((state) => state.user);
  const store = useAuthStore((state) => state.store);
  const stores = useAuthStore((state) => state.stores);
  const archivedStores = useAuthStore((state) => state.archivedStores);
  const switchingStoreId = useAuthStore((state) => state.switchingStoreId);
  const loadStores = useAuthStore((state) => state.loadStores);
  const switchStore = useAuthStore((state) => state.switchStore);
  const canManage = useCanManageStores();

  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<BusinessStore | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pendingFocus = useRef<number | null>(null);

  const activeId = store?.id ?? null;
  const busy = switchingStoreId !== null;
  const options: SwitcherOption[] =
    stores.length > 0
      ? stores.map((entry) => ({
          id: entry.id,
          name: entry.name,
          is_primary: entry.is_primary,
          role: entry.role,
          business_name: entry.business_name,
        }))
      : store !== null
        ? [
            {
              id: store.id,
              name: store.name,
              is_primary: true,
              role: user?.role ?? null,
              business_name: null,
            },
          ]
        : [];

  const activeOption = options.find((option) => option.id === activeId) ?? null;
  const activeName = activeOption?.name ?? store?.name ?? PRIMARY_LABEL;
  const branchLabel = activeOption === null || activeOption.is_primary ? PRIMARY_LABEL : BRANCH_LABEL;
  const businessName = (activeOption?.business_name ?? options[0]?.business_name ?? "").trim();
  const interactive = options.length > 1 || archivedStores.length > 0 || canManage;
  const addIndex = options.length + archivedStores.length;
  const itemCount = addIndex + (canManage ? 1 : 0);
  const triggerLabel =
    businessName === ""
      ? `Sucursal activa: ${activeName} — ${branchLabel}`
      : `Sucursal activa: ${activeName} — ${branchLabel} (${businessName})`;

  useEffect(() => {
    if (!open) return;
    void loadStores();
  }, [open, loadStores]);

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
    if (index === null || itemCount === 0) return;
    const target = index < 0 ? itemCount - 1 : Math.min(index, itemCount - 1);
    itemRefs.current[target]?.focus();
  }, [open, itemCount]);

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
    if (itemCount === 0) return;
    const next = (from + step + itemCount) % itemCount;
    itemRefs.current[next]?.focus();
  }

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>): void {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    if (!open) {
      openList(step === 1 ? 0 : -1);
      return;
    }
    moveFocus(step === 1 ? -1 : itemCount, step);
  }

  function handleItemKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number): void {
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
        itemRefs.current[0]?.focus();
        return;
      case "End":
        event.preventDefault();
        itemRefs.current[itemCount - 1]?.focus();
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        return;
    }
  }

  function openCreate(): void {
    setError(null);
    setOpen(false);
    setCreating(true);
  }

  function selectArchived(entry: BusinessStore): void {
    setOpen(false);
    setError(null);
    setHistory(entry);
  }

  const identity = (
    <>
      <span className={styles.iconTile} aria-hidden="true">
        <StoreIcon size={16} />
      </span>
      <span className={styles.text}>
        {businessName !== "" && <span className={styles.business}>{businessName}</span>}
        <span className={styles.branchRow}>
          <span className={styles.name} title={activeName}>
            {activeName}
          </span>
          <span className={styles.branchKind}>{branchLabel}</span>
        </span>
      </span>
    </>
  );

  const list = open && (
    <div className={styles.popover} role="menu" aria-label="Sucursales">
      {options.map((option, index) => {
        const active = option.id === activeId;
        return (
          <button
            key={option.id}
            ref={(node) => {
              itemRefs.current[index] = node;
            }}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            tabIndex={-1}
            className={menuStyles.option}
            disabled={busy}
            onClick={() => void choose(option.id)}
            onKeyDown={(event) => handleItemKeyDown(event, index)}
          >
            <span className={menuStyles.optionText}>
              <span className={menuStyles.optionName}>{option.name}</span>
              <span className={menuStyles.optionMetaRow}>
                {option.role !== null && (
                  <span className={menuStyles.optionMeta}>{ROLE_LABELS[option.role]}</span>
                )}
                {option.is_primary && <span className={menuStyles.optionPrimary}>Principal</span>}
              </span>
            </span>
            {active && <Check className={menuStyles.check} aria-hidden="true" />}
          </button>
        );
      })}

      {archivedStores.length > 0 && (
        <div className={menuStyles.archivedGroup} role="group" aria-label="Sucursales archivadas">
          <p className={menuStyles.archivedHeading}>Archivadas</p>
          {archivedStores.map((entry, offset) => {
            const index = options.length + offset;
            return (
              <button
                key={entry.id}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={menuStyles.option}
                disabled={busy}
                onClick={() => selectArchived(entry)}
                onKeyDown={(event) => handleItemKeyDown(event, index)}
              >
                <span className={menuStyles.optionText}>
                  <span className={menuStyles.optionName}>{entry.name}</span>
                  <span className={menuStyles.optionMetaRow}>
                    <span className={menuStyles.archivedBadge}>Archivada</span>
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

      {canManage && (
        <button
          ref={(node) => {
            itemRefs.current[addIndex] = node;
          }}
          type="button"
          role="menuitem"
          tabIndex={-1}
          className={styles.add}
          onClick={openCreate}
          onKeyDown={(event) => handleItemKeyDown(event, addIndex)}
        >
          <Plus size={16} aria-hidden="true" />
          Agregar sucursal
        </button>
      )}
    </div>
  );

  return (
    <div className={styles.wrapper} ref={rootRef}>
      {interactive ? (
        <button
          ref={triggerRef}
          type="button"
          className={styles.trigger}
          onClick={() => setOpen((value) => !value)}
          onKeyDown={handleTriggerKeyDown}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={triggerLabel}
          disabled={busy}
        >
          {identity}
          {busy ? (
            <Loader2 className={cx(styles.chevron, menuStyles.spinner)} aria-hidden="true" />
          ) : (
            <ChevronDown
              className={cx(styles.chevron, open && styles.chevronOpen)}
              aria-hidden="true"
            />
          )}
        </button>
      ) : (
        <div className={styles.staticTrigger} role="group" aria-label={triggerLabel}>
          {identity}
        </div>
      )}

      {list}

      <NewStorePanel open={creating} onClose={() => setCreating(false)} />

      {history !== null && (
        <ArchivedStoreHistory
          storeId={history.id}
          storeName={history.name}
          isArchived
          isPrimary={history.is_primary}
          onClose={() => setHistory(null)}
        />
      )}
    </div>
  );
}
