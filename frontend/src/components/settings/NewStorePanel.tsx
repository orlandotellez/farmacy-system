/* New branch form of the Ajustes store switcher: name required, address and phone optional, created
   for the business of the session and then listed as a live branch. */

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { ApiError, businessApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth/store";
import { Button, Input, SlidePanel, useToast } from "@/components/ui";
import styles from "./NewStorePanel.module.css";

const EMPTY_NAME_MESSAGE = "Escribí el nombre de la nueva sucursal.";
const DUPLICATED_NAME_MESSAGE = "Ya existe una sucursal con ese nombre en el negocio";
const FORBIDDEN_MESSAGE = "Solo el administrador de la sucursal principal puede gestionar sucursales";
const FAILED_MESSAGE = "No se pudo crear la sucursal. Revisá la conexión e intentá de nuevo.";

function createErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    if (cause.status === 409) return DUPLICATED_NAME_MESSAGE;
    if (cause.status === 403) return FORBIDDEN_MESSAGE;
    const message = cause.message.trim();
    if (message !== "") return message;
  }
  return FAILED_MESSAGE;
}

export interface NewStorePanelProps {
  open: boolean;
  onClose(): void;
}

export function NewStorePanel({ open, onClose }: NewStorePanelProps) {
  const toast = useToast();
  const loadStores = useAuthStore((state) => state.loadStores);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setName("");
    setAddress("");
    setPhone("");
    setSaving(false);
    setError(null);
  }, [open]);

  function close(): void {
    if (saving) return;
    onClose();
  }

  async function create(event?: FormEvent): Promise<void> {
    event?.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    if (trimmedName === "") {
      setError(EMPTY_NAME_MESSAGE);
      return;
    }

    const trimmedAddress = address.trim();
    const trimmedPhone = phone.trim();
    setSaving(true);
    setError(null);
    try {
      const created = await businessApi.createStore({
        name: trimmedName,
        address: trimmedAddress === "" ? undefined : trimmedAddress,
        phone: trimmedPhone === "" ? undefined : trimmedPhone,
      });
      await loadStores();
      toast.success("Sucursal creada", `${created.name} ya aparece en el selector de sucursales.`);
      onClose();
    } catch (cause) {
      setSaving(false);
      setError(createErrorMessage(cause));
    }
  }

  return (
    <SlidePanel
      open={open}
      onClose={close}
      size="sm"
      title="Nueva sucursal"
      subtitle="Se suma al negocio con su propio inventario, ventas y reportes."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" variant="primary" loading={saving} onClick={() => void create()}>
            Crear sucursal
          </Button>
        </>
      }
    >
      <form className={styles.form} onSubmit={(event) => void create(event)}>
        <Input
          label="Nombre de la sucursal"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Sucursal Centro"
          autoFocus
          required
        />
        <Input
          label="Dirección"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Opcional"
        />
        <Input
          label="Teléfono"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Opcional"
        />
        {error !== null && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </form>
    </SlidePanel>
  );
}
