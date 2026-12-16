import type { ReactNode } from "react";

export interface TabBarEntry<Id extends string> {
  id: Id;
  label: string;
}

/**
 * Tab bar after ImmoMan (Codebook product-standards.md "Reiter-Leiste",
 * Brandbook §14), moved here unchanged from the profile page so every page
 * with tabs uses the same one: full width of the content area; the active tab
 * is the tinted brand surface with a 1px brand edge inside (ring-inset, so it
 * changes no height) and brand text — no filled pill, no underline. The text
 * uses the -strong token: on the tint, --primary-text misses 4.5:1 in two dark
 * themes. It scrolls sideways when narrow instead of wrapping. Sizes stay in
 * rem so the tabs follow the user's font size setting like every other
 * control. The weight sits in the two branches, not in the shared classes, so
 * the two weights never compete.
 */
export function TabBar<Id extends string>({
  label,
  tabs,
  active,
  onSelect,
}: {
  /** Names the navigation for screen readers. */
  label: string;
  tabs: readonly TabBarEntry<Id>[];
  active: Id;
  onSelect: (id: Id) => void;
}): ReactNode {
  return (
    <div className="overflow-x-auto">
      <nav aria-label={label} className="flex w-max min-w-full gap-1 rounded-lg border border-border bg-muted p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id)}
            aria-current={active === tab.id ? "page" : undefined}
            className={`flex-none whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm transition-colors ${
              active === tab.id
                ? "bg-primary/10 font-semibold text-primary-text-strong ring-1 ring-inset ring-primary/55"
                : "font-medium text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
