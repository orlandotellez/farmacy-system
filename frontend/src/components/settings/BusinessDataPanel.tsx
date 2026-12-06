/* Data of the active branch: name, address and phone edited through the business API, the primary
   branch label, and the archive action guarded by the ELIMINAR confirmation word. */

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { MapPin, Trash2 } from "lucide-react";

import { ApiError, businessApi } from "@/lib/api";
import { ArchiveSessionError, useAuthStore } from "@/lib/auth/store";
import { Badge, Button, Input, Modal, SlidePanel, useToast } from "@/components/ui";
import { useCanManageStores } from "./useCanManageStores";
import styles from "./BusinessDataPanel.module.css";

const ARCHIVE_WORD = "ELIMINAR";
const EMPTY_NAME_MESSAGE = "Escribí el nombre de la sucursal.";
const DUPLICATED_NAME_MESSAGE = "Ya existe una sucursal con ese nombre en el negocio";
const FORBIDDEN_MESSAGE = "Solo el administrador de la sucursal principal puede gestionar sucursales";
const MISSING_STORE_MESSAGE = "No encontramos esa sucursal. Recargá la página e intentá de nuevo.";
const UPDATE_FAILED_MESSAGE = "No se pudieron guardar los datos de la sucursal.";
const ARCHIVE_PRIMARY_MESSAGE =
  "No se puede archivar la sucursal principal del negocio: el negocio perdería su identidad y su licencia";
const ARCHIVE_FAILED_MESSAGE = "No se pudo archivar la sucursal.";
const ARCHIVE_NO_PRIMARY_MESSAGE =
  "Se archivó la sucursal, pero no hay una sucursal principal a la que volver. Elegí otra sucursal para seguir trabajando.";
const ARCHIVE_SWITCH_FAILED_MESSAGE =
  "Se archivó la sucursal, pero la sesión no cambió a la sucursal principal. Elegí otra sucursal para seguir trabajando.";
const SAVED_MESSAGE = "Datos de la sucursal guardados.";

interface PanelMessage {
  tone: "success" | "error";
  text: string;
}

function updateErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    if (cause.status === 409) return DUPLICATED_NAME_MESSAGE;
    if (cause.status === 403) return FORBIDDEN_MESSAGE;
    if (cause.status === 404) return MISSING_STORE_MESSAGE;
    const message = cause.message.trim();
    if (message !== "") return message;
  }
  return UPDATE_FAILED_MESSAGE;
}

function archiveErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    if (cause.status === 403) return FORBIDDEN_MESSAGE;
    if (cause.status === 404) return MISSING_STORE_MESSAGE;
    const message = cause.message.trim();
    if (cause.code === "STORE_PRIMARY_ARCHIVE_FORBIDDEN") {
      return message !== "" ? message : ARCHIVE_PRIMARY_MESSAGE;
    }
    if (message !== "") return message;
  }
  return ARCHIVE_FAILED_MESSAGE;
}

function adoptStoreIdentity(
  storeId: string,
  identity: { name: string; address: string; phone: string },
): void {
  const current = useAuthStore.getState().store;
  if (current === null || current.id !== storeId) return;
  useAuthStore.setState({ store: { ...current, ...identity } });
}

export interface BusinessDataPanelProps {
  open: boolean;
  onClose(): void;
}

