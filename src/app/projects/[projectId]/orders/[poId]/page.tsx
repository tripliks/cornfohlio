import { notFound } from "next/navigation";
import { PoDetailView } from "@/components/PoDetailView";
import { loadPo } from "@/lib/procurement-data";

export const dynamic = "force-dynamic";

export default async function PoPage({ params }: { params: Promise<{ projectId: string; poId: string }> }) {
  const { projectId, poId } = await params;
  const po = await loadPo(projectId, poId);
  if (!po) notFound();
  return <PoDetailView po={po} />;
}
