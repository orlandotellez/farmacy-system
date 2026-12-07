/* Fallback screen for unknown routes inside the application shell. */

import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

import { Card, EmptyState } from "@/components/ui";

export function NotFound() {
  return (
    <Card padded>
      <EmptyState
        icon={Compass}
        title="No encontramos esta pantalla"
        message="La ruta que abriste no existe o cambió de lugar."
        action={<Link to="/pos">Volver al punto de venta</Link>}
      />
    </Card>
  );
}
