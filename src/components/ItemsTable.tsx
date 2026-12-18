"use client";

import {
  Badge,
  Box,
  Checkbox,
  Flex,
  Image,
  Input,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Select,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { AddIcon } from "@chakra-ui/icons";
import {
  STATUSES,
  STATUS_COLOR,
  STATUS_LABEL,
  money,
  type FolderDTO,
  type ItemDTO,
  type ItemPatch,
  type ItemStatus,
  type ScheduleDTO,
} from "@/lib/types";
import { NumberCell, TextCell } from "./cells";

function ImageCell({ item, onPatch }: { item: ItemDTO; onPatch: (p: ItemPatch) => void }) {
  const [url, setUrl] = useState(item.imageUrl ?? "");
  useEffect(() => setUrl(item.imageUrl ?? ""), [item.imageUrl]);

  return (
    <Popover isLazy placement="right" onClose={() => url !== (item.imageUrl ?? "") && onPatch({ imageUrl: url })}>
      <PopoverTrigger>
        <Box
          as="button"
          w="64px"
          h="64px"
          bg="gray.100"
          rounded="md"
          overflow="hidden"
          display="grid"
          placeItems="center"
          color="gray.400"
          aria-label="Edit image"
        >
          {item.imageUrl ? (
            <Image src={item.imageUrl} alt={item.name} w="100%" h="100%" objectFit="contain" bg="white" />
          ) : (
            <AddIcon />
          )}
        </Box>
      </PopoverTrigger>
      <PopoverContent w="320px">
        <PopoverArrow />
        <PopoverBody>
          <Text fontSize="sm" mb={2} color="gray.600">
            Image URL
          </Text>
          <Input
            size="sm"
            autoFocus
            value={url}
            placeholder="https://…"
            onChange={(e) => setUrl(e.target.value)}
          />
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}

const th = {
  position: "sticky" as const,
  top: 0,
  zIndex: 1,
  bg: "gray.100",
  color: "gray.700",
  textTransform: "none" as const,
  letterSpacing: "normal",
  fontSize: "sm",
  fontWeight: 600,
};

export function ItemsTable({
  items,
  folders,
  schedules,
  selected,
  onToggle,
  onToggleAll,
  onPatch,
}: {
  items: ItemDTO[];
  folders: FolderDTO[];
  schedules: ScheduleDTO[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  onPatch: (id: string, patch: ItemPatch) => void;
}) {
  const allChecked = items.length > 0 && items.every((i) => selected.has(i.id));
  const someChecked = items.some((i) => selected.has(i.id));

  const folderPath = (id: string | null): string => {
    const f = folders.find((x) => x.id === id);
    if (!f) return "";
    const parent = f.parentId ? folderPath(f.parentId) : "";
    return parent ? `${parent} / ${f.name}` : f.name;
  };

  return (
    <TableContainer
      bg="white"
      rounded="lg"
      border="1px solid"
      borderColor="gray.200"
      maxH="calc(100vh - 260px)"
      overflowY="auto"
    >
      <Table size="sm" variant="simple">
        <Thead>
          <Tr>
            <Th {...th} w="40px">
              <Checkbox
                isChecked={allChecked}
                isIndeterminate={!allChecked && someChecked}
                onChange={(e) => onToggleAll(e.target.checked)}
                aria-label="Select all"
              />
            </Th>
            <Th {...th}>Image</Th>
            <Th {...th} minW="220px">Product name</Th>
            <Th {...th}>Schedule</Th>
            <Th {...th}>Folder</Th>
            <Th {...th}>Manufacturer</Th>
            <Th {...th}>Model #</Th>
            <Th {...th} isNumeric w="70px">Qty</Th>
            <Th {...th} isNumeric>Trade price</Th>
            <Th {...th} isNumeric>Total</Th>
            <Th {...th}>Status</Th>
            <Th {...th}>Install date</Th>
          </Tr>
        </Thead>
        <Tbody>
          {items.length === 0 && (
            <Tr>
              <Td colSpan={12}>
                <Text py={10} textAlign="center" color="gray.500">
                  No items here yet. Use New item, Quick entry, or Add from library.
                </Text>
              </Td>
            </Tr>
          )}
          {items.map((item) => (
            <Tr key={item.id} bg={selected.has(item.id) ? "green.50" : undefined} _hover={{ bg: selected.has(item.id) ? "green.50" : "gray.50" }}>
              <Td>
                <Checkbox
                  isChecked={selected.has(item.id)}
                  onChange={() => onToggle(item.id)}
                  aria-label={`Select ${item.name || "item"}`}
                />
              </Td>
              <Td>
                <ImageCell item={item} onPatch={(p) => onPatch(item.id, p)} />
              </Td>
              <Td>
                <TextCell
                  value={item.name}
                  placeholder="Untitled item"
                  fontWeight={600}
                  onCommit={(name) => onPatch(item.id, { name })}
                />
              </Td>
              <Td>
                <Select
                  size="sm"
                  variant="unstyled"
                  value={item.scheduleId ?? ""}
                  onChange={(e) => onPatch(item.id, { scheduleId: e.target.value || null })}
                  iconSize="12px"
                  fontStyle="italic"
                >
                  <option value="">None</option>
                  {schedules.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Td>
              <Td>
                <Select
                  size="sm"
                  variant="unstyled"
                  value={item.folderId ?? ""}
                  onChange={(e) => onPatch(item.id, { folderId: e.target.value || null })}
                  iconSize="12px"
                  title={folderPath(item.folderId)}
                >
                  <option value="">Unassigned</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {folderPath(f.id)}
                    </option>
                  ))}
                </Select>
              </Td>
              <Td>
                <TextCell value={item.manufacturer} onCommit={(manufacturer) => onPatch(item.id, { manufacturer })} />
              </Td>
              <Td>
                <TextCell value={item.modelNumber} onCommit={(modelNumber) => onPatch(item.id, { modelNumber })} />
              </Td>
              <Td isNumeric>
                <NumberCell integer value={item.quantity} onCommit={(q) => onPatch(item.id, { quantity: q ?? 0 })} />
              </Td>
              <Td isNumeric>
                <NumberCell value={item.tradePrice} placeholder="0.00" onCommit={(tradePrice) => onPatch(item.id, { tradePrice })} />
              </Td>
              <Td isNumeric sx={{ fontVariantNumeric: "tabular-nums" }} fontWeight={600}>
                {item.tradePrice != null ? money(item.tradePrice * item.quantity) : ""}
              </Td>
              <Td>
                <Flex align="center" gap={2}>
                  <Badge colorScheme={STATUS_COLOR[item.status]} variant="subtle" flexShrink={0}>
                    {STATUS_LABEL[item.status]}
                  </Badge>
                  <Select
                    size="sm"
                    variant="unstyled"
                    w="20px"
                    opacity={0.6}
                    value={item.status}
                    aria-label="Change status"
                    onChange={(e) => onPatch(item.id, { status: e.target.value as ItemStatus })}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                </Flex>
              </Td>
              <Td>
                <Input
                  type="date"
                  size="sm"
                  variant="unstyled"
                  value={item.installDate ?? ""}
                  onChange={(e) => onPatch(item.id, { installDate: e.target.value || null })}
                />
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>
  );
}
