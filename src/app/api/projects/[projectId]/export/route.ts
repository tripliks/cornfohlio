import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote when needed, and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await ctx.params;
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      folders: true,
      items: {
        where: { deletedAt: null },
        include: { schedule: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!project) return new Response("Project not found", { status: 404 });

  const path = (id: string | null): string => {
    const f = project.folders.find((x) => x.id === id);
    if (!f) return "";
    const parent = f.parentId ? path(f.parentId) : "";
    return parent ? `${parent} / ${f.name}` : f.name;
  };

  const header = [
    "Schedule", "Folder", "Product name", "Manufacturer", "Model #",
    "Qty", "Trade price", "Total", "Status", "Install date", "URL", "Notes",
  ];
  const rows = project.items.map((i) => {
    const price = i.tradePrice?.toNumber() ?? null;
    return [
      i.schedule?.name, path(i.folderId), i.name, i.manufacturer, i.modelNumber,
      i.quantity, price?.toFixed(2), price != null ? (price * i.quantity).toFixed(2) : "",
      i.status, i.installDate?.toISOString().slice(0, 10), i.url, i.notes,
    ];
  });

  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const filename = project.name.replace(/[^\w\-]+/g, "_") || "project";

  return new Response("\ufeff" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
