/* Barcode and name search for the point of sale: debounced query, exact barcode
   scan on Enter and a compact result list that feeds the cart. */

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Barcode, PackageSearch, ScanLine } from "lucide-react";
import { ApiError, medicinesApi } from "@/lib/api";
import type { Medicine } from "@/lib/api";
import { Badge, EmptyState, ErrorState, Input, Skeleton } from "@/components/ui";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import styles from "./SaleSearch.module.css";

const DEBOUNCE_MS = 220;
const RESULT_LIMIT = 8;

export interface SaleSearchProps {
  onAdd(medicine: Medicine): void;
}

function describe(medicine: Medicine): string {
  const details = [medicine.concentration, medicine.presentation].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return details.length > 0 ? details.join(" · ") : "Sin concentración ni presentación";
}

export function SaleSearch({ onAdd }: SaleSearchProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debouncedQuery.length === 0) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    medicinesApi
      .list({ search: debouncedQuery, limit: RESULT_LIMIT, active: true })
      .then((page) => {
        if (!cancelled) setResults(page.data);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setResults([]);
        setError(
          ApiError.isApiError(cause) ? cause.message : "No se pudo buscar medicamentos en el catálogo.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, reloadToken]);

  function resetSearch() {
    setQuery("");
    setDebouncedQuery("");
    setResults([]);
    setNotice(null);
  }

  function commit(medicine: Medicine) {
    if (medicine.stock <= 0) {
      setNotice(`${medicine.commercial_name} no tiene stock disponible.`);
      inputRef.current?.focus();
      return;
    }
    onAdd(medicine);
    resetSearch();
    inputRef.current?.focus();
  }

  async function scan(value: string) {
    setScanning(true);
    setNotice(null);
    try {
      const medicine = await medicinesApi.getByBarcode(value);
      commit(medicine);
    } catch (cause) {
      if (ApiError.isApiError(cause) && cause.status === 404) {
        try {
          const page = await medicinesApi.list({ search: value, limit: 1, active: true });
          const top = page.data[0];
          if (top) commit(top);
          else setNotice(`Sin resultados para “${value}”.`);
        } catch (fallbackCause) {
          setNotice(
            ApiError.isApiError(fallbackCause)
              ? fallbackCause.message
              : "No se pudo buscar el medicamento.",
          );
        }
      } else {
        setNotice(
          ApiError.isApiError(cause) ? cause.message : "No se pudo leer el código de barras.",
        );
      }
    } finally {
      setScanning(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      const value = query.trim();
      if (value.length === 0 || scanning) return;
      void scan(value);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      resetSearch();
    }
  }

  const hasQuery = debouncedQuery.length > 0;

  return (
    <section className={styles.search} aria-label="Buscar medicamentos">
      <Input
        ref={inputRef}
        icon={Barcode}
        type="search"
        enterKeyHint="done"
        autoComplete="off"
        aria-label="Escanear o buscar un medicamento"
        placeholder="Escaneá o buscá un medicamento…"
        hint="Enter agrega al carrito · Esc limpia la búsqueda"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setNotice(null);
        }}
        onKeyDown={handleKeyDown}
      />

      {notice ? (
        <p className={styles.notice} role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}

      <div className={styles.panel} aria-busy={loading}>
        {loading ? (
          <div className={styles.skeletonList}>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className={styles.skeletonRow}>
                <Skeleton height="0.8rem" width="58%" />
                <Skeleton height="0.7rem" width="34%" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="No se pudo buscar en el catálogo"
            message={error}
            onRetry={() => setReloadToken((token) => token + 1)}
          />
        ) : !hasQuery ? (
          <EmptyState
            icon={ScanLine}
            title="Escaneá el código de barras"
            message="También podés escribir el nombre o el principio activo y presionar Enter."
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="Sin coincidencias"
            message={`No encontramos medicamentos para “${debouncedQuery}”.`}
          />
        ) : (
          <ul className={styles.list}>
            {results.map((medicine) => {
              const outOfStock = medicine.stock <= 0;
              return (
                <li key={medicine.id}>
                  <button
                    type="button"
                    className={styles.result}
                    disabled={outOfStock}
                    onClick={() => commit(medicine)}
                    aria-label={
                      outOfStock
                        ? `${medicine.commercial_name} sin stock, no se puede agregar`
                        : `Agregar ${medicine.commercial_name} al carrito`
                    }
                  >
                    <span className={styles.head}>
                      <span className={styles.name}>{medicine.commercial_name}</span>
                      <span className={styles.price}>{formatCurrency(medicine.sale_price)}</span>
                    </span>
                    <span className={styles.foot}>
                      <span className={styles.meta}>{describe(medicine)}</span>
                      <span className={styles.tags}>
                        {medicine.requires_prescription ? <Badge tone="rx">Rx</Badge> : null}
                        {medicine.is_controlled ? <Badge tone="warning">Controlado</Badge> : null}
                        <span className={styles.stock}>
                          {outOfStock ? "Sin stock" : `Stock ${formatNumber(medicine.stock)}`}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
