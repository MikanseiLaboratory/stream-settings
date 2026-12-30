import { CATEGORIES } from "@/data/categories";
import { cn } from "@/lib/utils";
import type { CategoryId } from "@/types/actions";

interface CategoryRailProps {
  current: CategoryId;
  onSelect: (category: CategoryId) => void;
  counts: Record<string, number>;
}

export function CategoryRail({ current, onSelect, counts }: CategoryRailProps) {
  return (
    <nav
      aria-label="設定カテゴリ"
      className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r bg-muted/20 p-3 md:flex"
    >
      <div className="space-y-1">
        {CATEGORIES.map((category) => {
          const Icon = category.icon;
          const active = category.id === current;
          const count = counts[category.id] ?? 0;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-background font-semibold text-foreground shadow-xs ring-1 ring-border"
                  : "text-muted-foreground hover:bg-background/70 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{category.label}</span>
              {count > 0 ? (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="mt-auto px-3 pt-5 text-[11px] leading-relaxed text-muted-foreground">
        選んだ項目は自動では実行されません。右の実行予定を確認してから実行します。
      </p>
    </nav>
  );
}
