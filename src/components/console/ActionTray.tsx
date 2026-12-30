import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import X from "lucide-react/dist/esm/icons/x";
import { Button } from "@/components/ui/button";
import { actionDisplayLabel } from "@/data/catalog";
import { targetUnavailableReason } from "@/lib/executor";
import { selectionLabel, type ActionMap } from "@/lib/selection";
import type { SelectionEntry } from "@/types/actions";

interface ActionTrayProps {
  entries: SelectionEntry[];
  actionsById: ActionMap;
  hasPrevious: boolean;
  onRemove: (id: string) => void;
  onClear: () => void;
  onReview: () => void;
  onLoadStandard: () => void;
  onLoadPrevious: () => void;
}

function trayState(entries: SelectionEntry[], actionsById: ActionMap) {
  const unavailable: string[] = [];
  let destructiveCount = 0;
  for (const entry of entries) {
    const action = actionsById[entry.id];
    if (!action) {
      unavailable.push(entry.id);
      continue;
    }
    if (targetUnavailableReason({ entry, action })) {
      unavailable.push(action.label);
    }
    if (action.impact === "destructive") {
      destructiveCount += 1;
    }
  }
  return { unavailable, destructiveCount };
}

export function ActionTray({
  entries,
  actionsById,
  hasPrevious,
  onRemove,
  onClear,
  onReview,
  onLoadStandard,
  onLoadPrevious,
}: ActionTrayProps) {
  const { unavailable, destructiveCount } = trayState(entries, actionsById);
  const canReview = entries.length > 0 && unavailable.length === 0;

  return (
    <aside
      aria-label="実行予定"
      className="hidden w-72 shrink-0 flex-col border-l bg-sidebar md:flex"
    >
      <div className="border-b px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold">実行予定</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {entries.length}件
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={onLoadStandard}
          >
            配信PC標準
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            disabled={!hasPrevious}
            onClick={onLoadPrevious}
          >
            前回
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto h-7 px-2 text-xs text-muted-foreground"
            disabled={entries.length === 0}
            onClick={onClear}
          >
            すべて外す
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {entries.length === 0 ? (
          <div className="flex h-full min-h-36 flex-col items-center justify-center px-5 text-center">
            <div className="text-xs font-medium text-foreground">
              選択された項目はありません
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              一覧から項目にチェックを入れると、実行順に表示されます。
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-border/70">
            {entries.map((entry, index) => {
              const action = actionsById[entry.id];
              const isUnavailable = Boolean(
                action && targetUnavailableReason({ entry, action }),
              );
              const label = action ? actionDisplayLabel(action, entry) : entry.id;
              return (
                <li
                  key={entry.id}
                  className="group flex items-start gap-2 px-3 py-2 transition-colors hover:bg-sidebar-accent/70"
                >
                  <span className="mt-0.5 w-4 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs leading-snug text-foreground" title={label}>
                      {label}
                    </div>
                    {isUnavailable ? (
                      <div className="mt-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                        現在実行できません
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="mt-0.5 rounded p-0.5 text-muted-foreground opacity-65 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                    onClick={() => onRemove(entry.id)}
                    aria-label={`${action ? selectionLabel(entry, actionsById) : entry.id}を実行予定から外す`}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="space-y-2 border-t bg-background/60 px-3.5 py-3">
        {destructiveCount > 0 ? (
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>取り消し不可の操作が {destructiveCount} 件含まれています。</span>
          </p>
        ) : null}
        {unavailable.length > 0 ? (
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>実行できない項目があります。外すか再読み込みしてください。</span>
          </p>
        ) : null}
        <Button
          type="button"
          className="h-9 w-full text-[13px]"
          disabled={!canReview}
          onClick={onReview}
        >
          確認して実行
        </Button>
      </div>
    </aside>
  );
}

export function MobileTrayBar({
  entries,
  actionsById,
  onReview,
}: Pick<ActionTrayProps, "entries" | "actionsById" | "onReview">) {
  const { unavailable } = trayState(entries, actionsById);
  const canReview = entries.length > 0 && unavailable.length === 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t bg-sidebar px-4 py-2.5 md:hidden">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold">実行予定 {entries.length}件</div>
        <div className="truncate text-[11px] text-muted-foreground">
          {entries.length === 0
            ? "項目を選択すると追加されます"
            : unavailable.length > 0
              ? "実行できない項目があります"
              : "内容を確認してから実行します"}
        </div>
      </div>
      <Button type="button" size="sm" disabled={!canReview} onClick={onReview}>
        確認して実行
      </Button>
    </div>
  );
}
