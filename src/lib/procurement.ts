"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import {
  PO_TRANSITIONS,
  SHIPMENT_STATUSES,
  type PoStatus,
  type ShipmentStatus,
} from "./procurement-types";

const refresh = () => revalidatePath("/projects", "layout");

const clean = (s: string | null | undefined) => {
  const t = (s ?? "").trim();
  return t === "" ? null : t;
};

const today = () => new Date(new Date().toISOString().slice(0, 10));
const toDate = (s: string | null | undefined) => (s ? new Date(s) : null);

/* ───────────────────────── Purchase orders ───────────────────────── */

export type CreatePoResult =
  | { poId: string; skipped: number }
  | { error: string };

/**
 * One PO per supplier. Items already on a live PO are skipped so nothing is
 * ordered twice. Quantity and price are copied onto the PO as a snapshot.
 */
export async function createPoFromItems(
  projectId: string,
  itemIds: string[],
  supplier: string,
): Promise<CreatePoResult> {
  const name = supplier.trim();
  if (!name) return { error: "Enter a supplier for this order." };

  const items = await db.item.findMany({
    where: { id: { in: itemIds }, projectId, deletedAt: null },
    include: {
      poLines: { where: { po: { status: { not: "CANCELLED" } } }, select: { id: true } },
    },
  });
  const eligible = items.filter((i) => i.poLines.length === 0 && i.quantity > 0);
  if (!eligible.length) {
    return { error: "Those items are already on a purchase order, or have a quantity of 0." };
  }

  const po = await db.$transaction(async (tx) => {
    const last = await tx.purchaseOrder.aggregate({
      where: { projectId },
      _max: { number: true },
    });
    return tx.purchaseOrder.create({
      data: {
        projectId,
        number: (last._max.number ?? 0) + 1,
        supplier: name,
        lines: {
          create: eligible.map((i) => ({
            itemId: i.id,
            description: i.name || "Untitled item",
            quantity: i.quantity,
            unitPrice: i.tradePrice,
          })),
        },
      },
    });
  });

  refresh();
  return { poId: po.id, skipped: itemIds.length - eligible.length };
}

export async function updatePo(
  poId: string,
  patch: { supplier?: string; supplierEmail?: string; notes?: string },
) {
  const data: Prisma.PurchaseOrderUpdateInput = {};
  if (patch.supplier !== undefined && patch.supplier.trim()) data.supplier = patch.supplier.trim();
  if (patch.supplierEmail !== undefined) data.supplierEmail = clean(patch.supplierEmail);
  if (patch.notes !== undefined) data.notes = clean(patch.notes);
  await db.purchaseOrder.update({ where: { id: poId }, data });
  refresh();
}

export async function setPoStatus(poId: string, status: PoStatus) {
  const po = await db.purchaseOrder.findUniqueOrThrow({
    where: { id: poId },
    include: { lines: { select: { itemId: true } } },
  });
  if (!PO_TRANSITIONS[po.status as PoStatus].includes(status)) {
    throw new Error(`Can't move a ${po.status} order to ${status}`);
  }
  const itemIds = po.lines.map((l) => l.itemId).filter((x): x is string => !!x);

  await db.$transaction(async (tx) => {
    await tx.purchaseOrder.update({
      where: { id: poId },
      data: { status, sentAt: status === "SENT" ? new Date() : undefined },
    });
    if (status === "SENT") {
      await tx.item.updateMany({
        where: { id: { in: itemIds }, status: { in: ["DRAFT", "APPROVED"] } },
        data: { status: "ORDERED" },
      });
    }
    if (status === "CANCELLED") {
      await tx.item.updateMany({
        where: { id: { in: itemIds }, status: { in: ["ORDERED", "SHIPPED"] } },
        data: { status: "APPROVED" },
      });
    }
  });
  refresh();
}

export async function deletePo(poId: string) {
  const po = await db.purchaseOrder.findUniqueOrThrow({ where: { id: poId } });
  if (po.status !== "DRAFT" && po.status !== "CANCELLED") {
    throw new Error("Only draft or cancelled orders can be deleted.");
  }
  await db.purchaseOrder.delete({ where: { id: poId } });
  refresh();
}

async function assertDraft(lineId: string) {
  const line = await db.poLine.findUniqueOrThrow({
    where: { id: lineId },
    include: { po: { select: { status: true } } },
  });
  if (line.po.status !== "DRAFT") throw new Error("Lines can only be edited while the order is a draft.");
  return line;
}

export async function updatePoLine(
  lineId: string,
  patch: { quantity?: number; unitPrice?: number | null },
) {
  await assertDraft(lineId);
  const data: Prisma.PoLineUpdateInput = {};
  if (patch.quantity !== undefined) data.quantity = Math.max(1, Math.trunc(patch.quantity) || 1);
  if (patch.unitPrice !== undefined)
    data.unitPrice = patch.unitPrice === null ? null : new Prisma.Decimal(patch.unitPrice);
  await db.poLine.update({ where: { id: lineId }, data });
  // Optimistic on the client; no revalidate so typing doesn't flicker.
}

export async function removePoLine(lineId: string) {
  await assertDraft(lineId);
  await db.poLine.delete({ where: { id: lineId } });
  refresh();
}

