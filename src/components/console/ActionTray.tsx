import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import ListChecks from "lucide-react/dist/esm/icons/list-checks";
import X from "lucide-react/dist/esm/icons/x";
import { Badge } from "@/components/ui/badge";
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
      className="hidden w-80 shrink-0 flex-col border-l bg-muted/15 lg:flex"
    >
      <div className="border-b px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ListChecks className="size-4" />
            実行予定
          </h2>
          <Badge tone={entries.length > 0 ? "default" : "muted"}>{entries.length}件</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={onLoadStandard}>
            配信PC標準
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasPrevious}
            onClick={onLoadPrevious}
          >
            前回の選択
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {entries.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center text-center">
            <div className="text-sm font-medium">まだ何も選ばれていません</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              左のカードから項目を選ぶと、実行する順番にここへ並びます。
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {entries.map((entry, index) => {
              const action = actionsById[entry.id];
              const isUnavailable = Boolean(action && targetUnavailableReason({ entry, action }));
              return (
                <li
                  key={entry.id}
                  className="flex items-start gap-2 rounded-lg border bg-background px-2.5 py-2"
                >
                  <span className="mt-0.5 w-4 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-relaxed">
                      {action ? actionDisplayLabel(action, entry) : entry.id}
                    </div>
                    {action?.impact === "destructive" ? (
                      <div className="mt-1 text-[11px] text-red-700 dark:text-red-300">
                        取り消せない操作です
                      </div>
                    ) : null}
                    {isUnavailable ? (
                      <div className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">
                        現在は実行できません
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="mt-0.5 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

      <div className="space-y-2.5 border-t px-4 py-4">
        {destructiveCount > 0 ? (
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            取り消せない操作が{destructiveCount}件含まれています。
          </p>
        ) : null}
        {unavailable.length > 0 ? (
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            実行できない項目があります。外すか、読み込みをやり直してください。
          </p>
        ) : null}
        <Button
          type="button"
          className="w-full"
          size="lg"
          disabled={!canReview}
          onClick={onReview}
        >
          確認して実行
        </Button>
        <Button
          type="button"
          className="w-full"
          size="sm"
          variant="ghost"
          disabled={entries.length === 0}
          onClick={onClear}
        >
          すべて外す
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
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_18px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">実行予定 {entries.length}件</div>
        <div className="truncate text-[11px] text-muted-foreground">
          {entries.length === 0
            ? "項目を選ぶとここに追加されます"
            : unavailable.length > 0
              ? "実行できない項目があります"
              : "内容を確認してから実行します"}
        </div>
      </div>
      <Button type="button" disabled={!canReview} onClick={onReview}>
        確認して実行
      </Button>
    </div>
  );
}
