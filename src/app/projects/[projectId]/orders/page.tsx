import { OrdersView } from "@/components/OrdersView";
import { loadPoRows } from "@/lib/procurement-data";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <OrdersView projectId={projectId} rows={await loadPoRows(projectId)} />;
}
