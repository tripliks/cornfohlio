import { db } from "@/lib/db";
import { RecycleBinView } from "@/components/RecycleBinView";

export const dynamic = "force-dynamic";

export default async function RecycleBinPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const items = await db.item.findMany({
    where: { projectId, deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
  });
  return (
    <RecycleBinView
      projectId={projectId}
      rows={items.map((i) => ({
        id: i.id,
        name: i.name,
        manufacturer: i.manufacturer,
        quantity: i.quantity,
        tradePrice: i.tradePrice?.toNumber() ?? null,
        deletedAt: i.deletedAt!.toISOString().slice(0, 10),
      }))}
    />
  );
}
