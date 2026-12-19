// Plain, serializable shapes shared by server and client code.
// (Prisma's Decimal/Date can't cross the server -> client boundary.)

export const STATUSES = [
  "DRAFT",
  "APPROVED",
  "ORDERED",
  "SHIPPED",
  "DELIVERED",
  "INSTALLED",
  "DISCONTINUED",
] as const;

export type ItemStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<ItemStatus, string> = {
  DRAFT: "Draft",
  APPROVED: "Approved",
  ORDERED: "Ordered",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  INSTALLED: "Installed",
  DISCONTINUED: "Discontinued",
};

export const STATUS_COLOR: Record<ItemStatus, string> = {
  DRAFT: "gray",
  APPROVED: "green",
  ORDERED: "blue",
  SHIPPED: "purple",
  DELIVERED: "teal",
  INSTALLED: "green",
  DISCONTINUED: "red",
};

export type ItemDTO = {
  id: string;
  projectId: string;
  folderId: string | null;
  scheduleId: string | null;
  name: string;
  symbol: string | null;
  imageUrl: string | null;
  manufacturer: string | null;
  modelNumber: string | null;
  url: string | null;
  quantity: number;
  tradePrice: number | null;
  status: ItemStatus;
  installDate: string | null; // yyyy-mm-dd
  notes: string | null;
  /** the live (non-cancelled) purchase order this item is on, if any */
  po: { id: string; number: number } | null;
};

export type FolderDTO = {
  id: string;
  parentId: string | null;
  name: string;
};

export type ScheduleDTO = { id: string; name: string };

export type ProjectDTO = { id: string; name: string; client: string | null };

export type LibraryItemDTO = {
  id: string;
  name: string;
  imageUrl: string | null;
  manufacturer: string | null;
  modelNumber: string | null;
  url: string | null;
  tradePrice: number | null;
  notes: string | null;
};

export type ItemPatch = Partial<Omit<ItemDTO, "id" | "projectId" | "po">>;

export const money = (n: number | null | undefined) =>
  n == null
    ? ""
    : n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
