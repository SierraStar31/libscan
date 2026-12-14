import { AppShell } from "@/components/shell/app-shell";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={null}>{children}</AppShell>;
}
