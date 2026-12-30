import type { ModuleType } from "@/store/useAppStore";

export const NAV_ITEMS: { key: ModuleType; label: string }[] = [
  { key: "sandbox", label: "Sandbox" },
  { key: "neural-net", label: "Neural Net" },
  { key: "blueprint", label: "Blueprint" },
  { key: "typewriter", label: "Typewriter" },
  { key: "editors-desk", label: "Editor's Desk" },
  { key: "lookbook", label: "Lookbook" },
  { key: "timeline", label: "Timeline" },
];
