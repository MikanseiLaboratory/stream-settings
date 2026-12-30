import { CATEGORY_BY_ID } from "@/data/categories";
import { cn } from "@/lib/utils";
import type { CategoryId } from "@/types/actions";

interface CategoryRailProps {
  current: CategoryId;
  onSelect: (category: CategoryId) => void;
  selectedCountByCategory?: Partial<Record<CategoryId, number>>;
}

interface NavSection {
  heading?: string;
  ids: CategoryId[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    ids: ["recommended"],
  },
  {
    heading: "初期設定",
    ids: [
      "updates",
      "system",
      "background",
      "privacy",
      "input",
      "browsers",
      "apps",
      "network",
      "install",
    ],
  },
  {
    heading: "保守・返却",
    ids: ["cleanup", "restore"],
  },
];

export function CategoryRail({
  current,
  onSelect,
  selectedCountByCategory = {},
}: CategoryRailProps) {
  return (
    <nav
      aria-label="設定カテゴリ"
      className="hidden w-52 shrink-0 flex-col overflow-y-auto border-r bg-sidebar px-2 py-2.5 md:flex"
    >
      {NAV_SECTIONS.map((section, sectionIndex) => (
        <div
          key={section.heading ?? sectionIndex}
          className={sectionIndex > 0 ? "mt-3" : undefined}
        >
          {section.heading ? (
            <div className="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
              {section.heading}
            </div>
          ) : null}
          <div className="space-y-0.5">
            {section.ids.map((id) => {
              const category = CATEGORY_BY_ID[id];
              const Icon = category.icon;
              const active = id === current;
              const count = selectedCountByCategory[id] ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-background font-medium text-foreground shadow-2xs ring-1 ring-border/80 before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-[3px] before:rounded-r before:bg-primary"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">{category.label}</span>
                  {count > 0 ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "shrink-0 text-[11px] tabular-nums",
                        active ? "font-medium text-primary" : "text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
