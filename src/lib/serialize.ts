import type { Item, LibraryItem } from "@prisma/client";
import type { ItemDTO, LibraryItemDTO } from "./types";

export function toItemDTO(i: Item): ItemDTO {
  return {
    id: i.id,
    projectId: i.projectId,
    folderId: i.folderId,
    scheduleId: i.scheduleId,
    name: i.name,
    symbol: i.symbol,
    imageUrl: i.imageUrl,
    manufacturer: i.manufacturer,
    modelNumber: i.modelNumber,
    url: i.url,
    quantity: i.quantity,
    tradePrice: i.tradePrice ? i.tradePrice.toNumber() : null,
    status: i.status,
    installDate: i.installDate ? i.installDate.toISOString().slice(0, 10) : null,
    notes: i.notes,
  };
}

export function toLibraryDTO(l: LibraryItem): LibraryItemDTO {
  return {
    id: l.id,
    name: l.name,
    imageUrl: l.imageUrl,
    manufacturer: l.manufacturer,
    modelNumber: l.modelNumber,
    url: l.url,
    tradePrice: l.tradePrice ? l.tradePrice.toNumber() : null,
    notes: l.notes,
  };
}
