import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { toItemDTO, toLibraryDTO } from "@/lib/serialize";
import { Organizer } from "@/components/Organizer";

export const dynamic = "force-dynamic";

export default async function OrganizerPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const [project, projects, items, library] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      include: {
        folders: { orderBy: [{ position: "asc" }, { name: "asc" }] },
        schedules: { orderBy: { position: "asc" } },
      },
    }),
    db.project.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, client: true },
    }),
    db.item.findMany({
      where: { projectId, deletedAt: null },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      include: {
        poLines: {
          where: { po: { status: { not: "CANCELLED" } } },
          select: { po: { select: { id: true, number: true } } },
          take: 1,
        },
      },
    }),
    db.libraryItem.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  if (!project) notFound();

  return (
    <Organizer
      project={{ id: project.id, name: project.name, client: project.client }}
      projects={projects}
      folders={project.folders.map((f) => ({ id: f.id, parentId: f.parentId, name: f.name }))}
      schedules={project.schedules.map((s) => ({ id: s.id, name: s.name }))}
      items={items.map(toItemDTO)}
      library={library.map(toLibraryDTO)}
    />
  );
}
