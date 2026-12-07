/* Store management capability for the settings screens: only the business administrator creates,
   renames or archives branches, and the backend enforces the same rule. */

import { useAuthStore } from "@/lib/auth/store";

export function useCanManageStores(): boolean {
  return useAuthStore((state) => state.user?.role === "admin");
}
