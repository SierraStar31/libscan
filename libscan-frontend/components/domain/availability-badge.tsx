import { Badge } from "@/components/ui/badge";

export function AvailabilityBadge({
  available,
  borrowed,
  reserved,
  waiting,
}: {
  available: number;
  borrowed: number;
  reserved: number;
  waiting: number;
}) {
  const circulating = borrowed + reserved;

  if (available > 0) {
    return <Badge tone="success">Tersedia ({available} dari {available + circulating})</Badge>;
  }

  if (circulating > 0) {
    return (
      <Badge tone="warning">
        {waiting > 0 ? `Sedang dipinjam (antre: ${waiting})` : "Sedang dipinjam"}
      </Badge>
    );
  }

  return <Badge tone="neutral">Tidak tersedia</Badge>;
}
