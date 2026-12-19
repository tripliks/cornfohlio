"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { STATUSES, type ItemPatch, type ItemStatus } from "./types";

const DEFAULT_SCHEDULES = [
  "Lighting",
  "Plumbing",
  "Appliances",
  "Doors",
  "Furniture",
  "Finishes",
];

function refresh() {
  revalidatePath("/projects", "layout");
  revalidatePath("/library");
}

async function nextItemPosition(projectId: string) {
  const r = await db.item.aggregate({
    where: { projectId },
    _max: { position: true },
  });
  return (r._max.position ?? -1) + 1;
}

const clean = (s: string | null | undefined) => {
  const t = (s ?? "").trim();
  return t === "" ? null : t;
};

/* ───────────────────────── Projects ───────────────────────── */

export async function createProject(formData: FormData) {
  const name = clean(formData.get("name") as string);
  if (!name) return;
  const project = await db.project.create({
    data: {
      name,
      client: clean(formData.get("client") as string),
      schedules: {
        create: DEFAULT_SCHEDULES.map((n, position) => ({ name: n, position })),
      },
    },
  });
  refresh();
  redirect(`/projects/${project.id}`);
}

/** Copies schedules, folders and items (not the recycle bin). */
export async function duplicateProject(projectId: string) {
  const src = await db.project.findUniqueOrThrow({
    where: { id: projectId },
    include: {
      schedules: true,
      folders: true,
      items: { where: { deletedAt: null } },
    },
  });

  const copy = await db.project.create({
    data: { name: `${src.name} (copy)`, client: src.client },
  });

  const scheduleMap = new Map<string, string>();
  for (const s of src.schedules) {
    const n = await db.schedule.create({
      data: { projectId: copy.id, name: s.name, position: s.position },
    });
    scheduleMap.set(s.id, n.id);
  }

  // Parents must exist before children, so create folders level by level.
  const folderMap = new Map<string, string>();
  let pending = [...src.folders];
  while (pending.length) {
    const next: typeof pending = [];
    for (const f of pending) {
      if (f.parentId === null || folderMap.has(f.parentId)) {
        const n = await db.folder.create({
          data: {
            projectId: copy.id,
            name: f.name,
            position: f.position,
            parentId: f.parentId ? folderMap.get(f.parentId)! : null,
          },
        });
        folderMap.set(f.id, n.id);
      } else next.push(f);
    }
    if (next.length === pending.length) break;
    pending = next;
  }

  await db.item.createMany({
    data: src.items.map((item) => {
      const { id, createdAt, updatedAt, deletedAt, ...rest } = item;
      void id; void createdAt; void updatedAt; void deletedAt;
      return {
        ...rest,
        projectId: copy.id,
        folderId: item.folderId ? folderMap.get(item.folderId) ?? null : null,
        scheduleId: item.scheduleId
          ? scheduleMap.get(item.scheduleId) ?? null
          : null,
      };
    }),
  });

  refresh();
  redirect(`/projects/${copy.id}`);
}

export async function deleteProject(projectId: string) {
  await db.project.delete({ where: { id: projectId } });
  refresh();
  redirect("/projects");
}

/* ───────────────────────── Folders & schedules ───────────────────────── */

export async function createFolder(
  projectId: string,
  name: string,
  parentId: string | null,
) {
  const n = clean(name);
  if (!n) return;
  const last = await db.folder.aggregate({
    where: { projectId, parentId },
    _max: { position: true },
  });
  await db.folder.create({
    data: { projectId, name: n, parentId, position: (last._max.position ?? -1) + 1 },
  });
  refresh();
}

export async function renameFolder(id: string, name: string) {
  const n = clean(name);
  if (!n) return;
  await db.folder.update({ where: { id }, data: { name: n } });
  refresh();
}

/** Deleting a folder deletes its subfolders; their items become unassigned. */
export async function deleteFolder(id: string) {
  await db.folder.delete({ where: { id } });
  refresh();
}

