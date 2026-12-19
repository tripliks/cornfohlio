"use client";

import { useState } from "react";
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
  Box,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Text,
} from "@chakra-ui/react";
import {
  AddIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  HamburgerIcon,
} from "@chakra-ui/icons";
import type { FolderDTO } from "@/lib/types";
import { money } from "@/lib/types";

export type FolderSel = "all" | "unassigned" | string;
export type Stat = { count: number; total: number };

type DragProps = Record<string, unknown>;

function Row({
  label,
  stat,
  active,
  depth = 0,
  onClick,
  chevron,
  menu,
  dragProps,
}: {
  label: string;
  stat: Stat;
  active: boolean;
  depth?: number;
  onClick: () => void;
  chevron?: React.ReactNode;
  menu?: React.ReactNode;
  dragProps?: DragProps;
}) {
  return (
    <Flex
      {...dragProps}
      align="center"
      pl={3 + depth * 4}
      pr={2}
      py={2}
      cursor="pointer"
      bg={active ? "navy.700" : undefined}
      color={active ? "white" : "gray.700"}
      borderBottom="1px solid"
      borderColor="gray.100"
      _hover={{ bg: active ? "navy.700" : "gray.50" }}
      onClick={onClick}
      role="group"
    >
      <Box w={5}>{chevron}</Box>
      <Box flex={1} minW={0}>
        <Text fontWeight={600} noOfLines={1}>
          {label}
        </Text>
        <Text fontSize="xs" opacity={0.75}>
          {stat.count} {stat.count === 1 ? "item" : "items"}
        </Text>
      </Box>
      <Text fontSize="sm" sx={{ fontVariantNumeric: "tabular-nums" }} mr={1}>
        {money(stat.total)}
      </Text>
      {menu}
    </Flex>
  );
}

/**
 * A folder and its subtree move together. Only the row is the drag handle, so
 * grabbing a child row never drags its parent.
 */
function SortableFolder({
  id,
  row,
  children,
}: {
  id: string;
  row: (dragProps: DragProps) => React.ReactNode;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  return (
    <Box
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        position: "relative",
        zIndex: isDragging ? 2 : undefined,
        opacity: isDragging ? 0.85 : 1,
        background: isDragging ? "white" : undefined,
      }}
    >
      {row({ ref: setActivatorNodeRef, ...attributes, ...listeners })}
      {children}
    </Box>
  );
}

export function FolderTree({
  folders,
  stats,
  selected,
  onSelect,
  onNewFolder,
  onRename,
  onDelete,
  onReorder,
}: {
  folders: FolderDTO[];
  stats: Map<string, Stat>;
  selected: FolderSel;
  onSelect: (s: FolderSel) => void;
  onNewFolder: (parentId: string | null) => void;
  onRename: (f: FolderDTO) => void;
  onDelete: (f: FolderDTO) => void;
  /** both ids are siblings; move `activeId` to where `overId` is */
  onReorder: (activeId: string, overId: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const a = folders.find((f) => f.id === active.id);
    const o = folders.find((f) => f.id === over.id);
    if (a && o && a.parentId === o.parentId) onReorder(a.id, o.id);
  };

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const empty: Stat = { count: 0, total: 0 };

  const childrenOf = (parentId: string | null) =>
    folders.filter((f) => f.parentId === parentId);

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const renderLevel = (parentId: string | null, depth: number): React.ReactNode => {
    const level = childrenOf(parentId);
    return (
      <SortableContext items={level.map((f) => f.id)} strategy={verticalListSortingStrategy}>
        {level.map((f) => {
      const kids = childrenOf(f.id);
      const isCollapsed = collapsed.has(f.id);
      return (
        <SortableFolder
          key={f.id}
          id={f.id}
          row={(dragProps) => (
          <Row
            dragProps={dragProps}
            label={f.name}
            depth={depth}
            stat={stats.get(f.id) ?? empty}
            active={selected === f.id}
            onClick={() => onSelect(f.id)}
            chevron={
              kids.length ? (
                <Box
                  as="span"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    toggle(f.id);
                  }}
                >
                  {isCollapsed ? <ChevronRightIcon /> : <ChevronDownIcon />}
                </Box>
              ) : null
            }
            menu={
              <Menu isLazy>
                <MenuButton
                  as={IconButton}
                  aria-label="Folder actions"
                  icon={<HamburgerIcon />}
                  size="xs"
                  variant="ghost"
                  colorScheme="gray"
                  color="inherit"
                  onClick={(e) => e.stopPropagation()}
                />
                <MenuList color="gray.800">
                  <MenuItem onClick={() => onNewFolder(f.id)}>Add subfolder</MenuItem>
                  <MenuItem onClick={() => onRename(f)}>Rename</MenuItem>
                  <MenuItem color="red.500" onClick={() => onDelete(f)}>
                    Delete folder
                  </MenuItem>
                </MenuList>
              </Menu>
            }
          />
          )}
        >
          {!isCollapsed && renderLevel(f.id, depth + 1)}
        </SortableFolder>
      );
        })}
      </SortableContext>
    );
  };

  return (
    <Box
      bg="white"
      border="2px solid"
      borderColor="navy.800"
      rounded="lg"
      overflow="hidden"
      alignSelf="start"
      w="290px"
      flexShrink={0}
    >
      <Flex
        bg="navy.800"
        color="white"
        align="center"
        justify="space-between"
        px={3}
        py={3}
        cursor="pointer"
        onClick={() => onNewFolder(null)}
      >
        <Flex align="center" gap={2} fontWeight={600}>
          <AddIcon boxSize={3} color="green.300" /> New folder
        </Flex>
      </Flex>
      <Row
        label="All Items"
        stat={stats.get("all") ?? empty}
        active={selected === "all"}
        onClick={() => onSelect("all")}
      />
      <Row
        label="Unassigned"
        stat={stats.get("unassigned") ?? empty}
        active={selected === "unassigned"}
        onClick={() => onSelect("unassigned")}
      />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        {renderLevel(null, 0)}
      </DndContext>
    </Box>
  );
}
