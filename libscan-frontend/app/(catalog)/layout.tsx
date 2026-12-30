import { AppShell } from "@/components/shell/app-shell";
import { getSessionUser } from "@/lib/auth/guard";

export const instant = false;

export default async function CatalogLayout({ children }: LayoutProps<"/">) {
  const user = await getSessionUser();

  return (
    <AppShell
      user={user ? { name: user.name, role: user.role } : null}
    >
      {children}
    </AppShell>
  );
}
