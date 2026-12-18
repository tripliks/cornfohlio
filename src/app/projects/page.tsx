import { db } from "@/lib/db";
import { ProjectsView } from "@/components/ProjectsView";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [projects, items] = await Promise.all([
    db.project.findMany({ orderBy: { createdAt: "asc" } }),
    db.item.findMany({
      where: { deletedAt: null },
      select: { projectId: true, quantity: true, tradePrice: true },
    }),
  ]);

  const rows = projects.map((p) => {
    const mine = items.filter((i) => i.projectId === p.id);
    return {
      id: p.id,
      name: p.name,
      client: p.client,
      items: mine.length,
      total: mine.reduce((s, i) => s + (i.tradePrice?.toNumber() ?? 0) * i.quantity, 0),
    };
  });

  return <ProjectsView projects={rows} />;
}
