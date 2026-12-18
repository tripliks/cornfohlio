"use client";

import { useEffect, useState } from "react";
import { Input } from "@chakra-ui/react";

const commitOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === "Enter") e.currentTarget.blur();
  if (e.key === "Escape") e.currentTarget.blur();
};

/** Text input that saves on blur, so a typed edit is one write, not one per key. */
export function TextCell({
  value,
  onCommit,
  placeholder,
  fontWeight,
}: {
  value: string | null;
  onCommit: (v: string) => void;
  placeholder?: string;
  fontWeight?: string | number;
}) {
  const [v, setV] = useState(value ?? "");
  useEffect(() => setV(value ?? ""), [value]);
  return (
    <Input
      size="sm"
      variant="unstyled"
      px={2}
      value={v}
      placeholder={placeholder}
      fontWeight={fontWeight}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== (value ?? "") && onCommit(v)}
      onKeyDown={commitOnEnter}
      _focus={{ bg: "white", boxShadow: "0 0 0 2px var(--chakra-colors-green-400)", rounded: "sm" }}
    />
  );
}

export function NumberCell({
  value,
  onCommit,
  integer,
  placeholder,
}: {
  value: number | null;
  onCommit: (v: number | null) => void;
  integer?: boolean;
  placeholder?: string;
}) {
  const fmt = (n: number | null) => (n == null ? "" : String(n));
  const [v, setV] = useState(fmt(value));
  useEffect(() => setV(fmt(value)), [value]);

  const commit = () => {
    const t = v.trim();
    if (t === "") return value !== null && onCommit(null);
    const n = Number(t.replace(",", "."));
    if (!Number.isFinite(n)) return setV(fmt(value));
    const next = integer ? Math.trunc(n) : Math.round(n * 100) / 100;
    if (next !== value) onCommit(next);
    else setV(fmt(value));
  };

  return (
    <Input
      size="sm"
      variant="unstyled"
      px={2}
      textAlign="right"
      inputMode="decimal"
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={commitOnEnter}
      _focus={{ bg: "white", boxShadow: "0 0 0 2px var(--chakra-colors-green-400)", rounded: "sm" }}
    />
  );
}
