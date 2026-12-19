"use client";

import NextLink from "next/link";
import { useState } from "react";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  IconButton,
  Image,
  Input,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import { createLibraryItem, deleteLibraryItem } from "@/lib/actions";
import { money, type LibraryItemDTO } from "@/lib/types";
import { ImageUploadButton } from "./ImageUploadButton";

export function LibraryView({
  items,
  backHref,
}: {
  items: LibraryItemDTO[];
  backHref: string | null;
}) {
  const [image, setImage] = useState("");
  return (
    <Box maxW="1040px" mx="auto" py={8} px={6}>
      <Flex align="center" mb={5} gap={4}>
        <Heading size="lg">Library</Heading>
        <Box flex={1} />
        <Button as={NextLink} href={backHref ?? "/projects"} variant="outline" colorScheme="gray">
          {backHref ? "Back to project" : "All projects"}
        </Button>
      </Flex>
      <Text color="gray.600" mb={5}>
        Products you reuse across projects. Save items from the Organizer, or add one here.
      </Text>

      <Box
        as="form"
        action={async (fd: FormData) => {
          await createLibraryItem(fd);
          setImage("");
        }} bg="white" p={4} rounded="lg" border="1px solid" borderColor="gray.200" mb={6}>
        <Flex gap={3} wrap="wrap" align="end">
          <FormControl flex={2} minW="180px" isRequired>
            <FormLabel>Name</FormLabel>
            <Input name="name" size="sm" />
          </FormControl>
          <FormControl flex={1} minW="140px">
            <FormLabel>Manufacturer</FormLabel>
            <Input name="manufacturer" size="sm" />
          </FormControl>
          <FormControl flex={1} minW="120px">
            <FormLabel>Model #</FormLabel>
            <Input name="modelNumber" size="sm" />
          </FormControl>
          <FormControl w="110px">
            <FormLabel>Trade price</FormLabel>
            <Input name="tradePrice" size="sm" type="number" step="0.01" min="0" />
          </FormControl>
          <FormControl flex={2} minW="180px">
            <FormLabel>Image</FormLabel>
            <Flex gap={2}>
              <Input
                name="imageUrl"
                size="sm"
                placeholder="URL, or upload"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
              <ImageUploadButton onUploaded={setImage} flexShrink={0}>
                Upload
              </ImageUploadButton>
            </Flex>
          </FormControl>
          <Button type="submit" size="sm">
            Add to library
          </Button>
        </Flex>
      </Box>

      <Box bg="white" rounded="lg" border="1px solid" borderColor="gray.200" overflow="hidden">
        <Table size="sm">
          <Thead bg="gray.100">
            <Tr>
              <Th w="64px">Image</Th>
              <Th>Product name</Th>
              <Th>Manufacturer</Th>
              <Th>Model #</Th>
              <Th isNumeric>Trade price</Th>
              <Th w="48px" />
            </Tr>
          </Thead>
          <Tbody>
            {items.length === 0 && (
              <Tr>
                <Td colSpan={6}>
                  <Text py={8} textAlign="center" color="gray.500">
                    The library is empty.
                  </Text>
                </Td>
              </Tr>
            )}
            {items.map((l) => (
              <Tr key={l.id}>
                <Td>
                  <Box w="48px" h="48px" bg="gray.100" rounded="md" overflow="hidden">
                    {l.imageUrl && <Image src={l.imageUrl} alt="" w="100%" h="100%" objectFit="contain" />}
                  </Box>
                </Td>
                <Td fontWeight={600}>{l.name}</Td>
                <Td>{l.manufacturer}</Td>
                <Td>{l.modelNumber}</Td>
                <Td isNumeric>{money(l.tradePrice)}</Td>
                <Td>
                  <IconButton
                    aria-label={`Delete ${l.name}`}
                    icon={<DeleteIcon />}
                    size="xs"
                    variant="ghost"
                    colorScheme="red"
                    onClick={() => deleteLibraryItem(l.id)}
                  />
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Box>
  );
}
