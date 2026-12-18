"use client";

import { Badge, Box, Flex, Heading, Progress, SimpleGrid, Stat, StatLabel, StatNumber, Text } from "@chakra-ui/react";
import { STATUS_COLOR, STATUS_LABEL, money, type ItemStatus } from "@/lib/types";

type Group = { label: string; count: number; total: number };

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box bg="white" p={5} rounded="lg" border="1px solid" borderColor="gray.200">
      <Heading size="sm" mb={4}>
        {title}
      </Heading>
      {children}
    </Box>
  );
}

function Bars({ rows, grand }: { rows: Group[]; grand: number }) {
  if (!rows.length) return <Text color="gray.500">Nothing to show yet.</Text>;
  return (
    <>
      {rows.map((r) => (
        <Box key={r.label} mb={3}>
          <Flex justify="space-between" fontSize="sm" mb={1}>
            <Text fontWeight={600}>
              {r.label} <Text as="span" color="gray.500" fontWeight={400}>({r.count})</Text>
            </Text>
            <Text sx={{ fontVariantNumeric: "tabular-nums" }}>{money(r.total)}</Text>
          </Flex>
          <Progress value={grand ? (r.total / grand) * 100 : 0} size="sm" rounded="full" />
        </Box>
      ))}
    </>
  );
}

export function DashboardView({
  projectName,
  itemCount,
  total,
  unpriced,
  bySchedule,
  byFolder,
  byStatus,
}: {
  projectName: string;
  itemCount: number;
  total: number;
  unpriced: number;
  bySchedule: Group[];
  byFolder: Group[];
  byStatus: { status: ItemStatus; count: number; total: number }[];
}) {
  return (
    <Box>
      <Heading size="lg" mb={5}>
        {projectName}
      </Heading>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={6}>
        <Stat bg="white" p={5} rounded="lg" border="1px solid" borderColor="gray.200">
          <StatLabel>Budget (trade price × quantity)</StatLabel>
          <StatNumber>{money(total)}</StatNumber>
        </Stat>
        <Stat bg="white" p={5} rounded="lg" border="1px solid" borderColor="gray.200">
          <StatLabel>Items</StatLabel>
          <StatNumber>{itemCount}</StatNumber>
        </Stat>
        <Stat bg="white" p={5} rounded="lg" border="1px solid" borderColor="gray.200">
          <StatLabel>Items without a price</StatLabel>
          <StatNumber color={unpriced ? "orange.500" : undefined}>{unpriced}</StatNumber>
        </Stat>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 3 }} gap={4}>
        <Card title="Spend by schedule">
          <Bars rows={bySchedule} grand={total} />
        </Card>
        <Card title="Spend by folder">
          <Bars rows={byFolder} grand={total} />
        </Card>
        <Card title="Status">
          {byStatus.length === 0 && <Text color="gray.500">Nothing to show yet.</Text>}
          {byStatus.map((s) => (
            <Flex key={s.status} justify="space-between" align="center" py={2} borderBottom="1px solid" borderColor="gray.100">
              <Badge colorScheme={STATUS_COLOR[s.status]}>{STATUS_LABEL[s.status]}</Badge>
              <Text fontSize="sm" sx={{ fontVariantNumeric: "tabular-nums" }}>
                {s.count} · {money(s.total)}
              </Text>
            </Flex>
          ))}
        </Card>
      </SimpleGrid>
    </Box>
  );
}