export function BusinessDataPanel({ open, onClose }: BusinessDataPanelProps) {
  const toast = useToast();
  const sessionStore = useAuthStore((state) => state.store);
  const stores = useAuthStore((state) => state.stores);
  const loadStores = useAuthStore((state) => state.loadStores);
  const archiveStore = useAuthStore((state) => state.archiveStore);
  const canManage = useCanManageStores();

  const storeId = sessionStore?.id ?? null;
  const activeEntry = stores.find((entry) => entry.id === storeId) ?? null;
  const isPrimary = activeEntry?.is_primary ?? true;
  const branchName = activeEntry?.name ?? sessionStore?.name ?? "";

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<PanelMessage | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const current = useAuthStore.getState().store;
    setName(current?.name ?? "");
    setAddress(current?.address ?? "");
    setPhone(current?.phone ?? "");
    setMessage(null);
    setConfirming(false);
    setConfirmWord("");
    setArchiveError(null);
    setArchiving(false);
    void loadStores();
  }, [open, storeId, loadStores]);

  function close(): void {
    if (saving || archiving) return;
    onClose();
  }

  async function save(event?: FormEvent): Promise<void> {
    event?.preventDefault();
    if (storeId === null || saving) return;

    const trimmedName = name.trim();
    if (trimmedName === "") {
      setMessage({ tone: "error", text: EMPTY_NAME_MESSAGE });
      return;
    }

    const trimmedAddress = address.trim();
    const trimmedPhone = phone.trim();
    setSaving(true);
    setMessage(null);
    try {
      await businessApi.updateStore(storeId, {
        name: trimmedName,
        address: trimmedAddress === "" ? null : trimmedAddress,
        phone: trimmedPhone === "" ? null : trimmedPhone,
      });
      adoptStoreIdentity(storeId, {
        name: trimmedName,
        address: trimmedAddress,
        phone: trimmedPhone,
      });
      await loadStores();
      setMessage({ tone: "success", text: SAVED_MESSAGE });
    } catch (cause) {
      setMessage({ tone: "error", text: updateErrorMessage(cause) });
    } finally {
      setSaving(false);
    }
  }

  async function confirmArchive(): Promise<void> {
    if (storeId === null || archiving) return;
    setArchiving(true);
    setArchiveError(null);
    try {
      await archiveStore(storeId);
      setConfirming(false);
      onClose();
      toast.success("Sucursal archivada", `${branchName} queda como historial de sólo lectura.`);
    } catch (cause) {
      if (cause instanceof ArchiveSessionError) {
        setConfirming(false);
        onClose();
        toast.error(
          "Sucursal archivada con la sesión pendiente",
          cause.failure === "no_primary" ? ARCHIVE_NO_PRIMARY_MESSAGE : ARCHIVE_SWITCH_FAILED_MESSAGE,
        );
        return;
      }
      setArchiveError(archiveErrorMessage(cause));
    } finally {
      setArchiving(false);
    }
  }

  const confirmed = confirmWord.trim() === ARCHIVE_WORD;

  return (
    <SlidePanel
      open={open}
      onClose={() => {
        if (confirming) return;
        close();
      }}
      size="md"
      title="Datos de la sucursal"
      subtitle={
        isPrimary ? "Sucursal principal del negocio." : "Sucursal del negocio."
      }
      footer={
        canManage ? (
          <>
            <Button type="button" variant="secondary" onClick={close} disabled={saving}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" loading={saving} onClick={() => void save()}>
              Guardar cambios
            </Button>
          </>
        ) : null
      }
    >
      <div className={styles.identity}>
        <span className={styles.branchName}>{branchName}</span>
        <Badge tone={isPrimary ? "primary" : "neutral"}>
          {isPrimary ? "Sucursal principal" : "Sucursal"}
        </Badge>
      </div>

      <form className={styles.form} onSubmit={(event) => void save(event)}>
        <Input
          label="Nombre de la sucursal"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Sucursal Centro"
          readOnly={!canManage}
          required
        />
        <Input
          label="Dirección"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Opcional"
          readOnly={!canManage}
        />
        <Input
          label="Teléfono"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Opcional"
          readOnly={!canManage}
        />

        {message !== null && (
          <p className={message.tone === "error" ? styles.error : styles.success} role="alert">
            {message.text}
          </p>
        )}
      </form>

      {!isPrimary && (
        <section className={styles.archive} aria-labelledby="settings-store-archive">
          <div className={styles.archiveHead}>
            <h3 className={styles.archiveTitle} id="settings-store-archive">
              <Trash2 size={16} aria-hidden="true" />
              Archivar sucursal
            </h3>
            <span className={styles.archiveScope}>Queda como historial</span>
          </div>
          <p className={styles.archiveHint}>
            Al archivar {branchName === "" ? "esta sucursal" : branchName} deja de ofrecerse para vender y
            editar, y sus ventas quedan como historial de sólo lectura.
          </p>
          {canManage && (
            <Button
              type="button"
              variant="danger"
              icon={Trash2}
              onClick={() => {
                setArchiveError(null);
                setConfirmWord("");
                setConfirming(true);
              }}
            >
              Archivar sucursal
            </Button>
          )}
        </section>
      )}

      {isPrimary && (
        <p className={styles.note}>
          <MapPin size={14} aria-hidden="true" />
          La sucursal principal no se puede archivar: el negocio perdería su identidad y su licencia.
        </p>
      )}

      <Modal
        open={confirming}
        onClose={() => {
          if (!archiving) setConfirming(false);
        }}
        size="sm"
        title="Archivar sucursal"
        subtitle="La sucursal queda como historial de sólo lectura."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirming(false)}
              disabled={archiving}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={archiving}
              disabled={!confirmed}
              onClick={() => void confirmArchive()}
            >
              Sí, archivar sucursal
            </Button>
          </>
        }
      >
        <div className={styles.confirm}>
          <p className={styles.confirmText}>
            Al archivar {branchName === "" ? "esta sucursal" : branchName} no se puede vender, editar ni
            cambiar a ella, y sus ventas quedan como historial de sólo lectura.
          </p>
          <Input
            label={`Escribí ${ARCHIVE_WORD} para confirmar`}
            value={confirmWord}
            onChange={(event) => setConfirmWord(event.target.value)}
            placeholder={ARCHIVE_WORD}
            autoComplete="off"
            autoFocus
            disabled={archiving}
          />
          {archiveError !== null && (
            <p className={styles.error} role="alert">
              {archiveError}
            </p>
          )}
        </div>
      </Modal>
    </SlidePanel>
  );
}
