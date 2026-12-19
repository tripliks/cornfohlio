"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Box,
  Button,
  Flex,
  Icon,
  Select,
  Text,
  Tooltip,
} from "@chakra-ui/react";
import {
  AddIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  DeleteIcon,
  DownloadIcon,
  EditIcon,
  HamburgerIcon,
  InfoOutlineIcon,
  StarIcon,
  TimeIcon,
  ViewIcon,
} from "@chakra-ui/icons";
import type { ProjectDTO } from "@/lib/types";

type NavItem = { label: string; href: string; icon: React.ElementType; exact?: boolean };

export function Shell({
  projects,
  current,
  children,
}: {
  projects: ProjectDTO[];
  current: ProjectDTO;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const base = `/projects/${current.id}`;

  const nav: NavItem[] = [
    { label: "Organizer", href: base, icon: HamburgerIcon, exact: true },
    { label: "Dashboard", href: `${base}/dashboard`, icon: InfoOutlineIcon },
    { label: "Mood boards", href: `${base}/moodboards`, icon: ViewIcon },
    { label: "Purchase orders", href: `${base}/orders`, icon: EditIcon },
    { label: "Shipments", href: `${base}/shipments`, icon: TimeIcon },
    { label: "Library", href: "/library", icon: StarIcon },
    { label: "Recycle bin", href: `${base}/recycle-bin`, icon: DeleteIcon },
  ];

  const isActive = (n: NavItem) =>
    n.exact ? pathname === n.href : pathname.startsWith(n.href);

  return (
    <Flex minH="100vh">
      <Flex
        as="nav"
        direction="column"
        bg="navy.800"
        color="whiteAlpha.900"
        w={collapsed ? "64px" : "248px"}
        flexShrink={0}
        position="sticky"
        top={0}
        h="100vh"
        transition="width .15s"
      >
        <Flex align="center" h="64px" px={4} bg="navy.700">
          <NextLink href="/projects">
            <Text fontWeight={800} letterSpacing="0.14em" fontSize="lg">
              {collapsed ? "S" : "SPECBOOK"}
            </Text>
          </NextLink>
        </Flex>

        <Button
          as={NextLink}
          href="/projects"
          leftIcon={collapsed ? undefined : <AddIcon boxSize={3} />}
          m={4}
          rounded="full"
          size="md"
        >
          {collapsed ? <AddIcon boxSize={3} /> : "Projects"}
        </Button>

        <Box flex={1} overflowY="auto">
          {nav.map((n) => (
            <Tooltip key={n.href} label={n.label} isDisabled={!collapsed} placement="right">
              <Flex
                as={NextLink}
                href={n.href}
                align="center"
                gap={3}
                px={5}
                py={3}
                fontWeight={500}
                color={isActive(n) ? "green.300" : "whiteAlpha.900"}
                bg={isActive(n) ? "navy.700" : undefined}
                borderLeft="3px solid"
                borderColor={isActive(n) ? "green.400" : "transparent"}
                _hover={{ bg: "navy.700" }}
              >
                <Icon as={n.icon} boxSize={4} />
                {!collapsed && <Text>{n.label}</Text>}
              </Flex>
            </Tooltip>
          ))}
        </Box>

        <Flex
          as="button"
          align="center"
          gap={2}
          px={5}
          py={3}
          fontSize="sm"
          color="green.300"
          onClick={() => setCollapsed((c) => !c)}
        >
          <Icon as={collapsed ? ArrowRightIcon : ArrowLeftIcon} boxSize={3} />
          {!collapsed && "Click to collapse"}
        </Flex>
      </Flex>

      <Flex direction="column" flex={1} minW={0}>
        <Flex
          as="header"
          h="64px"
          px={6}
          gap={4}
          align="center"
          bg="white"
          borderBottom="1px solid"
          borderColor="gray.200"
        >
          <Text color="gray.500">Project:</Text>
          <Select
            variant="flushed"
            w="260px"
            value={current.id}
            onChange={(e) => router.push(`/projects/${e.target.value}`)}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          {current.client && (
            <Text color="gray.500" fontSize="sm">
              Client: {current.client}
            </Text>
          )}
          <Box flex={1} />
          <Button
            as="a"
            href={`/api/projects/${current.id}/export`}
            variant="ghost"
            leftIcon={<DownloadIcon />}
            colorScheme="gray"
          >
            Download CSV
          </Button>
        </Flex>
        <Box flex={1} minW={0} p={6}>
          {children}
        </Box>
      </Flex>
    </Flex>
  );
}
