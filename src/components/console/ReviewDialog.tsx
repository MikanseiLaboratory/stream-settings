import { useEffect, useId, useState } from "react";
import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { ActionFlagIcons } from "@/components/console/ActionCard";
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
  const destructiveCount = targets.filter(({ action }) => action.impact === "destructive").length;
  const hasDestructive = destructiveCount > 0;
  const blocked = targets.some((target) => targetUnavailableReason(target));
  const confirmLabel =
    targets.length === 0
      ? "実行する"
      : hasDestructive
        ? destructiveCount === targets.length
          ? `削除を実行（${targets.length}件）`
          : `削除を含め${targets.length}件を実行`
        : `${targets.length}件を実行`;

  useEffect(() => {
    if (open) setAcknowledged(false);
  }, [open]);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="実行内容の確認"
      description={
        targets.length === 1
          ? "以下の操作を実行します。"
          : `${targets.length}件の操作を上から順に実行します。途中で失敗した項目があっても残りを続行します。`
      }
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" size="sm" variant="outline" onClick={() => onOpenChange(false)}>
            戻る
          </Button>
          <Button
            type="button"
            size="sm"
            variant={hasDestructive ? "destructive" : "default"}
            disabled={blocked || (hasDestructive && !acknowledged)}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {hasDestructive ? (
        <div className="mb-3.5 rounded-md border border-red-600/30 bg-red-500/10 p-3 text-xs">
          <div className="flex items-start gap-2 font-semibold text-red-800 dark:text-red-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>取り消しできない操作が{destructiveCount}件含まれています</span>
          </div>
          <p className="mt-1 pl-5.5 leading-relaxed text-red-800/90 dark:text-red-200/90">
            削除したデータ・設定・アプリはこのアプリから元に戻せません。必要なファイルや設定は事前にバックアップしてください。
          </p>
          <label htmlFor={ackId} className="mt-2.5 flex cursor-pointer items-start gap-2 pl-5.5 leading-relaxed text-foreground">
            <input
              id={ackId}
              type="checkbox"
              className="mt-0.5 size-3.5 shrink-0 accent-red-600"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>対象を確認し、元に戻せない操作を実行する</span>
          </label>
        </div>
      ) : null}

      {blocked ? (
        <p className="mb-3.5 rounded-md border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          実行できない項目が含まれています。戻って対象を外すか、一覧を再読み込みしてください。
        </p>
      ) : null}

      <ol className="divide-y rounded-md border bg-background">
        {targets.map(({ action, entry }, index) => (
          <li key={entry.id} className="px-3.5 py-2.5 first:rounded-t-md last:rounded-b-md">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                {index + 1}.
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium">
                    {actionDisplayLabel(action, entry)}
                  </span>
                  <ActionFlagIcons action={action} />
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {action.description}
                </p>
                {action.warning ? (
                  <p
                    className={
                      action.impact === "destructive"
                        ? "mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-red-700 dark:text-red-300"
                        : "mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
                    }
                  >
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>{action.warning}</span>
                  </p>
                ) : null}
                {action.id === APP_PICKER_ACTION_ID && entry.appIds?.length ? (
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer font-medium text-foreground">
                      削除対象アプリ（{entry.appIds.length}件）
                    </summary>
                    <div className="mt-1.5 grid max-h-40 grid-cols-1 gap-x-4 gap-y-0.5 overflow-y-auto rounded border bg-muted/40 p-2 sm:grid-cols-2">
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
