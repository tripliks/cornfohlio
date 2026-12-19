"use client";

import NextLink from "next/link";
import { Badge, Box, Heading, Table, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { money } from "@/lib/types";
import { PO_STATUS_COLOR, PO_STATUS_LABEL, poNumber, type PoRow } from "@/lib/procurement-types";

export function OrdersView({ projectId, rows }: { projectId: string; rows: PoRow[] }) {
  return (
    <Box>
      <Heading size="lg" mb={2}>
        Purchase orders
      </Heading>
      <Text color="gray.600" mb={5}>
        To start an order, select items in the Organizer and choose Create PO.
      </Text>
      <Box bg="white" rounded="lg" border="1px solid" borderColor="gray.200" overflow="hidden">
        <Table size="sm">
          <Thead bg="gray.100">
            <Tr>
              <Th>Order</Th>
              <Th>Supplier</Th>
              <Th>Status</Th>
              <Th isNumeric>Lines</Th>
              <Th isNumeric>Total</Th>
              <Th>Shipments</Th>
              <Th>Next ETA</Th>
            </Tr>
          </Thead>
          <Tbody>
            {rows.length === 0 && (
              <Tr>
                <Td colSpan={7}>
                  <Text py={10} textAlign="center" color="gray.500">
                    No purchase orders yet.
                  </Text>
                </Td>
              </Tr>
            )}
            {rows.map((r) => (
              <Tr key={r.id} _hover={{ bg: "gray.50" }}>
                <Td>
                  <Text as={NextLink} href={`/projects/${projectId}/orders/${r.id}`} fontWeight={700} color="navy.700">
                    {poNumber(r.number)}
                  </Text>
                </Td>
                <Td>{r.supplier}</Td>
                <Td>
                  <Badge colorScheme={PO_STATUS_COLOR[r.status]}>{PO_STATUS_LABEL[r.status]}</Badge>
                </Td>
                <Td isNumeric>{r.lineCount}</Td>
                <Td isNumeric sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {money(r.total)}
                </Td>
                <Td>{r.shipments ? `${r.delivered} of ${r.shipments} delivered` : "None yet"}</Td>
                <Td>{r.nextEta ?? ""}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Box>
  );
}
