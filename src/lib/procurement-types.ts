export const PO_STATUSES = ["DRAFT", "SENT", "CONFIRMED", "PARTIAL", "RECEIVED", "CANCELLED"] as const;
export type PoStatus = (typeof PO_STATUSES)[number];

export const PO_STATUS_LABEL: Record<PoStatus, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  CONFIRMED: "Confirmed",
  PARTIAL: "Partially received",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
};

export const PO_STATUS_COLOR: Record<PoStatus, string> = {
  DRAFT: "gray",
  SENT: "blue",
  CONFIRMED: "purple",
  PARTIAL: "orange",
  RECEIVED: "green",
  CANCELLED: "red",
};

/** Statuses a person may move a PO to by hand. Received/partial are derived from shipments. */
export const PO_TRANSITIONS: Record<PoStatus, PoStatus[]> = {
  DRAFT: ["SENT", "CANCELLED"],
  SENT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CANCELLED"],
  PARTIAL: [],
  RECEIVED: [],
  CANCELLED: ["DRAFT"],
};

export const SHIPMENT_STATUSES = ["PENDING", "IN_TRANSIT", "DELIVERED", "EXCEPTION"] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const SHIPMENT_LABEL: Record<ShipmentStatus, string> = {
  PENDING: "Not shipped",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  EXCEPTION: "Problem",
};

export const SHIPMENT_COLOR: Record<ShipmentStatus, string> = {
  PENDING: "gray",
  IN_TRANSIT: "blue",
  DELIVERED: "green",
  EXCEPTION: "red",
};

export const CARRIERS = ["UPS", "FedEx", "USPS", "DHL", "Freight", "Other"] as const;

export function trackingUrl(carrier: string | null, number: string | null): string | null {
  if (!number) return null;
  const n = encodeURIComponent(number.trim());
  switch ((carrier ?? "").toLowerCase()) {
    case "ups":
      return `https://www.ups.com/track?tracknum=${n}`;
    case "fedex":
      return `https://www.fedex.com/fedextrack/?trknbr=${n}`;
    case "usps":
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`;
    case "dhl":
      return `https://www.dhl.com/global-en/home/tracking.html?tracking-id=${n}`;
    default:
      return null;
  }
}

export const poNumber = (n: number) => `PO-${String(n).padStart(4, "0")}`;

export type PoLineDTO = {
  id: string;
  itemId: string | null;
  description: string;
  imageUrl: string | null;
  quantity: number;
  unitPrice: number | null;
  /** quantity on active (non-problem) shipments */
  allocated: number;
  delivered: number;
};

export type ShipmentDTO = {
  id: string;
  carrier: string | null;
  trackingNumber: string | null;
  status: ShipmentStatus;
  shippedAt: string | null;
  eta: string | null;
  deliveredAt: string | null;
  notes: string | null;
  lines: { poLineId: string; description: string; quantity: number }[];
};

export type PoDTO = {
  id: string;
  projectId: string;
  number: number;
  supplier: string;
  supplierEmail: string | null;
  status: PoStatus;
  notes: string | null;
  sentAt: string | null;
  lines: PoLineDTO[];
  shipments: ShipmentDTO[];
};

export type PoRow = {
  id: string;
  number: number;
  supplier: string;
  status: PoStatus;
  lineCount: number;
  total: number;
  shipments: number;
  delivered: number;
  nextEta: string | null;
};

export type ShipmentRow = {
  id: string;
  poId: string;
  poNumber: number;
  supplier: string;
  carrier: string | null;
  trackingNumber: string | null;
  status: ShipmentStatus;
  eta: string | null;
  deliveredAt: string | null;
  units: number;
};