export async function createSchedule(projectId: string, name: string) {
  const n = clean(name);
  if (!n) return;
  const last = await db.schedule.aggregate({
    where: { projectId },
    _max: { position: true },
  });
  await db.schedule.create({
    data: { projectId, name: n, position: (last._max.position ?? -1) + 1 },
  });
  refresh();
}

/* ───────────────────────── Items ───────────────────────── */

export async function createItem(
  projectId: string,
  folderId: string | null,
  scheduleId: string | null,
) {
  const position = await nextItemPosition(projectId);
  await db.item.create({ data: { projectId, folderId, scheduleId, position } });
  refresh();
}

/**
 * Quick entry: one item per line. "4 x Dining chair" or "4x Dining chair"
 * sets the quantity; a bare line is quantity 1.
 */
export async function quickEntry(
  projectId: string,
  text: string,
  folderId: string | null,
  scheduleId: string | null,
) {
  const rows = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(\d+)\s*[x×]\s*(.+)$/i);
      return m
        ? { name: m[2].trim(), quantity: parseInt(m[1], 10) }
        : { name: line, quantity: 1 };
    });
  if (!rows.length) return;
  const start = await nextItemPosition(projectId);
  await db.item.createMany({
    data: rows.map((r, i) => ({
      ...r,
      projectId,
      folderId,
      scheduleId,
      position: start + i,
    })),
  });
  refresh();
}

export async function updateItem(id: string, patch: ItemPatch) {
  const data: Prisma.ItemUncheckedUpdateInput = {};

  if (patch.name !== undefined) data.name = patch.name;
  if (patch.symbol !== undefined) data.symbol = clean(patch.symbol);
  if (patch.imageUrl !== undefined) data.imageUrl = clean(patch.imageUrl);
  if (patch.manufacturer !== undefined) data.manufacturer = clean(patch.manufacturer);
  if (patch.modelNumber !== undefined) data.modelNumber = clean(patch.modelNumber);
  if (patch.url !== undefined) data.url = clean(patch.url);
  if (patch.notes !== undefined) data.notes = clean(patch.notes);
  if (patch.folderId !== undefined) data.folderId = patch.folderId;
  if (patch.scheduleId !== undefined) data.scheduleId = patch.scheduleId;
  if (patch.quantity !== undefined)
    data.quantity = Math.max(0, Math.trunc(patch.quantity) || 0);
  if (patch.tradePrice !== undefined)
    data.tradePrice = patch.tradePrice === null ? null : new Prisma.Decimal(patch.tradePrice);
  if (patch.status !== undefined && STATUSES.includes(patch.status as ItemStatus))
    data.status = patch.status;
  if (patch.installDate !== undefined)
    data.installDate = patch.installDate ? new Date(patch.installDate) : null;

  await db.item.update({ where: { id }, data });
  // No revalidate: the client already shows the edit optimistically, and a
  // refresh per keystroke-blur would make the table flicker. Totals are
  // derived on the client.
}

/** Soft delete: items go to the recycle bin. */
export async function deleteItems(ids: string[]) {
  await db.item.updateMany({
    where: { id: { in: ids } },
    data: { deletedAt: new Date() },
  });
  refresh();
}

export async function restoreItems(ids: string[]) {
  await db.item.updateMany({
    where: { id: { in: ids } },
    data: { deletedAt: null },
  });
  refresh();
}

export async function purgeItems(ids: string[]) {
  await db.item.deleteMany({ where: { id: { in: ids }, deletedAt: { not: null } } });
  refresh();
}

export async function emptyRecycleBin(projectId: string) {
  await db.item.deleteMany({ where: { projectId, deletedAt: { not: null } } });
  refresh();
}

export async function moveItems(ids: string[], folderId: string | null) {
  await db.item.updateMany({ where: { id: { in: ids } }, data: { folderId } });
  refresh();
}

/**
 * Copy items into any project. Schedules are matched by name in the target
 * project (and created when missing), so "Lighting" stays "Lighting".
 */
