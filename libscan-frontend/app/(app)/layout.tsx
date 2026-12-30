import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/lib/auth/guard";

export const instant = false;

export default async function MemberAreaLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <AppShell
      user={{ name: user.name, role: user.role }}
    >
      {children}
    </AppShell>
  );
}
