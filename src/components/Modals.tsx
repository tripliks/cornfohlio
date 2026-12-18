"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormLabel,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Text,
  Textarea,
  Flex,
} from "@chakra-ui/react";
import { SearchIcon } from "@chakra-ui/icons";
import type { FolderDTO, LibraryItemDTO, ProjectDTO } from "@/lib/types";
import { money } from "@/lib/types";

type BaseProps = { isOpen: boolean; onClose: () => void };

export function PromptModal({
  isOpen,
  onClose,
  title,
  label,
  initial = "",
  confirmLabel,
  onSubmit,
}: BaseProps & {
  title: string;
  label: string;
  initial?: string;
  confirmLabel: string;
  onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if (isOpen) setValue(initial);
  }, [isOpen, initial]);

  const submit = () => {
    if (!value.trim()) return;
    onSubmit(value.trim());
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FormControl>
            <FormLabel>{label}</FormLabel>
            <Input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </FormControl>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" colorScheme="gray" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} isDisabled={!value.trim()}>
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export function QuickEntryModal({
  isOpen,
  onClose,
  targetLabel,
  onSubmit,
}: BaseProps & { targetLabel: string; onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (isOpen) setText("");
  }, [isOpen]);
  const lines = text.split("\n").filter((l) => l.trim()).length;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Quick entry</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Text color="gray.600" mb={3} fontSize="sm">
            One item per line. Start a line with a quantity, like “4 x Dining
            chair”. Details can come later. Items are added to {targetLabel}.
          </Text>
          <Textarea
            autoFocus
            rows={9}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Range\nRange hood\nDishwasher\n6 x Pendant light"}
          />
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" colorScheme="gray" onClick={onClose}>
            Cancel
          </Button>
          <Button
            isDisabled={!lines}
            onClick={() => {
              onSubmit(text);
              onClose();
            }}
          >
            Add {lines || ""} {lines === 1 ? "item" : "items"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export function LibraryModal({
  isOpen,
  onClose,
  library,
  targetLabel,
  onSubmit,
}: BaseProps & {
  library: LibraryItemDTO[];
  targetLabel: string;
  onSubmit: (ids: string[]) => void;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (isOpen) {
      setQ("");
      setPicked(new Set());
    }
  }, [isOpen]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return library;
    return library.filter((l) =>
      [l.name, l.manufacturer, l.modelNumber, l.notes]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [library, q]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Add from library</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <InputGroup mb={3}>
            <InputLeftElement pointerEvents="none">
              <SearchIcon color="gray.400" />
            </InputLeftElement>
            <Input
              autoFocus
              placeholder="Search name, manufacturer, model"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </InputGroup>
          {library.length === 0 && (
            <Text color="gray.500" py={6} textAlign="center">
              The library is empty. Select items in the Organizer and choose
              “Save to library” to build it.
            </Text>
          )}
          {library.length > 0 && shown.length === 0 && (
            <Text color="gray.500" py={6} textAlign="center">
              Nothing matches “{q}”.
            </Text>
          )}
          {shown.map((l) => (
            <Flex
              key={l.id}
              align="center"
              gap={3}
              py={2}
              borderBottom="1px solid"
              borderColor="gray.100"
            >
              <Checkbox
                isChecked={picked.has(l.id)}
                onChange={(e) =>
                  setPicked((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.add(l.id);
                    else next.delete(l.id);
                    return next;
                  })
                }
              />
              <Box w="48px" h="48px" bg="gray.100" rounded="md" overflow="hidden" flexShrink={0}>
                {l.imageUrl && <Image src={l.imageUrl} alt="" w="100%" h="100%" objectFit="cover" />}
              </Box>
              <Box flex={1} minW={0}>
                <Text fontWeight={600} noOfLines={1}>
                  {l.name}
                </Text>
                <Text fontSize="sm" color="gray.500" noOfLines={1}>
                  {[l.manufacturer, l.modelNumber].filter(Boolean).join(" · ")}
                </Text>
              </Box>
              <Text sx={{ fontVariantNumeric: "tabular-nums" }}>{money(l.tradePrice)}</Text>
            </Flex>
          ))}
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" colorScheme="gray" onClick={onClose}>
            Cancel
          </Button>
          <Button
            isDisabled={!picked.size}
            onClick={() => {
              onSubmit([...picked]);
              onClose();
            }}
          >
            Add {picked.size || ""} to {targetLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export function MoveCopyModal({
  isOpen,
  onClose,
  mode,
  count,
  projects,
  currentProjectId,
  folders,
  onSubmit,
}: BaseProps & {
  mode: "move" | "copy";
  count: number;
  projects: ProjectDTO[];
  currentProjectId: string;
  folders: FolderDTO[];
  onSubmit: (target: { projectId: string; folderId: string | null }) => void;
}) {
  const [projectId, setProjectId] = useState(currentProjectId);
  const [folderId, setFolderId] = useState("");
  useEffect(() => {
    if (isOpen) {
      setProjectId(currentProjectId);
      setFolderId("");
    }
  }, [isOpen, currentProjectId]);

  const sameProject = projectId === currentProjectId;
  const path = (f: FolderDTO): string => {
    const parent = folders.find((x) => x.id === f.parentId);
    return parent ? `${path(parent)} / ${f.name}` : f.name;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {mode === "move" ? "Move" : "Copy"} {count} {count === 1 ? "item" : "items"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {mode === "copy" && (
            <FormControl mb={4}>
              <FormLabel>Project</FormLabel>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </FormControl>
          )}
          <FormControl>
            <FormLabel>Folder</FormLabel>
            {sameProject ? (
              <Select value={folderId} onChange={(e) => setFolderId(e.target.value)}>
                <option value="">Unassigned</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {path(f)}
                  </option>
                ))}
              </Select>
            ) : (
              <Text fontSize="sm" color="gray.600">
                Items land in Unassigned in the other project. Their schedules
                are matched by name.
              </Text>
            )}
          </FormControl>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" colorScheme="gray" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSubmit({ projectId, folderId: sameProject && folderId ? folderId : null });
              onClose();
            }}
          >
            {mode === "move" ? "Move" : "Copy"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
