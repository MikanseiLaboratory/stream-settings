import type { RefObject } from "react";
import Info from "lucide-react/dist/esm/icons/info";
import Search from "lucide-react/dist/esm/icons/search";
import Settings from "lucide-react/dist/esm/icons/settings";
import ShieldAlert from "lucide-react/dist/esm/icons/shield-alert";
import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal";
import X from "lucide-react/dist/esm/icons/x";
import { Button } from "@/components/ui/button";

interface TopBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onRelaunchAdmin?: () => void;
  elevated: boolean | null;
  searchInputRef: RefObject<HTMLInputElement>;
}

export function TopBar({
  query,
  onQueryChange,
  onOpenSettings,
  onOpenAbout,
  onRelaunchAdmin,
  elevated,
  searchInputRef,
}: TopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b bg-sidebar px-3.5">
      <div className="flex w-48 shrink-0 items-center gap-2">
        <SlidersHorizontal className="size-4 shrink-0 text-primary" />
        <span className="truncate text-[13px] font-semibold tracking-tight">
          Stream Settings
        </span>
      </div>

      <div className="relative min-w-0 max-w-md flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={searchInputRef}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              onQueryChange("");
            }
          }}
          placeholder="項目を検索..."
          aria-label="項目を検索"
          className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-8 text-[13px] outline-none transition-colors placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="検索をクリア"
            className="absolute right-1.5 top-1/2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground sm:block">
            /
          </kbd>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {elevated === true ? (
          <span
            className="inline-flex items-center gap-1.5 px-2 text-xs text-muted-foreground"
            title="管理者権限で実行中"
          >
            <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>管理者</span>
          </span>
        ) : elevated === false ? (
          <button
            type="button"
            onClick={onRelaunchAdmin}
            title="現在は一般権限です。クリックして管理者として再起動します"
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-amber-600/30 bg-amber-500/10 px-2 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300"
          >
            <ShieldAlert className="size-3.5" />
            <span>管理者で再起動</span>
          </button>
        ) : (
          <span className="px-2 text-xs text-muted-foreground">権限確認中</span>
        )}

        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />

        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1.5 px-2.5 text-xs"
          onClick={onOpenSettings}
        >
          <Settings className="size-3.5" />
          <span>設定</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1.5 px-2.5 text-xs"
          onClick={onOpenAbout}
        >
          <Info className="size-3.5" />
          <span>情報</span>
        </Button>
      </div>
    </header>
  );
}
