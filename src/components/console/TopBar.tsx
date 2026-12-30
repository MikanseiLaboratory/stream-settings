import type { RefObject } from "react";
import Info from "lucide-react/dist/esm/icons/info";
import Search from "lucide-react/dist/esm/icons/search";
import Settings from "lucide-react/dist/esm/icons/settings";
import ShieldAlert from "lucide-react/dist/esm/icons/shield-alert";
import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TopBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  elevated: boolean | null;
  searchInputRef: RefObject<HTMLInputElement>;
}

export function TopBar({
  query,
  onQueryChange,
  onOpenSettings,
  onOpenAbout,
  elevated,
  searchInputRef,
}: TopBarProps) {
  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b bg-background px-4 py-2.5 lg:px-6">
      <div className="mr-2 flex min-w-0 items-center gap-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
          SS
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold tracking-tight">Stream Settings</div>
          <div className="text-[11px] text-muted-foreground">配信PC 運用コンソール</div>
        </div>
      </div>

      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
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
          placeholder="設定を検索（例：再起動、マウス、OBS）"
          aria-label="設定を検索"
          className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-10 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        {!query ? (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
            /
          </kbd>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5">
        {elevated === true ? (
          <Badge tone="success" title="管理者として実行中">
            <ShieldCheck className="size-3" />
            管理者
          </Badge>
        ) : elevated === false ? (
          <Badge tone="warning" title="一部の操作には管理者権限が必要です">
            <ShieldAlert className="size-3" />
            一般権限
          </Badge>
        ) : (
          <Badge tone="outline">権限を確認中</Badge>
        )}
        <Button type="button" size="sm" variant="ghost" onClick={onOpenSettings}>
          <Settings className="size-4" />
          <span className="hidden sm:inline">設定</span>
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onOpenAbout}>
          <Info className="size-4" />
          <span className="hidden sm:inline">情報</span>
        </Button>
      </div>
    </header>
  );
}
