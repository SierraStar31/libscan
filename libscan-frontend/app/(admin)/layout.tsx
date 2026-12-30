import { AppShell } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/guard";

export const instant = false;

export default async function AdminAreaLayout({ children }: LayoutProps<"/">) {
  const user = await requireRole(["STAFF", "ADMIN"]);

  return (
    <AppShell
      user={{ name: user.name, role: user.role }}
    >
      {children}
    </AppShell>
  );
}
