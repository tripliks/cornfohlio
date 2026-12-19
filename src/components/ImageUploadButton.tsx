"use client";

import { useRef, useState } from "react";
import { Button, type ButtonProps, useToast } from "@chakra-ui/react";
import { uploadImage } from "@/lib/upload-client";

export function ImageUploadButton({
  onUploaded,
  multiple,
  children = "Upload image",
  ...rest
}: {
  onUploaded: (url: string) => void | Promise<void>;
  multiple?: boolean;
  children?: React.ReactNode;
} & Omit<ButtonProps, "onClick" | "children">) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const handle = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        await onUploaded(await uploadImage(f));
      }
    } catch (e) {
      toast({ title: e instanceof Error ? e.message : "Upload failed", status: "error" });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        multiple={multiple}
        hidden
        onChange={(e) => handle(e.target.files)}
      />
      <Button
        size="sm"
        variant="outline"
        colorScheme="gray"
        isLoading={busy}
        onClick={() => input.current?.click()}
        {...rest}
      >
        {children}
      </Button>
    </>
  );
}
