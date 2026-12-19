"use client";

import { useState, useTransition } from "react";
import { Box, Button, Flex, Heading, Image, Input, SimpleGrid, Text } from "@chakra-ui/react";
import { addMoodImage } from "@/lib/actions";
import { ImageUploadButton } from "./ImageUploadButton";

export function MoodboardView({
  projectId,
  images,
}: {
  projectId: string;
  images: { id: string; url: string; name: string }[];
}) {
  const [url, setUrl] = useState("");
  const [pending, start] = useTransition();

  const add = () => {
    if (!url.trim()) return;
    start(async () => {
      await addMoodImage(projectId, url);
      setUrl("");
    });
  };

  return (
    <Box>
      <Heading size="lg" mb={2}>
        Mood boards
      </Heading>
      <Text color="gray.600" mb={5}>
        Every image in the project shows up here. Upload images or paste a URL,
        then fill in the specs later from the Organizer.
      </Text>
      <Flex gap={3} mb={6} maxW="760px" align="center">
        <ImageUploadButton multiple size="md" onUploaded={(u) => addMoodImage(projectId, u)} flexShrink={0}>
          Upload images
        </ImageUploadButton>
        <Input
          bg="white"
          placeholder="https://… image URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <Button onClick={add} isLoading={pending} isDisabled={!url.trim()} flexShrink={0}>
          Add image
        </Button>
      </Flex>

      {images.length === 0 ? (
        <Text color="gray.500" py={10} textAlign="center">
          No images yet.
        </Text>
      ) : (
        <SimpleGrid columns={{ base: 2, md: 3, xl: 5 }} gap={4}>
          {images.map((img) => (
            <Box key={img.id} bg="white" rounded="lg" overflow="hidden" border="1px solid" borderColor="gray.200">
              <Image src={img.url} alt={img.name} w="100%" h="180px" objectFit="cover" />
              <Text px={3} py={2} fontSize="sm" noOfLines={1} color={img.name ? "gray.800" : "gray.400"}>
                {img.name || "Untitled"}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
      )}
    </Box>
  );
}
