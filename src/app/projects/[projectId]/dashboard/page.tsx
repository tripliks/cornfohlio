import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { DashboardView } from "@/components/DashboardView";
import { STATUSES, type ItemStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      schedules: { orderBy: { position: "asc" } },
      folders: true,
      items: { where: { deletedAt: null } },
    },
  });
  if (!project) notFound();

  const value = (i: { quantity: number; tradePrice: { toNumber(): number } | null }) =>
    (i.tradePrice?.toNumber() ?? 0) * i.quantity;
  const group = (label: string, list: typeof project.items) => ({
    label,
    count: list.length,
    total: list.reduce((s, i) => s + value(i), 0),
  });

  const topLevel = (folderId: string | null): string | null => {
    let f = project.folders.find((x) => x.id === folderId);
    while (f?.parentId) f = project.folders.find((x) => x.id === f!.parentId);
    return f?.id ?? null;
  };

  const bySchedule = [
    ...project.schedules.map((s) => group(s.name, project.items.filter((i) => i.scheduleId === s.id))),
    group("No schedule", project.items.filter((i) => !i.scheduleId)),
  ].filter((g) => g.count);

  const byFolder = [
    ...project.folders
      .filter((f) => !f.parentId)
      .map((f) => group(f.name, project.items.filter((i) => topLevel(i.folderId) === f.id))),
    group("Unassigned", project.items.filter((i) => !i.folderId)),
  ].filter((g) => g.count);

  const byStatus = STATUSES.map((status: ItemStatus) => {
    const list = project.items.filter((i) => i.status === status);
    return { status, count: list.length, total: list.reduce((s, i) => s + value(i), 0) };
  }).filter((s) => s.count);

  return (
    <DashboardView
      projectName={project.name}
      itemCount={project.items.length}
      total={project.items.reduce((s, i) => s + value(i), 0)}
      unpriced={project.items.filter((i) => i.tradePrice === null).length}
      bySchedule={bySchedule}
      byFolder={byFolder}
      byStatus={byStatus}
    />
  );
}
