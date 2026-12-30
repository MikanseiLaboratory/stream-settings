import { useEffect, useMemo, useState } from "react";
import Search from "lucide-react/dist/esm/icons/search";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { normalizeSearchText } from "@/lib/search";
import type { DebloatAppInfo } from "@/types/actions";

interface AppPickerDialogProps {
  open: boolean;
  apps: DebloatAppInfo[];
  selectedIds: string[];
  onOpenChange: (open: boolean) => void;
  onConfirm: (appIds: string[]) => void;
}

export function AppPickerDialog({
  open,
  apps,
  selectedIds,
  onOpenChange,
  onConfirm,
}: AppPickerDialogProps) {
  const [checked, setChecked] = useState<Set<string>>(() => new Set(selectedIds));
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) {
      const selectable = new Set(apps.map((app) => app.id));
      setChecked(new Set(selectedIds.filter((id) => selectable.has(id))));
      setQuery("");
    }
    // Only reset when the dialog opens; selection changes while open are local edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const visibleApps = useMemo(() => {
    const normalized = normalizeSearchText(query);
    if (!normalized) {
      return apps;
    }
    const tokens = normalized.split(/\s+/).filter(Boolean);
    return apps.filter((app) => {
      const haystack = normalizeSearchText(
        `${app.displayName} ${app.description} ${app.id}`,
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [apps, query]);

  const toggleApp = (id: string, enabled: boolean) => {
    setChecked((current) => {
      const next = new Set(current);
      if (enabled) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const selectVisible = () => {
    setChecked((current) => {
      const next = new Set(current);
      for (const app of visibleApps) {
        next.add(app.id);
      }
      return next;
    });
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="削除対象アプリの選択"
      description="チェックを入れたアプリを実行予定に追加します（この画面ではまだ削除されません）。"
      className="max-w-2xl"
      footer={
        <>
          <div className="mr-auto text-xs tabular-nums text-muted-foreground">
            削除対象 {checked.size}件 / 全{apps.length}件
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={checked.size === 0}
            onClick={() => onConfirm([...checked])}
          >
            実行予定に反映
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="アプリ名・説明・パッケージIDで絞り込み"
            aria-label="削除対象アプリを絞り込み"
            className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-[13px] outline-none placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-2.5 text-xs"
          disabled={visibleApps.length === 0}
          onClick={selectVisible}
        >
          表示中を全選択
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 px-2.5 text-xs"
          disabled={checked.size === 0}
          onClick={() => setChecked(new Set())}
        >
          すべて解除
        </Button>
      </div>

      <div className="mt-3 max-h-[48vh] overflow-y-auto rounded-md border bg-background">
        {visibleApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-xs text-muted-foreground">
            <p>一致するアプリがありません。</p>
            <Button
              type="button"
              size="sm"
              variant="link"
              className="mt-1 h-auto p-0 text-xs"
              onClick={() => setQuery("")}
            >
              検索をクリア
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {visibleApps.map((app) => {
              const isChecked = checked.has(app.id);
              return (
                <li
                  key={app.id}
                  className={
                    isChecked
                      ? "flex items-start gap-2.5 bg-primary/[0.04] px-3 py-2 dark:bg-primary/[0.08]"
                      : "flex items-start gap-2.5 px-3 py-2 hover:bg-accent/40"
                  }
                >
                  <input
                    id={`debloat-app-${app.id}`}
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
                    checked={isChecked}
                    onChange={(event) => toggleApp(app.id, event.target.checked)}
                    aria-label={`${app.displayName}を削除対象にする`}
                  />
                  <label htmlFor={`debloat-app-${app.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium">
                          {app.displayName}
                        </span>
                        {app.method === "WinGet" ? <Badge tone="outline">WinGet</Badge> : null}
                      </div>
                      <code className="shrink-0 font-mono text-[10px] text-muted-foreground/75">
                        {app.id}
                      </code>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {app.description}
                    </p>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
