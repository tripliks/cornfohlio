import { db } from "@/lib/db";
import { MoodboardView } from "@/components/MoodboardView";

export const dynamic = "force-dynamic";

export default async function MoodboardsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const items = await db.item.findMany({
    where: { projectId, deletedAt: null, imageUrl: { not: null } },
    orderBy: { createdAt: "desc" },
    select: { id: true, imageUrl: true, name: true },
  });
  return (
    <MoodboardView
      projectId={projectId}
      images={items.map((i) => ({ id: i.id, url: i.imageUrl!, name: i.name }))}
    />
  );
}
