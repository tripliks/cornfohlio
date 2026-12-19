"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  IconButton,
  Image,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tr,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import {
  createShipment,
  deletePo,
  deleteShipment,
  removePoLine,
  setPoStatus,
  updatePo,
  updatePoLine,
  updateShipment,
} from "@/lib/procurement";
import {
  CARRIERS,
  PO_STATUS_COLOR,
  PO_STATUS_LABEL,
  PO_TRANSITIONS,
  SHIPMENT_COLOR,
  SHIPMENT_LABEL,
  SHIPMENT_STATUSES,
  poNumber,
  trackingUrl,
  type PoDTO,
  type PoLineDTO,
  type PoStatus,
  type ShipmentDTO,
  type ShipmentStatus,
} from "@/lib/procurement-types";
import { money } from "@/lib/types";
import { NumberCell, TextCell } from "./cells";

const TRANSITION_LABEL: Record<PoStatus, string> = {
  DRAFT: "Reopen as draft",
  SENT: "Mark as sent",
  CONFIRMED: "Mark as confirmed",
  PARTIAL: "",
  RECEIVED: "",
  CANCELLED: "Cancel order",
};

function AddShipmentModal({
  isOpen,
  onClose,
  poId,
  lines,
}: {
  isOpen: boolean;
  onClose: () => void;
  poId: string;
  lines: PoLineDTO[];
}) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const open = lines.filter((l) => l.quantity - l.allocated > 0);

  const [carrier, setCarrier] = useState<string>("UPS");
  const [tracking, setTracking] = useState("");
  const [eta, setEta] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setCarrier("UPS");
    setTracking("");
    setEta("");
    setQty(Object.fromEntries(open.map((l) => [l.id, String(l.quantity - l.allocated)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const chosen = open
    .map((l) => ({ poLineId: l.id, quantity: Math.trunc(Number(qty[l.id])) || 0 }))
    .filter((l) => l.quantity > 0);

  const submit = () =>
    start(async () => {
      const res = await createShipment(poId, { carrier, trackingNumber: tracking, eta, lines: chosen });
      if ("error" in res) {
        toast({ title: res.error, status: "error" });
        return;
      }
      toast({ title: "Shipment added", status: "success", duration: 2500 });
      onClose();
    });

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Add shipment</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {open.length === 0 ? (
            <Text color="gray.600">Every line on this order is already on a shipment.</Text>
          ) : (
            <>
              <Flex gap={3} mb={4} wrap="wrap">
                <FormControl w="130px">
                  <FormLabel>Carrier</FormLabel>
                  <Select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
                    {CARRIERS.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </FormControl>
                <FormControl flex={1} minW="180px">
                  <FormLabel>Tracking number</FormLabel>
                  <Input value={tracking} onChange={(e) => setTracking(e.target.value)} />
                </FormControl>
                <FormControl w="170px">
                  <FormLabel>Expected delivery</FormLabel>
                  <Input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
                </FormControl>
              </Flex>

              <Text fontWeight={600} mb={2}>
                What's in this shipment
              </Text>
              {open.map((l) => {
                const left = l.quantity - l.allocated;
                return (
                  <Flex key={l.id} align="center" gap={3} py={2} borderBottom="1px solid" borderColor="gray.100">
                    <Checkbox
                      isChecked={Number(qty[l.id]) > 0}
                      onChange={(e) => setQty((q) => ({ ...q, [l.id]: e.target.checked ? String(left) : "0" }))}
                      aria-label={`Include ${l.description}`}
                    />
                    <Text flex={1} noOfLines={2}>
                      {l.description}
                    </Text>
                    <Text fontSize="sm" color="gray.500" whiteSpace="nowrap">
                      of {left}
                    </Text>
                    <Input
                      w="72px"
                      size="sm"
                      type="number"
                      min={0}
                      max={left}
                      value={qty[l.id] ?? ""}
                      onChange={(e) => setQty((q) => ({ ...q, [l.id]: e.target.value }))}
                    />
                  </Flex>
                );
              })}
            </>
          )}
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" colorScheme="gray" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} isLoading={pending} isDisabled={!chosen.length}>
            Add shipment
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function ShipmentCard({
  s,
  onPatch,
  onDelete,
}: {
  s: ShipmentDTO;
  onPatch: (p: Parameters<typeof updateShipment>[1]) => void;
  onDelete: () => void;
}) {
  const url = trackingUrl(s.carrier, s.trackingNumber);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = !!s.eta && s.eta < today && (s.status === "PENDING" || s.status === "IN_TRANSIT");

  return (
    <Box bg="white" border="1px solid" borderColor={s.status === "EXCEPTION" ? "red.300" : "gray.200"} rounded="lg" p={4} mb={3}>
      <Flex gap={4} wrap="wrap" align="center">
        <Select
          size="sm"
          w="110px"
          value={s.carrier ?? ""}
          onChange={(e) => onPatch({ carrier: e.target.value })}
          aria-label="Carrier"
        >
          <option value="">Carrier</option>
          {CARRIERS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Box w="200px">
          <TextCell value={s.trackingNumber} placeholder="Tracking number" onCommit={(v) => onPatch({ trackingNumber: v })} />
        </Box>
        {url && (
          <Link href={url} isExternal fontSize="sm" color="blue.600">
            Track package
          </Link>
        )}
        <Box flex={1} />
        <Badge colorScheme={SHIPMENT_COLOR[s.status]}>{SHIPMENT_LABEL[s.status]}</Badge>
        <Select
          size="sm"
          w="140px"
          value={s.status}
          aria-label="Shipment status"
          onChange={(e) => onPatch({ status: e.target.value as ShipmentStatus })}
        >
          {SHIPMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {SHIPMENT_LABEL[st]}
            </option>
          ))}
        </Select>
        <IconButton aria-label="Delete shipment" icon={<DeleteIcon />} size="sm" variant="ghost" colorScheme="red" onClick={onDelete} />
      </Flex>

      <Flex gap={6} mt={3} fontSize="sm" color="gray.600" wrap="wrap" align="center">
        <Flex align="center" gap={2}>
          <Text>Expected</Text>
          <Input
            type="date"
            size="sm"
            w="150px"
            value={s.eta ?? ""}
            onChange={(e) => onPatch({ eta: e.target.value || null })}
          />
          {overdue && (
            <Text color="red.600" fontWeight={600}>
              Overdue
            </Text>
          )}
        </Flex>
        {s.shippedAt && <Text>Shipped {s.shippedAt}</Text>}
        {s.deliveredAt && <Text>Delivered {s.deliveredAt}</Text>}
      </Flex>

      <Text mt={3} fontSize="sm">
        {s.lines.map((l) => `${l.quantity} × ${l.description}`).join(" · ")}
      </Text>
    </Box>
  );
}

export function PoDetailView({ po }: { po: PoDTO }) {
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const shipModal = useDisclosure();

  const [lines, setLines] = useState(po.lines);
  useEffect(() => setLines(po.lines), [po.lines]);

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      try {
        await fn();
      } catch {
        toast({ title: "That didn't save. Try again.", status: "error" });
      }
    });

  const editable = po.status === "DRAFT";
  const total = lines.reduce((s, l) => s + (l.unitPrice ?? 0) * l.quantity, 0);
  const canShip = po.status !== "DRAFT" && po.status !== "CANCELLED";

  const patchLine = (id: string, p: { quantity?: number; unitPrice?: number | null }) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...p } : l)));
    run(() => updatePoLine(id, p));
  };

  return (
    <Box>
      <Text as={NextLink} href={`/projects/${po.projectId}/orders`} fontSize="sm" color="gray.600">
        ← All purchase orders
      </Text>

      <Flex align="center" gap={3} mt={2} mb={5} wrap="wrap">
        <Heading size="lg">{poNumber(po.number)}</Heading>
        <Badge colorScheme={PO_STATUS_COLOR[po.status]} fontSize="sm" px={2}>
          {PO_STATUS_LABEL[po.status]}
        </Badge>
        <Box flex={1} />
        {PO_TRANSITIONS[po.status].map((next) => (
          <Button
            key={next}
            size="sm"
            variant={next === "CANCELLED" ? "outline" : "solid"}
            colorScheme={next === "CANCELLED" ? "red" : "green"}
            onClick={() => {
              if (next === "CANCELLED" && !window.confirm("Cancel this order? Its items go back to Approved.")) return;
              run(() => setPoStatus(po.id, next));
            }}
          >
            {TRANSITION_LABEL[next]}
          </Button>
        ))}
        {(po.status === "DRAFT" || po.status === "CANCELLED") && (
          <Button
            size="sm"
            variant="ghost"
            colorScheme="red"
            onClick={() => {
              if (!window.confirm("Delete this order?")) return;
              start(async () => {
                await deletePo(po.id);
                router.push(`/projects/${po.projectId}/orders`);
              });
            }}
          >
            Delete order
          </Button>
        )}
      </Flex>

      <Flex gap={4} mb={6} wrap="wrap" bg="white" p={4} rounded="lg" border="1px solid" borderColor="gray.200">
        <FormControl flex={1} minW="220px">
          <FormLabel fontSize="sm">Supplier</FormLabel>
          <TextCell value={po.supplier} fontWeight={600} onCommit={(v) => run(() => updatePo(po.id, { supplier: v }))} />
        </FormControl>
        <FormControl flex={1} minW="220px">
          <FormLabel fontSize="sm">Supplier email</FormLabel>
          <TextCell value={po.supplierEmail} placeholder="orders@supplier.com" onCommit={(v) => run(() => updatePo(po.id, { supplierEmail: v }))} />
        </FormControl>
        <FormControl flex={2} minW="260px">
          <FormLabel fontSize="sm">Notes</FormLabel>
          <TextCell value={po.notes} placeholder="Delivery instructions, terms…" onCommit={(v) => run(() => updatePo(po.id, { notes: v }))} />
        </FormControl>
      </Flex>

      <Heading size="md" mb={3}>
        Lines
      </Heading>
      <Box bg="white" rounded="lg" border="1px solid" borderColor="gray.200" overflow="hidden" mb={2}>
        <Table size="sm">
          <Thead bg="gray.100">
            <Tr>
              <Th w="56px" />
              <Th>Description</Th>
              <Th isNumeric w="90px">Qty</Th>
              <Th isNumeric>Unit price</Th>
              <Th isNumeric>Total</Th>
              <Th>Delivered</Th>
              <Th w="48px" />
            </Tr>
          </Thead>
          <Tbody>
            {lines.map((l) => (
              <Tr key={l.id}>
                <Td>
                  <Box w="40px" h="40px" bg="gray.100" rounded="md" overflow="hidden">
                    {l.imageUrl && <Image src={l.imageUrl} alt="" w="100%" h="100%" objectFit="contain" bg="white" />}
                  </Box>
                </Td>
                <Td fontWeight={600}>{l.description}</Td>
                <Td isNumeric>
                  {editable ? (
                    <NumberCell integer value={l.quantity} onCommit={(q) => patchLine(l.id, { quantity: q ?? 1 })} />
                  ) : (
                    l.quantity
                  )}
                </Td>
                <Td isNumeric>
                  {editable ? (
                    <NumberCell value={l.unitPrice} placeholder="0.00" onCommit={(p) => patchLine(l.id, { unitPrice: p })} />
                  ) : (
                    money(l.unitPrice)
                  )}
                </Td>
                <Td isNumeric fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {l.unitPrice != null ? money(l.unitPrice * l.quantity) : ""}
                </Td>
                <Td>
                  <Text color={l.delivered >= l.quantity ? "green.600" : undefined} fontWeight={l.delivered >= l.quantity ? 600 : undefined}>
                    {l.delivered} of {l.quantity}
                  </Text>
                </Td>
                <Td>
                  {editable && (
                    <IconButton
                      aria-label="Remove line"
                      icon={<DeleteIcon />}
                      size="xs"
                      variant="ghost"
                      colorScheme="red"
                      onClick={() => run(() => removePoLine(l.id))}
                    />
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
      <Flex justify="flex-end" mb={8}>
        <Text fontWeight={700} fontSize="lg" sx={{ fontVariantNumeric: "tabular-nums" }}>
          Total {money(total)}
        </Text>
      </Flex>

      <Flex align="center" mb={3}>
        <Heading size="md">Shipments</Heading>
        <Box flex={1} />
        <Button size="sm" onClick={shipModal.onOpen} isDisabled={!canShip}>
          Add shipment
        </Button>
      </Flex>
      {!canShip && (
        <Text color="gray.600" mb={3}>
          {po.status === "DRAFT" ? "Mark the order as sent to start tracking shipments." : "This order is cancelled."}
        </Text>
      )}
      {canShip && po.shipments.length === 0 && (
        <Text color="gray.600" mb={3}>
          No shipments yet. Add one when the supplier gives you tracking details.
        </Text>
      )}
      {po.shipments.map((s) => (
        <ShipmentCard
          key={s.id}
          s={s}
          onPatch={(p) => run(() => updateShipment(s.id, p))}
          onDelete={() => {
            if (window.confirm("Delete this shipment?")) run(() => deleteShipment(s.id));
          }}
        />
      ))}

      <AddShipmentModal isOpen={shipModal.isOpen} onClose={shipModal.onClose} poId={po.id} lines={lines} />
    </Box>
  );
}