/* ───────────────────────── Shipments ───────────────────────── */

export async function createShipment(
  poId: string,
  input: {
    carrier: string;
    trackingNumber: string;
    eta: string;
    lines: { poLineId: string; quantity: number }[];
  },
): Promise<{ ok: true } | { error: string }> {
  const po = await db.purchaseOrder.findUniqueOrThrow({
    where: { id: poId },
    include: {
      lines: {
        include: {
          shipmentLines: { include: { shipment: { select: { status: true } } } },
        },
      },
    },
  });
  if (po.status === "DRAFT" || po.status === "CANCELLED") {
    return { error: "Send the order before adding shipments." };
  }

  const wanted = input.lines.filter((l) => l.quantity > 0);
  if (!wanted.length) return { error: "Pick at least one line to ship." };

  for (const w of wanted) {
    const line = po.lines.find((l) => l.id === w.poLineId);
    if (!line) return { error: "That line isn't on this order." };
    const allocated = line.shipmentLines
      .filter((s) => s.shipment.status !== "EXCEPTION")
      .reduce((sum, s) => sum + s.quantity, 0);
    const left = line.quantity - allocated;
    if (w.quantity > left) {
      return { error: `Only ${left} left to ship for “${line.description}”.` };
    }
  }

  await db.shipment.create({
    data: {
      poId,
      carrier: clean(input.carrier),
      trackingNumber: clean(input.trackingNumber),
      eta: toDate(input.eta),
      lines: {
        create: wanted.map((w) => ({ poLineId: w.poLineId, quantity: Math.trunc(w.quantity) })),
      },
    },
  });
  await syncPo(poId);
  refresh();
  return { ok: true };
}

export async function updateShipment(
  id: string,
  patch: {
    carrier?: string | null;
    trackingNumber?: string | null;
    status?: ShipmentStatus;
    eta?: string | null;
    notes?: string | null;
  },
) {
  const current = await db.shipment.findUniqueOrThrow({ where: { id } });
  const data: Prisma.ShipmentUpdateInput = {};

  if (patch.carrier !== undefined) data.carrier = clean(patch.carrier);
  if (patch.trackingNumber !== undefined) data.trackingNumber = clean(patch.trackingNumber);
  if (patch.notes !== undefined) data.notes = clean(patch.notes);
  if (patch.eta !== undefined) data.eta = toDate(patch.eta);

  if (patch.status !== undefined && SHIPMENT_STATUSES.includes(patch.status)) {
    data.status = patch.status;
    if (patch.status === "PENDING") {
      data.shippedAt = null;
      data.deliveredAt = null;
    }
    if (patch.status === "IN_TRANSIT") {
      data.shippedAt = current.shippedAt ?? today();
      data.deliveredAt = null;
    }
    if (patch.status === "DELIVERED") {
      data.shippedAt = current.shippedAt ?? today();
      data.deliveredAt = today();
    }
    if (patch.status === "EXCEPTION") data.deliveredAt = null;
  }

  await db.shipment.update({ where: { id }, data });
  await syncPo(current.poId);
  refresh();
}

export async function deleteShipment(id: string) {
  const s = await db.shipment.findUniqueOrThrow({ where: { id } });
  await db.shipment.delete({ where: { id } });
  await syncPo(s.poId);
  refresh();
}

/**
 * Derives item and order status from shipments, so people only update the
 * shipment. A line counts as delivered once delivered shipments cover its full
 * quantity; "problem" shipments don't count toward anything.
 */
async function syncPo(poId: string) {
  const po = await db.purchaseOrder.findUniqueOrThrow({
    where: { id: poId },
    include: {
      lines: {
        include: {
          shipmentLines: { include: { shipment: { select: { status: true } } } },
        },
      },
    },
  });
  if (po.status === "DRAFT" || po.status === "CANCELLED") return;

  let allDelivered = po.lines.length > 0;
  let anyDelivered = false;

  for (const line of po.lines) {
    let moving = 0; // in transit or delivered
    let delivered = 0;
    for (const sl of line.shipmentLines) {
      const st = sl.shipment.status;
      if (st === "IN_TRANSIT" || st === "DELIVERED") moving += sl.quantity;
      if (st === "DELIVERED") delivered += sl.quantity;
    }
    const lineDelivered = delivered >= line.quantity;
    if (!lineDelivered) allDelivered = false;
    if (delivered > 0) anyDelivered = true;

    if (line.itemId) {
      const next = lineDelivered ? "DELIVERED" : moving >= line.quantity ? "SHIPPED" : "ORDERED";
      // Never overwrite later states like INSTALLED or DISCONTINUED.
      await db.item.updateMany({
        where: { id: line.itemId, status: { in: ["ORDERED", "SHIPPED", "DELIVERED"] } },
        data: { status: next },
      });
    }
  }

  const next: PoStatus = allDelivered
    ? "RECEIVED"
    : anyDelivered
      ? "PARTIAL"
      : po.status === "RECEIVED" || po.status === "PARTIAL"
        ? "CONFIRMED"
        : (po.status as PoStatus);
  if (next !== po.status) {
    await db.purchaseOrder.update({ where: { id: poId }, data: { status: next } });
  }
}
