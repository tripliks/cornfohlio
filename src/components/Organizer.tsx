"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import {
  Box,
  Button,
  Flex,
  Input,
  InputGroup,
  InputLeftElement,
  Tab,
  TabList,
  Tabs,
  Text,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import {
  AddIcon,
  CopyIcon,
  DeleteIcon,
  EditIcon,
  ExternalLinkIcon,
  RepeatIcon,
  SearchIcon,
  StarIcon,
} from "@chakra-ui/icons";
import {
  addFromLibrary,
  copyItems,
  createFolder,
  createItem,
  createSchedule,
  deleteFolder,
  deleteItems,
  moveItems,
  quickEntry,
  renameFolder,
  reorderFolders,
  reorderItems,
  saveToLibrary,
  updateItem,
} from "@/lib/actions";
import { createPoFromItems } from "@/lib/procurement";
import type {
  FolderDTO,
  ItemDTO,
  ItemPatch,
  LibraryItemDTO,
  ProjectDTO,
  ScheduleDTO,
} from "@/lib/types";
import { money } from "@/lib/types";
import { FolderTree, type FolderSel, type Stat } from "./FolderTree";
import { ItemsTable } from "./ItemsTable";
import { LibraryModal, MoveCopyModal, PromptModal, QuickEntryModal } from "./Modals";

type Props = {
  project: ProjectDTO;
  projects: ProjectDTO[];
  folders: FolderDTO[];
  schedules: ScheduleDTO[];
  items: ItemDTO[];
  library: LibraryItemDTO[];
};

function ToolButton({
  icon,
  children,
  onClick,
  isDisabled,
  color,
}: {
  icon: React.ReactElement;
  children: React.ReactNode;
  onClick: () => void;
  isDisabled?: boolean;
  color?: string;
}) {
  return (
    <Button
      variant="ghost"
      colorScheme="gray"
      size="sm"
      leftIcon={icon}
      onClick={onClick}
      isDisabled={isDisabled}
      color={color}
      fontWeight={500}
    >
      {children}
    </Button>
  );
}

