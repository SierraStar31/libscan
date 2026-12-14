import type { Metadata } from "next";
import { ScanFlow } from "@/components/domain/scan-flow";

export const metadata: Metadata = {
  title: "Pindai buku",
};

export default function ScanPage() {
  return <ScanFlow />;
}
