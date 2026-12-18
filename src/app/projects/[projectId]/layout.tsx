import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const projects = await db.project.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, client: true },
  });
  const current = projects.find((p) => p.id === projectId);
  if (!current) notFound();

  return (
    <Shell projects={projects} current={current}>
      {children}
    </Shell>
  );
}