export function Organizer({
  project,
  projects,
  folders: serverFolders,
  schedules,
  items: serverItems,
  library,
}: Props) {
  const toast = useToast();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [folders, setFolders] = useState(serverFolders);
  useEffect(() => setFolders(serverFolders), [serverFolders]);

  const [items, setItems] = useState(serverItems);
  useEffect(() => setItems(serverItems), [serverItems]);

  const [folderSel, setFolderSel] = useState<FolderSel>("all");
  const [scheduleSel, setScheduleSel] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const folderModal = useDisclosure();
  const renameModal = useDisclosure();
  const scheduleModal = useDisclosure();
  const quickModal = useDisclosure();
  const libraryModal = useDisclosure();
  const moveModal = useDisclosure();
  const poModal = useDisclosure();
  const [newFolderParent, setNewFolderParent] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<FolderDTO | null>(null);
  const [moveMode, setMoveMode] = useState<"move" | "copy">("move");

  /* ── derived data ── */

  const subtree = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const collect = (id: string): Set<string> => {
      const hit = map.get(id);
      if (hit) return hit;
      const ids = new Set([id]);
      for (const c of folders.filter((f) => f.parentId === id)) {
        for (const x of collect(c.id)) ids.add(x);
      }
      map.set(id, ids);
      return ids;
    };
    folders.forEach((f) => collect(f.id));
    return map;
  }, [folders]);

  const stats = useMemo(() => {
    const total = (list: ItemDTO[]): Stat => ({
      count: list.length,
      total: list.reduce((sum, i) => sum + (i.tradePrice ?? 0) * i.quantity, 0),
    });
    const m = new Map<string, Stat>();
    m.set("all", total(items));
    m.set("unassigned", total(items.filter((i) => !i.folderId)));
    for (const f of folders) {
      const ids = subtree.get(f.id)!;
      m.set(f.id, total(items.filter((i) => i.folderId && ids.has(i.folderId))));
    }
    return m;
  }, [items, folders, subtree]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((i) => {
      if (folderSel === "unassigned" && i.folderId) return false;
      if (folderSel !== "all" && folderSel !== "unassigned") {
        if (!i.folderId || !subtree.get(folderSel)?.has(i.folderId)) return false;
      }
      if (scheduleSel !== "all" && i.scheduleId !== scheduleSel) return false;
      if (needle) {
        const hay = [i.name, i.manufacturer, i.modelNumber, i.symbol, i.notes]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, folderSel, scheduleSel, search, subtree]);

  const visibleTotal = visible.reduce((s, i) => s + (i.tradePrice ?? 0) * i.quantity, 0);

  const targetFolder = folderSel !== "all" && folderSel !== "unassigned" ? folderSel : null;
  const targetSchedule = scheduleSel !== "all" ? scheduleSel : null;
  const targetLabel = [
    targetFolder ? folders.find((f) => f.id === targetFolder)?.name : null,
    targetSchedule ? schedules.find((s) => s.id === targetSchedule)?.name : null,
  ]
    .filter(Boolean)
    .join(" / ") || "this project";

  /* ── actions ── */

  const run = (fn: () => Promise<unknown>, done?: string) =>
    startTransition(async () => {
      try {
        await fn();
        if (done) toast({ title: done, status: "success", duration: 2500 });
      } catch {
        toast({ title: "That didn’t save. Try again.", status: "error" });
      }
    });

  const patch = (id: string, p: ItemPatch) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...p } : i)));
    run(() => updateItem(id, p));
  };

  const ids = [...selected].filter((id) => items.some((i) => i.id === id));
  const clearSelection = () => setSelected(new Set());

  /**
   * Drag-reorder works on whatever is visible (folder, schedule, search).
   * The visible rows swap among the slots they already occupy in the full
   * list, so hidden items keep their place.
   */
  const reorder = (activeId: string, overId: string) => {
    const ordered = visible.map((i) => i.id);
    const from = ordered.indexOf(activeId);
    const to = ordered.indexOf(overId);
    if (from < 0 || to < 0) return;
    const moved = arrayMove(visible, from, to);
    const inView = new Set(ordered);
    let k = 0;
    const next = items.map((i) => (inView.has(i.id) ? moved[k++] : i));
    setItems(next);
    run(() => reorderItems(project.id, next.map((i) => i.id)));
  };

  const reorderFolderSiblings = (activeId: string, overId: string) => {
    const a = folders.find((f) => f.id === activeId);
    if (!a) return;
    const sibs = folders.filter((f) => f.parentId === a.parentId).map((f) => f.id);
    const next = arrayMove(sibs, sibs.indexOf(activeId), sibs.indexOf(overId));
    setFolders([
      ...folders.filter((f) => f.parentId !== a.parentId),
      ...next.map((id) => folders.find((f) => f.id === id)!),
    ]);
    run(() => reorderFolders(project.id, a.parentId, next));
  };

  const mostCommonManufacturer = () => {
    const counts = new Map<string, number>();
    for (const i of items) {
      if (selected.has(i.id) && i.manufacturer) counts.set(i.manufacturer, (counts.get(i.manufacturer) ?? 0) + 1);
    }
    return [...counts.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? "";
  };

  const createPo = (supplier: string) =>
    startTransition(async () => {
      const res = await createPoFromItems(project.id, ids, supplier);
      if ("error" in res) {
        toast({ title: res.error, status: "error" });
        return;
      }
      toast({
        title: "Purchase order created",
        description: res.skipped ? `${res.skipped} already on an order were skipped.` : undefined,
        status: "success",
      });
      clearSelection();
      router.push(`/projects/${project.id}/orders/${res.poId}`);
    });

  return (
    <Flex gap={5} align="start">
      <FolderTree
        folders={folders}
        stats={stats}
        selected={folderSel}
        onSelect={(s) => {
          setFolderSel(s);
          clearSelection();
        }}
        onNewFolder={(parent) => {
          setNewFolderParent(parent);
          folderModal.onOpen();
        }}
        onRename={(f) => {
          setRenaming(f);
          renameModal.onOpen();
        }}
        onReorder={reorderFolderSiblings}
        onDelete={(f) => {
          if (!window.confirm(`Delete “${f.name}” and its subfolders? Items inside become unassigned.`)) return;
          if (folderSel === f.id) setFolderSel("all");
          run(() => deleteFolder(f.id), "Folder deleted");
        }}
      />

      <Box flex={1} minW={0}>
        <Flex align="center" wrap="wrap" gap={1} mb={3}>
          <Text fontSize="xl" fontWeight={700} mr={3}>
            Organizer
          </Text>
          <ToolButton icon={<AddIcon color="green.500" />} onClick={() => run(() => createItem(project.id, targetFolder, targetSchedule))}>
            New item
          </ToolButton>
          <ToolButton icon={<RepeatIcon color="green.500" />} onClick={quickModal.onOpen}>
            Quick entry
          </ToolButton>
          <ToolButton icon={<StarIcon color="green.500" />} onClick={libraryModal.onOpen}>
            Add from library
          </ToolButton>
          <Box w="1px" h="22px" bg="gray.300" mx={2} />
          <ToolButton
            icon={<CopyIcon />}
            isDisabled={!ids.length}
            onClick={() => {
              setMoveMode("copy");
              moveModal.onOpen();
            }}
          >
            Copy
          </ToolButton>
          <ToolButton
            icon={<ExternalLinkIcon />}
            isDisabled={!ids.length}
            onClick={() => {
              setMoveMode("move");
              moveModal.onOpen();
            }}
          >
            Move
          </ToolButton>
          <ToolButton
            icon={<StarIcon />}
            isDisabled={!ids.length}
            onClick={() =>
              run(() => saveToLibrary(ids), `Saved ${ids.length} to library`)
            }
          >
            Save to library
          </ToolButton>
          <ToolButton icon={<EditIcon />} isDisabled={!ids.length} onClick={poModal.onOpen}>
            Create PO
          </ToolButton>
          <ToolButton
            icon={<DeleteIcon />}
            color="red.500"
            isDisabled={!ids.length}
            onClick={() => {
              run(() => deleteItems(ids), `Moved ${ids.length} to recycle bin`);
              clearSelection();
            }}
          >
            Delete
          </ToolButton>
          <Box flex={1} />
          <InputGroup size="sm" w="240px" bg="white">
            <InputLeftElement pointerEvents="none">
              <SearchIcon color="gray.400" />
            </InputLeftElement>
            <Input
              placeholder="Search items"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              rounded="md"
            />
          </InputGroup>
        </Flex>

        <Tabs
          variant="line"
          index={scheduleSel === "all" ? 0 : schedules.findIndex((s) => s.id === scheduleSel) + 1}
          onChange={(idx) => {
            if (idx === schedules.length + 1) return scheduleModal.onOpen();
            setScheduleSel(idx === 0 ? "all" : schedules[idx - 1].id);
            clearSelection();
          }}
          mb={3}
        >
          <TabList overflowX="auto" overflowY="hidden">
            <Tab whiteSpace="nowrap">All product view</Tab>
            {schedules.map((s) => (
              <Tab key={s.id} whiteSpace="nowrap">
                {s.name}
              </Tab>
            ))}
            <Tab aria-label="New schedule">
              <AddIcon boxSize={3} />
            </Tab>
          </TabList>
        </Tabs>

        <ItemsTable
          items={visible}
          folders={folders}
          schedules={schedules}
          selected={selected}
          onToggle={(id) =>
            setSelected((prev) => {
              const next = new Set(prev);
              if (!next.delete(id)) next.add(id);
              return next;
            })
          }
          onToggleAll={(checked) => setSelected(checked ? new Set(visible.map((i) => i.id)) : new Set())}
          onPatch={patch}
          onReorder={reorder}
        />

        <Flex justify="space-between" mt={3} color="gray.600" fontSize="sm">
          <Text>
            {visible.length} {visible.length === 1 ? "item" : "items"}
            {ids.length > 0 && ` · ${ids.length} selected`}
          </Text>
          <Text fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }}>
            Total {money(visibleTotal)}
          </Text>
        </Flex>
      </Box>

      <PromptModal
        isOpen={folderModal.isOpen}
        onClose={folderModal.onClose}
        title={newFolderParent ? "New subfolder" : "New folder"}
        label="Folder name"
        confirmLabel="Create folder"
        onSubmit={(name) => run(() => createFolder(project.id, name, newFolderParent))}
      />
      <PromptModal
        isOpen={renameModal.isOpen}
        onClose={renameModal.onClose}
        title="Rename folder"
        label="Folder name"
        initial={renaming?.name}
        confirmLabel="Save name"
        onSubmit={(name) => renaming && run(() => renameFolder(renaming.id, name))}
      />
      <PromptModal
        isOpen={scheduleModal.isOpen}
        onClose={scheduleModal.onClose}
        title="New schedule"
        label="Schedule name, like Lighting or Casegoods"
        confirmLabel="Create schedule"
        onSubmit={(name) => run(() => createSchedule(project.id, name))}
      />
      <PromptModal
        isOpen={poModal.isOpen}
        onClose={poModal.onClose}
        title={`Create purchase order for ${ids.length} ${ids.length === 1 ? "item" : "items"}`}
        label="Supplier"
        initial={mostCommonManufacturer()}
        confirmLabel="Create order"
        onSubmit={createPo}
      />
      <QuickEntryModal
        isOpen={quickModal.isOpen}
        onClose={quickModal.onClose}
        targetLabel={targetLabel}
        onSubmit={(text) => run(() => quickEntry(project.id, text, targetFolder, targetSchedule))}
      />
      <LibraryModal
        isOpen={libraryModal.isOpen}
        onClose={libraryModal.onClose}
        library={library}
        targetLabel={targetLabel}
        onSubmit={(libIds) =>
          run(() => addFromLibrary(project.id, libIds, targetFolder, targetSchedule))
        }
      />
      <MoveCopyModal
        isOpen={moveModal.isOpen}
        onClose={moveModal.onClose}
        mode={moveMode}
        count={ids.length}
        projects={projects}
        currentProjectId={project.id}
        folders={folders}
        onSubmit={({ projectId, folderId }) => {
          if (moveMode === "move") run(() => moveItems(ids, folderId), "Moved");
          else run(() => copyItems(ids, projectId, folderId), "Copied");
          clearSelection();
        }}
      />
    </Flex>
  );
}
