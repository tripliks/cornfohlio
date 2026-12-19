import { db } from "./db";
import type { PoDTO, PoRow, ShipmentRow, PoStatus, ShipmentStatus } from "./procurement-types";

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export async function loadPo(projectId: string, poId: string): Promise<PoDTO | null> {
  const po = await db.purchaseOrder.findFirst({
    where: { id: poId, projectId },
    include: {
      lines: {
        orderBy: { id: "asc" },
        include: {
          item: { select: { imageUrl: true } },
          shipmentLines: { include: { shipment: { select: { status: true } } } },
        },
      },
      shipments: {
        orderBy: { createdAt: "asc" },
        include: { lines: { include: { poLine: { select: { description: true } } } } },
      },
    },
  });
  if (!po) return null;

  return {
    id: po.id,
    projectId: po.projectId,
    number: po.number,
    supplier: po.supplier,
    supplierEmail: po.supplierEmail,
    status: po.status as PoStatus,
    notes: po.notes,
    sentAt: day(po.sentAt),
    lines: po.lines.map((l) => ({
      id: l.id,
      itemId: l.itemId,
      description: l.description,
      imageUrl: l.item?.imageUrl ?? null,
      quantity: l.quantity,
      unitPrice: l.unitPrice?.toNumber() ?? null,
      allocated: l.shipmentLines
        .filter((s) => s.shipment.status !== "EXCEPTION")
        .reduce((n, s) => n + s.quantity, 0),
      delivered: l.shipmentLines
        .filter((s) => s.shipment.status === "DELIVERED")
        .reduce((n, s) => n + s.quantity, 0),
    })),
    shipments: po.shipments.map((s) => ({
      id: s.id,
      carrier: s.carrier,
      trackingNumber: s.trackingNumber,
      status: s.status as ShipmentStatus,
      shippedAt: day(s.shippedAt),
      eta: day(s.eta),
      deliveredAt: day(s.deliveredAt),
      notes: s.notes,
      lines: s.lines.map((sl) => ({
        poLineId: sl.poLineId,
        description: sl.poLine.description,
        quantity: sl.quantity,
      })),
    })),
  };
}

export async function loadPoRows(projectId: string): Promise<PoRow[]> {
  const pos = await db.purchaseOrder.findMany({
    where: { projectId },
    orderBy: { number: "desc" },
    include: { lines: true, shipments: true },
  });
  return pos.map((po) => {
    const etas = po.shipments
      .filter((s) => s.status === "PENDING" || s.status === "IN_TRANSIT")
      .map((s) => day(s.eta))
      .filter((x): x is string => !!x)
      .sort();
    return {
      id: po.id,
      number: po.number,
      supplier: po.supplier,
      status: po.status as PoStatus,
      lineCount: po.lines.length,
      total: po.lines.reduce((s, l) => s + (l.unitPrice?.toNumber() ?? 0) * l.quantity, 0),
      shipments: po.shipments.length,
      delivered: po.shipments.filter((s) => s.status === "DELIVERED").length,
      nextEta: etas[0] ?? null,
    };
  });
}

export async function loadShipmentRows(projectId: string): Promise<ShipmentRow[]> {
  const rows = await db.shipment.findMany({
    where: { po: { projectId } },
    include: { po: { select: { id: true, number: true, supplier: true } }, lines: true },
    orderBy: [{ eta: "asc" }, { createdAt: "desc" }],
  });
  return rows.map((s) => ({
    id: s.id,
    poId: s.po.id,
    poNumber: s.po.number,
    supplier: s.po.supplier,
    carrier: s.carrier,
    trackingNumber: s.trackingNumber,
    status: s.status as ShipmentStatus,
    eta: day(s.eta),
    deliveredAt: day(s.deliveredAt),
    units: s.lines.reduce((n, l) => n + l.quantity, 0),
  }));
}
