/* Staff detail panel: identity, role, verification state and the edit/delete footer. */

import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { User } from "@/lib/api";
import { formatDate } from "@/lib/utils/format";
import { SELF_DELETE_TITLE } from "./userGuard";

export interface UserPanelProps {
  open: boolean;
  user: User | null;
  isSelf: boolean;
  onClose(): void;
  onEdit(user: User): void;
  onDelete(user: User): void;
}

export function UserPanel({ open, user, isSelf, onClose, onEdit, onDelete }: UserPanelProps) {
  if (!user) return null;

  const sections: DetailSection[] = [
    {
      items: [
        { label: "Nombre", value: user.name },
        { label: "Correo", value: user.email },
        { label: "Rol", value: ROLE_LABELS[user.role] },
        { label: "Teléfono", value: user.phone ?? null },
      ],
    },
    {
      title: "Cuenta",
      items: [
        {
          label: "Verificado",
          value: user.email_verified ? (
            <Badge tone="success">Verificado</Badge>
          ) : (
            <Badge tone="warning">Sin verificar</Badge>
          ),
        },
        { label: "Alta", value: formatDate(user.created_at) },
      ],
    },
  ];

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      size="sm"
      title={user.name}
      subtitle={ROLE_LABELS[user.role]}
      footer={
        <>
          <span title={isSelf ? SELF_DELETE_TITLE : `Eliminar ${user.name}`}>
            <Button
              type="button"
              variant="danger"
              disabled={isSelf}
              onClick={() => onDelete(user)}
            >
              Eliminar
            </Button>
          </span>
          <Button type="button" variant="primary" onClick={() => onEdit(user)}>
            Editar
          </Button>
        </>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
