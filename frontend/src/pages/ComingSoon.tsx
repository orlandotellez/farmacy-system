/* Placeholder screen shown for modules whose UI arrives in a later delivery. */

import { Card, EmptyState, PageTitle } from "@/components/ui";
import { Construction } from "lucide-react";

interface ComingSoonProps {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export function ComingSoon({ eyebrow, title, subtitle }: ComingSoonProps) {
  return (
    <>
      <PageTitle eyebrow={eyebrow} title={title} subtitle={subtitle} />

      <Card padded>
        <EmptyState
          icon={Construction}
          title="Pantalla en preparación"
          message="El backend de este módulo ya está operativo. La interfaz llega en la siguiente entrega del rediseño."
        />
      </Card>
    </>
  );
}
