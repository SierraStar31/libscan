import type { Metadata } from "next";
import { ReturnFlow } from "@/components/domain/return-flow";

export const metadata: Metadata = {
  title: "Pengembalian",
};

export default function AdminReturnPage() {
  return <ReturnFlow />;
}
