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
      title="削除するアプリを選ぶ"
      description="標準セットの中から、このPCで削除したいアプリだけを残します。チェックを外したアプリは削除しません。"
      className="max-w-2xl"
      footer={
        <>
          <div className="mr-auto text-xs text-muted-foreground">
            {checked.size}件を削除 / 全{apps.length}件
          </div>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button
            type="button"
            disabled={checked.size === 0}
            onClick={() => onConfirm([...checked])}
          >
            この内容で決定
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="アプリ名・説明・IDで検索"
            aria-label="削除するアプリを検索"
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={visibleApps.length === 0}
          onClick={selectVisible}
        >
          表示中をすべて選択
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={checked.size === 0}
          onClick={() => setChecked(new Set())}
        >
          すべて解除
        </Button>
      </div>

      <div className="mt-3 max-h-[48vh] overflow-y-auto rounded-lg border">
        {visibleApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center text-sm text-muted-foreground">
            <p>一致するアプリがありません。</p>
            <Button
              type="button"
              size="sm"
              variant="link"
              className="mt-1"
              onClick={() => setQuery("")}
            >
              検索を解除
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {visibleApps.map((app) => {
              const isChecked = checked.has(app.id);
              return (
                <li key={app.id} className="flex items-start gap-3 px-3.5 py-3">
                  <input
                    id={`debloat-app-${app.id}`}
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-primary"
                    checked={isChecked}
                    onChange={(event) => toggleApp(app.id, event.target.checked)}
                    aria-label={`${app.displayName}を削除する`}
                  />
                  <label htmlFor={`debloat-app-${app.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-medium">{app.displayName}</span>
                      {app.method === "WinGet" ? <Badge tone="outline">WinGet</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {app.description}
                    </p>
                    <code className="mt-1 block truncate font-mono text-[10px] text-muted-foreground/80">
                      {app.id}
                    </code>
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
