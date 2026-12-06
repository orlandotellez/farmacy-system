/* Cart state for the point of sale: lines capped by available stock plus the
   totals and the prescription requirement derived from them. */

import { useCallback, useMemo, useState } from "react";
import type { Medicine } from "@/lib/api";

export interface PosCartLine {
  medicine: Medicine;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface CartEntry {
  medicine: Medicine;
  quantity: number;
}

export interface UsePosCartResult {
  lines: PosCartLine[];
  itemCount: number;
  subtotal: number;
  total: number;
  requiresPrescription: boolean;
  add(medicine: Medicine): void;
  increment(medicineId: string): void;
  decrement(medicineId: string): void;
  setQuantity(medicineId: string, quantity: number): void;
  remove(medicineId: string): void;
  clear(): void;
}

function clampQuantity(medicine: Medicine, quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  const ceiling = Math.max(medicine.stock, 1);
  return Math.min(Math.max(Math.trunc(quantity), 1), ceiling);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function usePosCart(): UsePosCartResult {
  const [entries, setEntries] = useState<CartEntry[]>([]);

  const add = useCallback((medicine: Medicine) => {
    if (medicine.stock <= 0) return;
    setEntries((current) => {
      const existing = current.find((entry) => entry.medicine.id === medicine.id);
      if (!existing) return [...current, { medicine, quantity: 1 }];
      return current.map((entry) =>
        entry.medicine.id === medicine.id
          ? { medicine, quantity: clampQuantity(medicine, entry.quantity + 1) }
          : entry,
      );
    });
  }, []);

  const increment = useCallback((medicineId: string) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.medicine.id === medicineId
          ? { ...entry, quantity: clampQuantity(entry.medicine, entry.quantity + 1) }
          : entry,
      ),
    );
  }, []);

  const decrement = useCallback((medicineId: string) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.medicine.id === medicineId
          ? { ...entry, quantity: clampQuantity(entry.medicine, entry.quantity - 1) }
          : entry,
      ),
    );
  }, []);

  const setQuantity = useCallback((medicineId: string, quantity: number) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.medicine.id === medicineId
          ? { ...entry, quantity: clampQuantity(entry.medicine, quantity) }
          : entry,
      ),
    );
  }, []);

  const remove = useCallback((medicineId: string) => {
    setEntries((current) => current.filter((entry) => entry.medicine.id !== medicineId));
  }, []);

  const clear = useCallback(() => {
    setEntries([]);
  }, []);

  const lines = useMemo<PosCartLine[]>(
    () =>
      entries.map((entry) => ({
        medicine: entry.medicine,
        quantity: entry.quantity,
        unitPrice: entry.medicine.sale_price,
        lineTotal: roundMoney(entry.medicine.sale_price * entry.quantity),
      })),
    [entries],
  );

  return useMemo(() => {
    const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));

    return {
      lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal,
      total: subtotal,
      requiresPrescription: lines.some((line) => line.medicine.requires_prescription),
      add,
      increment,
      decrement,
      setQuantity,
      remove,
      clear,
    };
  }, [lines, add, increment, decrement, setQuantity, remove, clear]);
}