export async function copyItems(
  ids: string[],
  targetProjectId: string,
  folderId: string | null,
) {
  const items = await db.item.findMany({
    where: { id: { in: ids } },
    include: { schedule: true },
  });

  const scheduleIds = new Map<string, string>();
  async function scheduleFor(name: string) {
    const hit = scheduleIds.get(name);
    if (hit) return hit;
    const existing = await db.schedule.findFirst({
      where: { projectId: targetProjectId, name },
    });
    const s =
      existing ??
      (await db.schedule.create({ data: { projectId: targetProjectId, name } }));
    scheduleIds.set(name, s.id);
    return s.id;
  }

  let position = await nextItemPosition(targetProjectId);
  for (const item of items) {
    const { id, createdAt, updatedAt, deletedAt, schedule, ...rest } = item;
    void id; void createdAt; void updatedAt; void deletedAt;
    await db.item.create({
      data: {
        ...rest,
        position: position++,
        projectId: targetProjectId,
        folderId,
        scheduleId: schedule ? await scheduleFor(schedule.name) : null,
      },
    });
  }
  refresh();
}

/* ───────────────────────── Library ───────────────────────── */

export async function saveToLibrary(itemIds: string[]) {
  const items = await db.item.findMany({ where: { id: { in: itemIds } } });
  await db.libraryItem.createMany({
    data: items.map((i) => ({
      name: i.name || "Untitled",
      imageUrl: i.imageUrl,
      manufacturer: i.manufacturer,
      modelNumber: i.modelNumber,
      url: i.url,
      tradePrice: i.tradePrice,
      notes: i.notes,
    })),
  });
  refresh();
}

export async function addFromLibrary(
  projectId: string,
  libraryIds: string[],
  folderId: string | null,
  scheduleId: string | null,
) {
  const lib = await db.libraryItem.findMany({ where: { id: { in: libraryIds } } });
  const start = await nextItemPosition(projectId);
  await db.item.createMany({
    data: lib.map((l, i) => ({
      position: start + i,
      projectId,
      folderId,
      scheduleId,
      name: l.name,
      imageUrl: l.imageUrl,
      manufacturer: l.manufacturer,
      modelNumber: l.modelNumber,
      url: l.url,
      tradePrice: l.tradePrice,
      notes: l.notes,
    })),
  });
  refresh();
}

export async function createLibraryItem(formData: FormData) {
  const name = clean(formData.get("name") as string);
  if (!name) return;
  const price = clean(formData.get("tradePrice") as string);
  await db.libraryItem.create({
    data: {
      name,
      manufacturer: clean(formData.get("manufacturer") as string),
      modelNumber: clean(formData.get("modelNumber") as string),
      imageUrl: clean(formData.get("imageUrl") as string),
      tradePrice: price ? new Prisma.Decimal(price) : null,
    },
  });
  refresh();
}

export async function deleteLibraryItem(id: string) {
  await db.libraryItem.delete({ where: { id } });
  refresh();
}

/* ───────────────────────── Mood boards ───────────────────────── */

/** Mood board first, specs later: an image-only item you can detail afterwards. */
export async function addMoodImage(projectId: string, imageUrl: string) {
  const url = clean(imageUrl);
  if (!url) return;
  const position = await nextItemPosition(projectId);
  await db.item.create({ data: { projectId, imageUrl: url, name: "", position } });
  refresh();
}

/* ───────────────────────── Ordering ───────────────────────── */

/**
 * Persists a full ordering of a project's items in one statement.
 * `orderedIds` is every active item, in display order.
 */
export async function reorderItems(projectId: string, orderedIds: string[]) {
  if (!orderedIds.length) return;
  const values = Prisma.join(
    orderedIds.map((id, i) => Prisma.sql`(${id}::text, ${i}::int)`),
  );
  await db.$executeRaw`
    UPDATE "Item" AS i
    SET "position" = v.pos
    FROM (VALUES ${values}) AS v(id, pos)
    WHERE i."id" = v.id AND i."projectId" = ${projectId}
  `;
}

/** Reorders the children of one parent (null = top level). */
export async function reorderFolders(
  projectId: string,
  parentId: string | null,
  orderedIds: string[],
) {
  await db.$transaction(
    orderedIds.map((id, position) =>
      db.folder.updateMany({
        where: { id, projectId, parentId },
        data: { position },
      }),
    ),
  );
}
