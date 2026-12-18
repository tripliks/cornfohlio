"use client";

import { useState, useTransition } from "react";
import { Box, Button, Checkbox, Flex, Heading, Table, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { emptyRecycleBin, purgeItems, restoreItems } from "@/lib/actions";
import { money } from "@/lib/types";

export type BinRow = {
  id: string;
  name: string;
  manufacturer: string | null;
  quantity: number;
  tradePrice: number | null;
  deletedAt: string;
};

export function RecycleBinView({ projectId, rows }: { projectId: string; rows: BinRow[] }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const ids = [...picked].filter((id) => rows.some((r) => r.id === id));

  return (
    <Box>
      <Heading size="lg" mb={2}>
        Recycle bin
      </Heading>
      <Text color="gray.600" mb={5}>
        Deleted items stay here until you delete them forever.
      </Text>
      <Flex gap={2} mb={4}>
        <Button
          isDisabled={!ids.length}
          isLoading={pending}
          onClick={() =>
            start(async () => {
              await restoreItems(ids);
              setPicked(new Set());
            })
          }
        >
          Restore {ids.length || ""}
        </Button>
        <Button
          colorScheme="red"
          variant="outline"
          isDisabled={!ids.length}
          onClick={() => {
            if (window.confirm(`Delete ${ids.length} item(s) forever?`))
              start(async () => {
                await purgeItems(ids);
                setPicked(new Set());
              });
          }}
        >
          Delete forever
        </Button>
        <Box flex={1} />
        <Button
          colorScheme="red"
          variant="ghost"
          isDisabled={!rows.length}
          onClick={() => {
            if (window.confirm("Empty the recycle bin? This can’t be undone.")) start(() => emptyRecycleBin(projectId));
          }}
        >
          Empty recycle bin
        </Button>
      </Flex>

      <Box bg="white" rounded="lg" border="1px solid" borderColor="gray.200" overflow="hidden">
        <Table size="sm">
          <Thead bg="gray.100">
            <Tr>
              <Th w="40px">
                <Checkbox
                  isChecked={rows.length > 0 && ids.length === rows.length}
                  onChange={(e) => setPicked(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())}
                  aria-label="Select all"
                />
              </Th>
              <Th>Product name</Th>
              <Th>Manufacturer</Th>
              <Th isNumeric>Qty</Th>
              <Th isNumeric>Trade price</Th>
              <Th>Deleted</Th>
            </Tr>
          </Thead>
          <Tbody>
            {rows.length === 0 && (
              <Tr>
                <Td colSpan={6}>
                  <Text py={8} textAlign="center" color="gray.500">
                    The recycle bin is empty.
                  </Text>
                </Td>
              </Tr>
            )}
            {rows.map((r) => (
              <Tr key={r.id}>
                <Td>
                  <Checkbox
                    isChecked={picked.has(r.id)}
                    onChange={(e) =>
                      setPicked((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(r.id);
                        else next.delete(r.id);
                        return next;
                      })
                    }
                  />
                </Td>
                <Td fontWeight={600}>{r.name || "Untitled item"}</Td>
                <Td>{r.manufacturer}</Td>
                <Td isNumeric>{r.quantity}</Td>
                <Td isNumeric>{money(r.tradePrice)}</Td>
                <Td>{r.deletedAt}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Box>
  );
}
