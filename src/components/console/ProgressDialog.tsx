import { useState } from "react";
import CheckCircle2 from "lucide-react/dist/esm/icons/circle-check";
import Circle from "lucide-react/dist/esm/icons/circle";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";
import MinusCircle from "lucide-react/dist/esm/icons/circle-minus";
import XCircle from "lucide-react/dist/esm/icons/circle-x";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { actionDisplayLabel } from "@/data/catalog";
import { failedTargets, summarizeRun } from "@/lib/executor";
import type { RunItem, RunState, RunStatus } from "@/types/actions";

interface ProgressDialogProps {
  open: boolean;
  state: RunState | null;
  onStop: () => void;
  onRetry: (failed: ReturnType<typeof failedTargets>) => void;
  onClose: () => void;
}

function statusIcon(status: RunStatus) {
  switch (status) {
    case "running":
      return <LoaderCircle className="size-3.5 animate-spin text-primary" />;
    case "success":
      return <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />;
    case "failure":
      return <XCircle className="size-3.5 text-red-600 dark:text-red-400" />;
    case "skipped":
      return <MinusCircle className="size-3.5 text-muted-foreground" />;
    default:
      return <Circle className="size-3.5 text-muted-foreground/45" />;
  }
}

function statusLabel(status: RunStatus): string {
  switch (status) {
    case "running":
      return "実行中";
    case "success":
      return "成功";
    case "failure":
      return "失敗";
    case "skipped":
      return "未実行";
    default:
      return "待機中";
  }
}

export function ProgressDialog({
  open,
  state,
  onStop,
  onRetry,
  onClose,
}: ProgressDialogProps) {
  const [stopRequested, setStopRequested] = useState(false);
  const running = state?.status === "running";
  const summary = state ? summarizeRun(state) : { success: 0, failure: 0, skipped: 0, total: 0 };
  const processed = summary.success + summary.failure;
  const percent = summary.total > 0 ? Math.round((processed / summary.total) * 100) : 0;
  const current = state?.items[state.currentIndex];
  const allFailed = summary.total > 0 && summary.failure === summary.total;
  const restartHints = Array.from(
    new Set(
      (state?.items ?? [])
        .filter((item) => item.status === "success" && item.action.restartHint)
        .map((item) => item.action.restartHint as string),
    ),
  );

  const title = running
    ? "操作を実行中"
    : state?.status === "cancelled"
      ? "実行を中止しました"
      : allFailed
        ? summary.total === 1
          ? "実行に失敗しました"
          : "すべての項目が失敗しました"
        : summary.failure > 0
          ? "一部の項目が失敗しました"
          : "実行が完了しました";

  const doneDescription = (() => {
    const base =
      summary.total === 1
        ? "選択した項目が完了しました。"
        : `選択した${summary.success}件がすべて完了しました。`;
    if (restartHints.length === 1) {
      return summary.total === 1
        ? `選択した項目が完了しました（${restartHints[0]}）。`
        : `選択した${summary.success}件がすべて完了しました（${restartHints[0]}）。`;
    }
    if (restartHints.length > 1) {
      return `${base}一部の項目は再起動またはサインアウト後に反映されます。`;
    }
    return base;
  })();

  const description = running
    ? "完了するまでアプリを閉じないでください。「残りを中止」を押すと、現在実行中の項目が終わった時点で後続を中止します。"
    : state?.status === "cancelled"
      ? summary.success > 0 && summary.failure > 0
        ? `成功した${summary.success}件は反映済み、残りの${summary.skipped}件は未実行です。失敗した${summary.failure}件は下から再試行できます。`
        : summary.failure > 0
          ? `残りの${summary.skipped}件は未実行です。失敗した${summary.failure}件はエラーを確認して再試行できます。`
          : summary.success > 0
            ? `成功した${summary.success}件は反映済みで、残りの${summary.skipped}件は未実行のまま中止しました。`
            : `残りの${summary.skipped}件を実行せずに中止しました。`
      : allFailed
        ? "下のエラー内容を確認のうえ、必要に応じて再試行してください。"
        : summary.failure > 0
          ? `成功した${summary.success}件は反映済みです。下のエラー内容を確認し、失敗した${summary.failure}件のみ再試行できます。`
          : doneDescription;

  const progressText =
    running && current
      ? actionDisplayLabel(current.action, current.entry)
      : state?.status === "cancelled"
        ? `${processed} / ${summary.total} 件を処理（未実行 ${summary.skipped}件）`
        : summary.failure > 0
          ? `${summary.total}件中 ${summary.success}件成功・${summary.failure}件失敗`
          : `${summary.total}件すべて完了`;

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !running) {
          onClose();
        }
      }}
      title={title}
      description={description}
      hideClose={running}
      className="max-w-2xl"
      footer={
        running ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={stopRequested}
            onClick={() => {
              setStopRequested(true);
              onStop();
            }}
          >
            {stopRequested ? "現在の項目の完了を待機中..." : "残りを中止"}
          </Button>
        ) : (
          <>
            {summary.failure > 0 && state ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onRetry(failedTargets(state))}
              >
                失敗した{summary.failure}件を再試行
              </Button>
            ) : null}
            <Button type="button" size="sm" onClick={onClose}>
              閉じる
            </Button>
          </>
        )
      }
    >
      <div className="mb-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          <span className="truncate font-medium">{progressText}</span>
          <span className="shrink-0 tabular-nums text-muted-foreground">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="実行の進捗"
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
        {!running ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Badge tone="success">成功 {summary.success}</Badge>
            {summary.failure > 0 ? <Badge tone="danger">失敗 {summary.failure}</Badge> : null}
            {summary.skipped > 0 ? <Badge tone="muted">未実行 {summary.skipped}</Badge> : null}
          </div>
        ) : null}
      </div>

      <ol className="divide-y overflow-hidden rounded-md border bg-background">
        {state?.items.map((item: RunItem, index) => (
          <li
            key={item.entry.id}
            className={
              item.status === "running"
                ? "bg-primary/[0.05] px-3 py-2 dark:bg-primary/[0.1]"
                : "px-3 py-2"
            }
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0">{statusIcon(item.status)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {index + 1}/{state.items.length}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                    {actionDisplayLabel(item.action, item.entry)}
                  </span>
                  <Badge
                    tone={
                      item.status === "failure"
                        ? "danger"
                        : item.status === "success"
                          ? "success"
                          : "muted"
                    }
                  >
                    {statusLabel(item.status)}
                  </Badge>
                </div>
                {item.error ? (
                  <p className="mt-1.5 select-text whitespace-pre-wrap break-words rounded border border-red-600/20 bg-red-500/10 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-red-800 dark:text-red-200">
                    {item.error}
                  </p>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
