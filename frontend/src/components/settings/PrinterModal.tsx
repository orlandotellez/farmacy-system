/* Printer create/edit dialog: connection type drives address and port, and the
   form maps onto the discriminated payload union the printers API expects. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, printersApi } from "@/lib/api";
import type {
  PaperWidth,
  Printer,
  PrinterCodepage,
  PrinterConnection,
  PrinterPayload,
  PrinterProfile,
  PrinterRole,
  PrinterUpdatePayload,
} from "@/lib/api";
import { Button, Input, Modal, Select, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import styles from "./PrinterModal.module.css";

export interface PrinterModalProps {
  open: boolean;
  printer: Printer | null;
  onClose(): void;
  onSaved(): void;
}

interface PrinterFormState {
  name: string;
  connection_type: PrinterConnection;
  address: string;
  port: string;
  paper_width: string;
  profile: PrinterProfile;
  codepage: PrinterCodepage;
  default_copies: string;
  role: PrinterRole;
  auto_cut: boolean;
  open_cash_drawer: boolean;
  is_active: boolean;
}

type FlagField = "auto_cut" | "open_cash_drawer" | "is_active";

type FieldErrors = Partial<Record<"name" | "address" | "port" | "default_copies" | "cashDrawer", string>>;

const CONNECTION_OPTIONS: SelectOption[] = [
  { value: "net", label: "Red (TCP/IP)" },
  { value: "usb", label: "USB" },
  { value: "bluetooth", label: "Bluetooth" },
];

const PAPER_WIDTH_OPTIONS: SelectOption[] = [
  { value: "58", label: "58 mm" },
  { value: "80", label: "80 mm" },
];

const PROFILE_OPTIONS: SelectOption[] = [
  { value: "escpos", label: "ESC/POS" },
  { value: "star_line", label: "Star Line" },
];

const CODEPAGES: PrinterCodepage[] = ["CP850", "CP858", "CP1252", "ISO-8859-1"];

const CODEPAGE_OPTIONS: SelectOption[] = CODEPAGES.map((codepage) => ({
  value: codepage,
  label: codepage,
}));

const ROLE_OPTIONS: SelectOption[] = [
  { value: "receipt", label: "Recibo" },
  { value: "kitchen", label: "Comanda" },
  { value: "both", label: "Recibo y comanda" },
];

const EMPTY_FORM: PrinterFormState = {
  name: "",
  connection_type: "net",
  address: "",
  port: "9100",
  paper_width: "80",
  profile: "escpos",
  codepage: "ISO-8859-1",
  default_copies: "1",
  role: "receipt",
  auto_cut: true,
  open_cash_drawer: false,
  is_active: true,
};

const IPV4_PATTERN = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)$/;
const ADDRESS_LABELS: Record<PrinterConnection, string> = {
  net: "Dirección IP *",
  usb: "Dispositivo USB *",
  bluetooth: "Dispositivo Bluetooth *",
};
const ADDRESS_PLACEHOLDERS: Record<PrinterConnection, string> = {
  net: "192.168.1.50",
  usb: "/dev/usb/lp0",
  bluetooth: "00:11:22:33:44:55",
};

function parseNumber(value: string): number | null {
  const normalized = value.trim();
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function toConnection(value: string): PrinterConnection {
  if (value === "usb") return "usb";
  if (value === "bluetooth") return "bluetooth";
  return "net";
}

function toProfile(value: string): PrinterProfile {
  return value === "star_line" ? "star_line" : "escpos";
}

function toCodepage(value: string): PrinterCodepage {
  return CODEPAGES.find((codepage) => codepage === value) ?? "ISO-8859-1";
}

function toRole(value: string): PrinterRole {
  if (value === "kitchen") return "kitchen";
  if (value === "both") return "both";
  return "receipt";
}

function toPaperWidth(value: string): PaperWidth {
  return value === "58" ? 58 : 80;
}

function formFromPrinter(printer: Printer): PrinterFormState {
  return {
    name: printer.name,
    connection_type: printer.connection_type,
    address: printer.address,
    port: printer.port === null ? "9100" : String(printer.port),
    paper_width: String(printer.paper_width),
    profile: printer.profile,
    codepage: toCodepage(printer.codepage),
    default_copies: String(printer.default_copies),
    role: printer.role,
    auto_cut: printer.auto_cut,
    open_cash_drawer: printer.open_cash_drawer,
    is_active: printer.is_active,
  };
}

function validate(form: PrinterFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();
  const address = form.address.trim();

  if (name.length === 0) {
    errors.name = "Ingresá el nombre de la impresora.";
  } else if (name.length > 60) {
    errors.name = "El nombre no puede superar los 60 caracteres.";
  }

  if (address.length === 0) {
    errors.address = "Ingresá el destino de la impresora.";
  } else if (form.connection_type === "net" && !IPV4_PATTERN.test(address)) {
    errors.address = "Ingresá una dirección IPv4 válida, por ejemplo 192.168.1.50.";
  }

  if (form.connection_type === "net") {
    const port = parseNumber(form.port);
    if (port === null) {
      errors.port = "Ingresá el puerto TCP de la impresora.";
    } else if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.port = "El puerto debe ser un entero entre 1 y 65535.";
    }
  }

  const copies = parseNumber(form.default_copies);
  if (copies === null || !Number.isInteger(copies) || copies < 1 || copies > 10) {
    errors.default_copies = "Las copias deben ser un entero entre 1 y 10.";
  }

  if (form.open_cash_drawer && form.role === "kitchen") {
    errors.cashDrawer = "La gaveta solo aplica a impresoras de recibo.";
  }

  return errors;
}

function basePayloadFields(form: PrinterFormState) {
  return {
    name: form.name.trim(),
    role: form.role,
    paper_width: toPaperWidth(form.paper_width),
    profile: form.profile,
    codepage: form.codepage,
    auto_cut: form.auto_cut,
    open_cash_drawer: form.open_cash_drawer,
    default_copies: parseNumber(form.default_copies) ?? 1,
    is_active: form.is_active,
  };
}

function buildCreatePayload(form: PrinterFormState): PrinterPayload {
  const base = basePayloadFields(form);
  const address = form.address.trim();

  if (form.connection_type === "net") {
    return { ...base, connection_type: "net", address, port: parseNumber(form.port) ?? 0 };
  }

  if (form.connection_type === "usb") return { ...base, connection_type: "usb", address };

  return { ...base, connection_type: "bluetooth", address };
}

function buildUpdatePayload(form: PrinterFormState): PrinterUpdatePayload {
  const base = basePayloadFields(form);

  return {
    ...base,
    connection_type: form.connection_type,
    address: form.address.trim(),
    port: form.connection_type === "net" ? (parseNumber(form.port) ?? null) : null,
  };
}

export function PrinterModal({ open, printer, onClose, onSaved }: PrinterModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<PrinterFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(printer ? formFromPrinter(printer) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, printer]);

  function updateText(field: "name" | "address" | "port" | "default_copies", value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setServerError(null);
  }

  function updateFlag(field: FlagField, value: boolean) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, cashDrawer: undefined }));
    setServerError(null);
  }

  function updateConnection(value: string) {
    const connection = toConnection(value);
    setForm((current) => ({
      ...current,
      connection_type: connection,
      address: connection === current.connection_type ? current.address : "",
      port: connection === "net" ? current.port : "",
    }));
    setErrors((current) => ({ ...current, address: undefined, port: undefined }));
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setServerError(null);

    try {
      if (printer) await printersApi.update(printer.id, buildUpdatePayload(form));
      else await printersApi.create(buildCreatePayload(form));

      toast.success(printer ? "Impresora actualizada" : "Impresora creada", form.name.trim());
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo guardar la impresora.");
    } finally {
      setSaving(false);
    }
  }

  const isNetwork = form.connection_type === "net";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={printer ? "Editar impresora" : "Nueva impresora"}
      subtitle={
        printer
          ? "Actualizá la configuración de la impresora y guardá los cambios."
          : "Configurá la conexión y el perfil de la impresora de la sucursal."
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Guardar
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate>
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Conexión</h3>
          <div className={styles.grid}>
            <Input
              label="Nombre *"
              value={form.name}
              error={errors.name}
              autoComplete="off"
              placeholder="Impresora de caja"
              onChange={(event) => updateText("name", event.target.value)}
            />
            <Select
              label="Tipo de conexión"
              options={CONNECTION_OPTIONS}
              value={form.connection_type}
              onChange={updateConnection}
            />
            <Input
              label={ADDRESS_LABELS[form.connection_type]}
              value={form.address}
              error={errors.address}
              autoComplete="off"
              placeholder={ADDRESS_PLACEHOLDERS[form.connection_type]}
              onChange={(event) => updateText("address", event.target.value)}
            />
            {isNetwork ? (
              <Input
                label="Puerto *"
                type="number"
                min={1}
                max={65535}
                step={1}
                inputMode="numeric"
                value={form.port}
                error={errors.port}
                hint="Puerto TCP de la impresora, normalmente 9100."
                onChange={(event) => updateText("port", event.target.value)}
              />
            ) : null}
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Papel y perfil</h3>
          <div className={styles.grid}>
            <Select
              label="Ancho de papel"
              options={PAPER_WIDTH_OPTIONS}
              value={form.paper_width}
              onChange={(value) => {
                setForm((current) => ({ ...current, paper_width: value }));
                setServerError(null);
              }}
            />
            <Select
              label="Perfil"
              options={PROFILE_OPTIONS}
              value={form.profile}
              onChange={(value) => {
                setForm((current) => ({ ...current, profile: toProfile(value) }));
                setServerError(null);
              }}
            />
            <Select
              label="Codepage"
              options={CODEPAGE_OPTIONS}
              value={form.codepage}
              onChange={(value) => {
                setForm((current) => ({ ...current, codepage: toCodepage(value) }));
                setServerError(null);
              }}
            />
            <Select
              label="Función"
              options={ROLE_OPTIONS}
              value={form.role}
              onChange={(value) => {
                setForm((current) => ({ ...current, role: toRole(value) }));
                setErrors((current) => ({ ...current, cashDrawer: undefined }));
                setServerError(null);
              }}
            />
            <Input
              label="Copias por defecto"
              type="number"
              min={1}
              max={10}
              step={1}
              inputMode="numeric"
              value={form.default_copies}
              error={errors.default_copies}
              onChange={(event) => updateText("default_copies", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Comportamiento</h3>
          <div className={styles.checkboxes}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.auto_cut}
                onChange={(event) => updateFlag("auto_cut", event.target.checked)}
              />
              <span>Corte automático de papel</span>
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.open_cash_drawer}
                onChange={(event) => updateFlag("open_cash_drawer", event.target.checked)}
              />
              <span>Abrir gaveta de efectivo</span>
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => updateFlag("is_active", event.target.checked)}
              />
              <span>Impresora activa</span>
            </label>
          </div>
          {errors.cashDrawer ? (
            <p className={styles.fieldError} role="alert">
              {errors.cashDrawer}
            </p>
          ) : null}
        </section>
      </form>
    </Modal>
  );
}
