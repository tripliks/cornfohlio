import { ShipmentsView } from "@/components/ShipmentsView";
import { loadShipmentRows } from "@/lib/procurement-data";

export const dynamic = "force-dynamic";

export default async function ShipmentsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <ShipmentsView projectId={projectId} rows={await loadShipmentRows(projectId)} />;
}
