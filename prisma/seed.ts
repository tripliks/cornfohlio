import { Prisma, PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  await db.project.deleteMany();
  await db.libraryItem.deleteMany();

  const project = await db.project.create({
    data: {
      name: "Tartine",
      client: "Tartine Bakery",
      schedules: {
        create: ["Lighting", "Plumbing", "Appliances", "Door", "Furniture"].map(
          (name, position) => ({ name, position }),
        ),
      },
    },
    include: { schedules: true },
  });
  const sched = Object.fromEntries(project.schedules.map((s) => [s.name, s.id]));

  const floor1 = await db.folder.create({ data: { projectId: project.id, name: "1st Floor" } });
  const floor2 = await db.folder.create({ data: { projectId: project.id, name: "2nd Floor" } });
  const room = (name: string, parentId: string) =>
    db.folder.create({ data: { projectId: project.id, name, parentId } });
  const kitchen = await room("#101 Kitchen", floor1.id);
  const powder = await room("#201 Powder Room", floor1.id);
  await room("#103 Living Room", floor1.id);
  await room("#104 Sunroom", floor1.id);
  await db.folder.create({ data: { projectId: project.id, name: "Garage" } });
  await room("#301 Primary Suite", floor2.id);

  const base = { projectId: project.id };
  const seedItems: Prisma.ItemCreateManyInput[] = [
      { ...base, folderId: kitchen.id, scheduleId: sched.Lighting, name: "Lacey 3 Light Semi-Flush Indoor Ceiling Fixture", manufacturer: "Kichler", tradePrice: 257 },
      { ...base, folderId: kitchen.id, scheduleId: sched.Plumbing, name: "Whitehaven 36", manufacturer: "Kohler", modelNumber: "K-6489", tradePrice: 1279 },
      { ...base, folderId: kitchen.id, scheduleId: sched.Appliances, name: "Triton", manufacturer: "Kohler", tradePrice: 455.55, status: "APPROVED" },
      { ...base, folderId: kitchen.id, scheduleId: sched.Door, name: "42 in. x 84 in. Z-Bar Knotty Alder Interior Barn Door Slab with Sliding Door Hardware Kit", tradePrice: 689 },
      { ...base, folderId: kitchen.id, scheduleId: sched.Plumbing, name: "Toobi Single Hole Bathroom Faucet - Free Touch Activated Drain Assembly with purchase", manufacturer: "Kohler", tradePrice: 1224.95, status: "ORDERED" },
      { ...base, folderId: kitchen.id, scheduleId: sched.Appliances, name: "Titanium Front Load Washer and Dryer Pair - 4.3 Cu. Ft. Washer and 8.0 Cu. Ft. Electric Dryer", manufacturer: "Electrolux", quantity: 1, tradePrice: 2098 },
      { ...base, folderId: powder.id, scheduleId: sched.Plumbing, name: "Stone vessel sink", quantity: 1, tradePrice: 640 },
      { ...base, folderId: powder.id, scheduleId: sched.Lighting, name: "Pendant light", quantity: 2, tradePrice: 178.99 },
      { ...base, name: "Cane lounge chair", quantity: 2 },
  ];
  await db.item.createMany({
    data: seedItems.map((it, position) => ({ ...it, position })),
  });

  // A sent purchase order with one shipment in transit, so the procurement
  // screens have something to show.
  const kohler = await db.item.findMany({
    where: { projectId: project.id, manufacturer: "Kohler" },
    orderBy: { position: "asc" },
  });
  const po = await db.purchaseOrder.create({
    data: {
      projectId: project.id,
      number: 1,
      supplier: "Kohler",
      supplierEmail: "trade@example.com",
      status: "CONFIRMED",
      sentAt: new Date(),
      lines: {
        create: kohler.map((i) => ({
          itemId: i.id,
          description: i.name,
          quantity: i.quantity,
          unitPrice: i.tradePrice,
        })),
      },
    },
    include: { lines: true },
  });
  await db.item.updateMany({
    where: { id: { in: kohler.map((i) => i.id) } },
    data: { status: "ORDERED" },
  });
  const inTwoDays = new Date(Date.now() + 2 * 86400000);
  await db.shipment.create({
    data: {
      poId: po.id,
      carrier: "UPS",
      trackingNumber: "1Z999AA10123456784",
      status: "IN_TRANSIT",
      shippedAt: new Date(),
      eta: inTwoDays,
      lines: { create: po.lines.map((l) => ({ poLineId: l.id, quantity: l.quantity })) },
    },
  });
  await db.item.updateMany({
    where: { id: { in: kohler.map((i) => i.id) } },
    data: { status: "SHIPPED" },
  });


  await db.libraryItem.createMany({
    data: [
      { name: "Recessed light (ceiling)", manufacturer: "Halo", tradePrice: 42 },
      { name: "Pendant light, brushed nickel", manufacturer: "Kichler", tradePrice: 178.99 },
    ],
  });
}

main().finally(() => db.$disconnect());
