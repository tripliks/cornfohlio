"use client";

import NextLink from "next/link";
import { useState, useTransition } from "react";
import { Badge, Box, Flex, Heading, Link, Select, Table, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { updateShipment } from "@/lib/procurement";
import {
  SHIPMENT_COLOR,
  SHIPMENT_LABEL,
  SHIPMENT_STATUSES,
  poNumber,
  trackingUrl,
  type ShipmentRow,
  type ShipmentStatus,
} from "@/lib/procurement-types";

export function ShipmentsView({ projectId, rows }: { projectId: string; rows: ShipmentRow[] }) {
  const [filter, setFilter] = useState<"open" | "delivered" | "all">("open");
  const [, start] = useTransition();
  const today = new Date().toISOString().slice(0, 10);

  const shown = rows.filter((r) =>
    filter === "all" ? true : filter === "delivered" ? r.status === "DELIVERED" : r.status !== "DELIVERED",
  );

  return (
    <Box>
      <Flex align="center" mb={2} gap={4}>
        <Heading size="lg">Shipments</Heading>
        <Box flex={1} />
        <Select w="180px" bg="white" size="sm" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="open">Not delivered</option>
          <option value="delivered">Delivered</option>
          <option value="all">All shipments</option>
        </Select>
      </Flex>
      <Text color="gray.600" mb={5}>
        Every shipment across this project's purchase orders. Marking one delivered updates its items and order.
      </Text>

      <Box bg="white" rounded="lg" border="1px solid" borderColor="gray.200" overflow="hidden">
        <Table size="sm">
          <Thead bg="gray.100">
            <Tr>
              <Th>Order</Th>
              <Th>Supplier</Th>
              <Th>Carrier</Th>
              <Th>Tracking</Th>
              <Th isNumeric>Units</Th>
              <Th>Status</Th>
              <Th>ETA</Th>
            </Tr>
          </Thead>
          <Tbody>
            {shown.length === 0 && (
              <Tr>
                <Td colSpan={7}>
                  <Text py={10} textAlign="center" color="gray.500">
                    No shipments here.
                  </Text>
                </Td>
              </Tr>
            )}
            {shown.map((r) => {
              const url = trackingUrl(r.carrier, r.trackingNumber);
              const overdue = !!r.eta && r.eta < today && (r.status === "PENDING" || r.status === "IN_TRANSIT");
              return (
                <Tr key={r.id}>
                  <Td>
                    <Text as={NextLink} href={`/projects/${projectId}/orders/${r.poId}`} fontWeight={700} color="navy.700">
                      {poNumber(r.poNumber)}
                    </Text>
                  </Td>
                  <Td>{r.supplier}</Td>
                  <Td>{r.carrier}</Td>
                  <Td>
                    {url ? (
                      <Link href={url} isExternal color="blue.600">
                        {r.trackingNumber}
                      </Link>
                    ) : (
                      r.trackingNumber
                    )}
                  </Td>
                  <Td isNumeric>{r.units}</Td>
                  <Td>
                    <Flex align="center" gap={2}>
                      <Badge colorScheme={SHIPMENT_COLOR[r.status]}>{SHIPMENT_LABEL[r.status]}</Badge>
                      <Select
                        size="sm"
                        variant="unstyled"
                        w="20px"
                        opacity={0.6}
                        aria-label="Change shipment status"
                        value={r.status}
                        onChange={(e) =>
                          start(() => updateShipment(r.id, { status: e.target.value as ShipmentStatus }))
                        }
                      >
                        {SHIPMENT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {SHIPMENT_LABEL[s]}
                          </option>
                        ))}
                      </Select>
                    </Flex>
                  </Td>
                  <Td color={overdue ? "red.600" : undefined} fontWeight={overdue ? 600 : undefined}>
                    {r.status === "DELIVERED" ? `Delivered ${r.deliveredAt ?? ""}` : r.eta ?? ""}
                    {overdue && " (overdue)"}
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      </Box>
    </Box>
  );
}
