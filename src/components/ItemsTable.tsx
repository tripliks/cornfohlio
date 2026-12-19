"use client";

import NextLink from "next/link";
import {
  Badge,
  Box,
  Button,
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
  useToast,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { AddIcon, DragHandleIcon } from "@chakra-ui/icons";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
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
import { poNumber } from "@/lib/procurement-types";
import { uploadImage } from "@/lib/upload-client";
import { NumberCell, TextCell } from "./cells";
import { ImageUploadButton } from "./ImageUploadButton";

function ImageCell({ item, onPatch }: { item: ItemDTO; onPatch: (p: ItemPatch) => void }) {
  const toast = useToast();
  const [url, setUrl] = useState(item.imageUrl ?? "");
  const [over, setOver] = useState(false);
  useEffect(() => setUrl(item.imageUrl ?? ""), [item.imageUrl]);

  const dropFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onPatch({ imageUrl: await uploadImage(file) });
    } catch (e) {
      toast({ title: e instanceof Error ? e.message : "Upload failed", status: "error" });
    }
  };

  return (
    <Popover isLazy placement="right">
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
          outline={over ? "2px dashed" : undefined}
          outlineColor="green.400"
          onDragOver={(e: React.DragEvent) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setOver(true);
            }
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e: React.DragEvent) => {
            e.preventDefault();
            setOver(false);
            dropFile(e.dataTransfer.files[0]);
          }}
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
          <Flex gap={2} mb={3} align="center">
            <ImageUploadButton onUploaded={(u) => onPatch({ imageUrl: u })}>
              Upload image
            </ImageUploadButton>
            {item.imageUrl && (
              <Button size="sm" variant="ghost" colorScheme="red" onClick={() => onPatch({ imageUrl: null })}>
                Remove
              </Button>
            )}
          </Flex>
          <Text fontSize="sm" mb={1} color="gray.600">
            Or paste an image URL
          </Text>
          <Input
            size="sm"
            value={url}
            placeholder="https://…"
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => url !== (item.imageUrl ?? "") && onPatch({ imageUrl: url || null })}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}

function SortableRow({
  id,
  selected,
  children,
}: {
  id: string;
  selected: boolean;
  children: (handle: React.ReactNode) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const handle = (
    <Box
      as="button"
      ref={setActivatorNodeRef}
      aria-label="Drag to reorder"
      color="gray.400"
      cursor="grab"
      _hover={{ color: "gray.700" }}
      _active={{ cursor: "grabbing" }}
      sx={{ touchAction: "none" }}
      {...attributes}
      {...listeners}
    >
      <DragHandleIcon />
    </Box>
  );

  return (
    <Tr
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        position: isDragging ? "relative" : undefined,
        zIndex: isDragging ? 2 : undefined,
        boxShadow: isDragging ? "0 6px 18px rgba(0,0,0,.18)" : undefined,
      }}
      bg={isDragging ? "white" : selected ? "green.50" : undefined}
      _hover={{ bg: selected ? "green.50" : "gray.50" }}
    >
      {children(handle)}
    </Tr>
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
  onReorder,
}: {
  items: ItemDTO[];
  folders: FolderDTO[];
  schedules: ScheduleDTO[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  onPatch: (id: string, patch: ItemPatch) => void;
  onReorder: (activeId: string, overId: string) => void;
}) {
  const allChecked = items.length > 0 && items.every((i) => selected.has(i.id));
  const someChecked = items.some((i) => selected.has(i.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id));
  };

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
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        <Table size="sm" variant="simple">
          <Thead>
            <Tr>
              <Th {...th} w="28px" px={2} />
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
              <Th {...th}>Order</Th>
              <Th {...th}>Install date</Th>
            </Tr>
          </Thead>
          <Tbody>
            {items.length === 0 && (
              <Tr>
                <Td colSpan={14}>
                  <Text py={10} textAlign="center" color="gray.500">
                    No items here yet. Use New item, Quick entry, or Add from library.
                  </Text>
                </Td>
              </Tr>
            )}
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              {items.map((item) => (
                <SortableRow key={item.id} id={item.id} selected={selected.has(item.id)}>
                  {(handle) => (
                    <>
                      <Td px={2}>{handle}</Td>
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
                        {item.po && (
                          <Badge
                            as={NextLink}
                            href={`/projects/${item.projectId}/orders/${item.po.id}`}
                            colorScheme="blue"
                            variant="outline"
                          >
                            {poNumber(item.po.number)}
                          </Badge>
                        )}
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
                    </>
                  )}
                </SortableRow>
              ))}
            </SortableContext>
          </Tbody>
        </Table>
      </DndContext>
    </TableContainer>
  );
}
