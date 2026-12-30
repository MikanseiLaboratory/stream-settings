import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import X from "lucide-react/dist/esm/icons/x";
import { Button } from "@/components/ui/button";
import { actionDisplayLabel } from "@/data/catalog";
import { targetUnavailableReason } from "@/lib/executor";
import type { ActionMap } from "@/lib/selection";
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
  let unavailableCount = 0;
  let destructiveCount = 0;
  for (const entry of entries) {
    const action = actionsById[entry.id];
    if (!action || targetUnavailableReason({ entry, action })) unavailableCount += 1;
    if (action?.impact === "destructive") destructiveCount += 1;
  }
  const canReview = entries.length > 0 && unavailableCount === 0;

  return (
    <aside
      aria-label="実行予定"
      className="flex w-72 shrink-0 flex-col border-l bg-sidebar"
    >
      <div className="border-b px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold">実行予定</h2>
          <span className="text-xs tabular-nums text-muted-foreground">{entries.length}件</span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            title="配信PC標準の初期選択に戻す"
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
            title="前回起動時に保存された選択を読み込む"
            onClick={onLoadPrevious}
          >
            前回の選択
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
            <div className="text-xs font-medium text-foreground">選択された項目はありません</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              一覧から項目にチェックを入れると、実行順に表示されます。
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-border/70">
            {entries.map((entry, index) => {
              const action = actionsById[entry.id];
              const unavailableReason = action
                ? targetUnavailableReason({ entry, action })
                : "現在実行できません";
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
                    {unavailableReason ? (
                      <div className="mt-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                        {unavailableReason}
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="mt-0.5 rounded p-0.5 text-muted-foreground opacity-65 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                    onClick={() => onRemove(entry.id)}
                    aria-label={`${label}を実行予定から外す`}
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
        {unavailableCount > 0 ? (
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>実行できない項目が{unavailableCount}件あります。外すか一覧を再読み込みしてください。</span>
          </p>
        ) : null}
        <Button type="button" className="h-9 w-full text-[13px]" disabled={!canReview} onClick={onReview}>
          {entries.length > 0 ? `実行内容を確認（${entries.length}件）` : "実行内容を確認"}
        </Button>
      </div>
    </aside>
  );
}
