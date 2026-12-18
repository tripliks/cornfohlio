import { db } from "@/lib/db";
import { toLibraryDTO } from "@/lib/serialize";
import { LibraryView } from "@/components/LibraryView";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const [items, firstProject] = await Promise.all([
    db.libraryItem.findMany({ orderBy: { createdAt: "desc" } }),
    db.project.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } }),
  ]);
  return (
    <LibraryView
      items={items.map(toLibraryDTO)}
      backHref={firstProject ? `/projects/${firstProject.id}` : null}
    />
  );
}
