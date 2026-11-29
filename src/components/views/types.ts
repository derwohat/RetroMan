export type ViewType = "SHELF" | "SPINE" | "CDWALL" | "SIMPLE" | "TABLE";
export type MediaType = "GAME" | "MUSIC" | "VIDEO" | "FILM" | "SERIE" | "BOOK" | "COMIC" | "MANGA" | "CONSOLE" | "CUSTOM";

export const VIEW_AVAILABILITY: Record<MediaType, ViewType[]> = {
  GAME:    ["SHELF", "SIMPLE", "TABLE"],
  MUSIC:   ["SHELF", "CDWALL", "SIMPLE", "TABLE"],
  VIDEO:   ["SHELF", "SIMPLE", "TABLE"],
  FILM:    ["SHELF", "SIMPLE", "TABLE"],
  SERIE:   ["SHELF", "SIMPLE", "TABLE"],
  BOOK:    ["SHELF", "SPINE", "SIMPLE", "TABLE"],
  COMIC:   ["SHELF", "SPINE", "SIMPLE", "TABLE"],
  MANGA:   ["SHELF", "SPINE", "SIMPLE", "TABLE"],
  CONSOLE: ["SHELF", "SIMPLE", "TABLE"],
  CUSTOM:  ["SHELF", "SIMPLE", "TABLE"],
};

export const VIEW_LABELS: Record<ViewType, string> = {
  SHELF:  "Kacheln",
  SPINE:  "Rücken",
  CDWALL: "CD-Wand",
  SIMPLE: "Regal",
  TABLE:  "Tabelle",
};

export const VIEW_ICONS: Record<ViewType, string> = {
  SHELF:  "▦",
  SPINE:  "▥",
  CDWALL: "⊞",
  SIMPLE: "◫",
  TABLE:  "☰",
};

export type ViewItem = {
  id: string;
  collectionId: string;
  title: string;
  year: number | null;
  condition: string | null;
  isFavorite: boolean;
  collectionStatus: string;
  purchasePrice: number | null;
  store: string | null;
  location: string | null;
  quantity: number;
  barcode: string | null;
  notes: string | null;
  images: Array<{ url: string | null; filePath: string | null; isPrimary: boolean }>;
  tags: Array<{
    groupId: string;
    tagValue: { id: string; value: string };
    tagGroup: { id: string; name: string };
  }>;
  customFields: Array<{ value: string; field: { name: string; fieldKey: string } }>;
};

export type CategoryField = {
  id: string;
  name: string;
  fieldKey: string;
  fieldType: string;
  options: string[];
  required: boolean;
};

export const CONDITION_LABELS: Record<string, string> = {
  MINT: "Mint", VERY_GOOD: "Sehr gut", GOOD: "Gut", USED: "Gebraucht", POOR: "Schlecht",
};

// Solid fill with dark text: the contrast depends only on fill and text, never on
// the surface behind, so the same five colours read on cards, on cover images and
// in every theme (>= 5.2:1). The fill class must stay first: SpineView takes it as
// the background of the condition strip via split(" ")[0].
export const CONDITION_COLORS: Record<string, string> = {
  MINT:      "bg-green-500 text-neutral-950 border-transparent",
  VERY_GOOD: "bg-cyan-500 text-neutral-950 border-transparent",
  GOOD:      "bg-yellow-500 text-neutral-950 border-transparent",
  USED:      "bg-orange-500 text-neutral-950 border-transparent",
  POOR:      "bg-red-500 text-neutral-950 border-transparent",
};

export interface ViewProps {
  items: ViewItem[];
  categoryIcon: string;
  visibleTags: string[];
  fields: CategoryField[];
  chipGroups: Array<{ groupId: string; name: string; color: string; linkedField?: string | null }>;
  size?: number; // 1 (smallest) – 5 (largest), default 3
}
