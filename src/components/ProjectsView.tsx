"use client";

import NextLink from "next/link";
import {
  Box,
  Button,
  ButtonGroup,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Text,
} from "@chakra-ui/react";
import { createProject, deleteProject, duplicateProject } from "@/lib/actions";
import { money } from "@/lib/types";

export type ProjectRow = {
  id: string;
  name: string;
  client: string | null;
  items: number;
  total: number;
};

export function ProjectsView({ projects }: { projects: ProjectRow[] }) {
  return (
    <Box maxW="960px" mx="auto" py={10} px={6}>
      <Heading size="lg" letterSpacing="0.14em" color="navy.800" mb={8}>
        SPECBOOK
      </Heading>

      <Box as="form" action={createProject} bg="white" p={5} rounded="lg" border="1px solid" borderColor="gray.200" mb={8}>
        <Text fontWeight={700} mb={3}>
          New project
        </Text>
        <Flex gap={4} align="end" wrap="wrap">
          <FormControl flex={2} minW="200px" isRequired>
            <FormLabel>Project name</FormLabel>
            <Input name="name" placeholder="Tartine, Harbor Hotel lobby…" />
          </FormControl>
          <FormControl flex={1} minW="160px">
            <FormLabel>Client</FormLabel>
            <Input name="client" />
          </FormControl>
          <Button type="submit">Create project</Button>
        </Flex>
      </Box>

      {projects.length === 0 && (
        <Text color="gray.600" textAlign="center" py={10}>
          No projects yet. Create one above to start a spec book.
        </Text>
      )}

      {projects.map((p) => (
        <Flex
          key={p.id}
          bg="white"
          p={4}
          mb={3}
          rounded="lg"
          border="1px solid"
          borderColor="gray.200"
          align="center"
          gap={4}
        >
          <Box flex={1} minW={0}>
            <Text as={NextLink} href={`/projects/${p.id}`} fontWeight={700} fontSize="lg" _hover={{ color: "green.600" }}>
              {p.name}
            </Text>
            {p.client && (
              <Text fontSize="sm" color="gray.500">
                {p.client}
              </Text>
            )}
          </Box>
          <Box textAlign="right">
            <Text fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }}>
              {money(p.total)}
            </Text>
            <Text fontSize="sm" color="gray.500">
              {p.items} {p.items === 1 ? "item" : "items"}
            </Text>
          </Box>
          <ButtonGroup size="sm" variant="outline" colorScheme="gray">
            <Button as={NextLink} href={`/projects/${p.id}`} colorScheme="green" variant="solid">
              Open
            </Button>
            <Button onClick={() => duplicateProject(p.id)}>Duplicate</Button>
            <Button
              colorScheme="red"
              onClick={() => {
                if (window.confirm(`Delete “${p.name}” and everything in it? This can’t be undone.`))
                  deleteProject(p.id);
              }}
            >
              Delete
            </Button>
          </ButtonGroup>
        </Flex>
      ))}
    </Box>
  );
}
