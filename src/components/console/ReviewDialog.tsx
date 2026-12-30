import { useEffect, useId, useState } from "react";
import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { actionDisplayLabel, APP_PICKER_ACTION_ID } from "@/data/catalog";
import { targetUnavailableReason, type RunTarget } from "@/lib/executor";

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targets: RunTarget[];
  appNamesById: Record<string, string>;
  onConfirm: () => void;
}

export function ReviewDialog({
  open,
  onOpenChange,
  targets,
  appNamesById,
  onConfirm,
}: ReviewDialogProps) {
  const ackId = useId();
  const [acknowledged, setAcknowledged] = useState(false);
  const hasDestructive = targets.some(({ action }) => action.impact === "destructive");
  const blocked = targets.some((target) => targetUnavailableReason(target));

  useEffect(() => {
    if (open) {
      setAcknowledged(false);
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="実行内容の確認"
      description={`${targets.length}件の変更を、表示された順に実行します。内容を確認してから実行してください。`}
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            戻る
          </Button>
          <Button
            type="button"
            variant={hasDestructive ? "destructive" : "default"}
            disabled={blocked || (hasDestructive && !acknowledged)}
            onClick={onConfirm}
          >
            実行する
          </Button>
        </>
      }
    >
      {hasDestructive ? (
        <div className="mb-4 rounded-lg border border-red-500/35 bg-red-500/10 p-3.5 text-sm">
          <div className="flex items-start gap-2 font-semibold text-red-800 dark:text-red-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            元に戻せない操作が含まれています
          </div>
          <p className="mt-1 pl-6 text-xs leading-relaxed text-red-800/90 dark:text-red-200/90">
            削除したデータや設定は復元できません。必要に応じて事前にバックアップしてください。
          </p>
          <label htmlFor={ackId} className="mt-3 flex cursor-pointer items-start gap-2 pl-6 text-xs leading-relaxed">
            <input
              id={ackId}
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-red-600"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>内容を理解しました。この操作は元に戻せない場合があります。</span>
          </label>
        </div>
      ) : null}

      {blocked ? (
        <p className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          実行できない項目が含まれています。いったん戻り、対象の項目を外してください。
        </p>
      ) : null}

      <ol className="space-y-2.5">
        {targets.map(({ action, entry }, index) => (
          <li key={entry.id} className="rounded-lg border bg-card p-3.5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold">{actionDisplayLabel(action, entry)}</span>
                  {action.requiresAdmin ? <Badge tone="outline">管理者</Badge> : null}
                  {action.restartHint ? (
                    <Badge tone="outline">{action.restartHint}</Badge>
                  ) : null}
                  {action.impact === "destructive" ? (
                    <Badge tone="danger">取り消し不可</Badge>
                  ) : action.impact === "disruptive" ? (
                    <Badge tone="warning">中断を伴う</Badge>
                  ) : null}
                  {action.networkRequired ? <Badge tone="outline">ネットワーク必要</Badge> : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {action.description}
                </p>
                {action.warning ? (
                  <p
                    className={
                      action.impact === "destructive"
                        ? "mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-red-700 dark:text-red-300"
                        : "mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
                    }
                  >
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>{action.warning}</span>
                  </p>
                ) : null}
                {action.id === APP_PICKER_ACTION_ID && entry.appIds?.length ? (
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer font-medium text-foreground">
                      削除するアプリを表示（{entry.appIds.length}件）
                    </summary>
                    <div className="mt-2 grid max-h-44 grid-cols-1 gap-x-4 gap-y-1 overflow-y-auto rounded-md bg-muted/50 p-2.5 sm:grid-cols-2">
                      {entry.appIds.map((appId) => (
                        <div key={appId} className="truncate text-muted-foreground" title={appNamesById[appId] ?? appId}>
                          {appNamesById[appId] ?? appId}
                        </div>
                      ))}
                    </div>
                  </details>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
