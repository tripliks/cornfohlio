import { extendTheme } from "@chakra-ui/react";

const font =
  '"Avenir Next", "Segoe UI", "Helvetica Neue", system-ui, -apple-system, sans-serif';

export const theme = extendTheme({
  fonts: { heading: font, body: font },
  colors: {
    navy: {
      50: "#eef1f7",
      100: "#d5dcec",
      200: "#aab8d8",
      300: "#7f94c2",
      400: "#546fab",
      500: "#3d5489",
      600: "#34456f",
      700: "#2e3d62",
      800: "#2a3858",
      900: "#1f2a43",
    },
    green: {
      50: "#f0f8e9",
      100: "#d9edc8",
      200: "#bfe0a2",
      300: "#a1d177",
      400: "#86c456",
      500: "#6cb33f",
      600: "#59992f",
      700: "#467a25",
      800: "#345c1c",
      900: "#233e13",
    },
  },
  styles: {
    global: {
      body: { bg: "#f5f6f9", color: "gray.800" },
    },
  },
  components: {
    Button: { defaultProps: { colorScheme: "green" } },
    Checkbox: { defaultProps: { colorScheme: "green" } },
    Tabs: { defaultProps: { colorScheme: "green" } },
  },
});
