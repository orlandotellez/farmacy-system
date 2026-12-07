/* Medicine picker: server-side search input feeding a searchable select over the
   medicines catalogue, keeping the chosen label stable across searches. */

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ApiError, medicinesApi } from "@/lib/api";
import { Input, Select } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import styles from "./MedicinePicker.module.css";

const SEARCH_DEBOUNCE_MS = 250;
const RESULT_LIMIT = 50;
const LOAD_ERROR = "No se pudo cargar el catálogo";

export interface MedicinePickerProps {
  label: string;
  value: string;
  onChange(value: string): void;
  error?: string;
  disabled?: boolean;
  initialLabel?: string;
}

export function MedicinePicker({
  label,
  value,
  onChange,
  error,
  disabled = false,
  initialLabel,
}: MedicinePickerProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [found, setFound] = useState<SelectOption[]>([]);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setLoadError(null);

    medicinesApi
      .list({ search: debouncedSearch.length > 0 ? debouncedSearch : undefined, limit: RESULT_LIMIT })
      .then((result) => {
        if (cancelled) return;
        setFound(
          result.data.map((medicine) => ({
            value: medicine.id,
            label: medicine.commercial_name,
          })),
        );
        setLabels((current) => {
          const next = { ...current };
          for (const medicine of result.data) next[medicine.id] = medicine.commercial_name;
          return next;
        });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setFound([]);
        setLoadError(cause instanceof ApiError ? cause.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  useEffect(() => {
    if (value.length === 0 || initialLabel === undefined) return;
    setLabels((current) =>
      current[value] === undefined ? { ...current, [value]: initialLabel } : current,
    );
  }, [value, initialLabel]);

  const options = useMemo<SelectOption[]>(() => {
    if (value.length === 0) return found;
    if (found.some((option) => option.value === value)) return found;
    const selectedLabel = labels[value];
    return selectedLabel ? [{ value, label: selectedLabel }, ...found] : found;
  }, [found, labels, value]);

  return (
    <div className={styles.picker}>
      <Input
        label="Buscar medicamento"
        type="search"
        icon={Search}
        autoComplete="off"
        placeholder="Nombre, principio activo o código…"
        value={search}
        disabled={disabled}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Select
        label={label}
        options={options}
        value={value}
        searchable
        disabled={disabled}
        placeholder={loading ? "Buscando…" : "Seleccionar medicamento…"}
        error={loadError ?? error}
        onChange={onChange}
      />
    </div>
  );
}
