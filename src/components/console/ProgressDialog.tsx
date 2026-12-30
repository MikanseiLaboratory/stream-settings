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
      return <LoaderCircle className="size-4 animate-spin text-primary" />;
    case "success":
      return <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />;
    case "failure":
      return <XCircle className="size-4 text-red-600 dark:text-red-400" />;
    case "skipped":
      return <MinusCircle className="size-4 text-muted-foreground" />;
    default:
      return <Circle className="size-4 text-muted-foreground/50" />;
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
  const completed = summary.success + summary.failure + summary.skipped;
  const percent = summary.total > 0 ? Math.round((completed / summary.total) * 100) : 0;
  const current = state?.items[state.currentIndex];

  const title = running
    ? "変更を実行しています"
    : state?.status === "cancelled"
      ? "実行を停止しました"
      : summary.failure > 0
        ? "一部の項目で失敗しました"
        : "実行が完了しました";

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !running) {
          onClose();
        }
      }}
      title={title}
      description={
        running
          ? "アプリを閉じずに、そのままお待ちください。現在の操作が終わってから後続を止められます。"
          : state?.status === "cancelled"
            ? "実行中の操作は完了させ、残りの項目は未実行にしました。"
            : "項目ごとの結果を確認してください。失敗した項目だけを再試行できます。"
      }
      hideClose={running}
      className="max-w-2xl"
      footer={
        running ? (
          <Button
            type="button"
            variant="outline"
            disabled={stopRequested}
            onClick={() => {
              setStopRequested(true);
              onStop();
            }}
          >
            {stopRequested ? "現在の操作の完了を待っています…" : "残りを実行しない"}
          </Button>
        ) : (
          <>
            {summary.failure > 0 && state ? (
              <Button type="button" variant="outline" onClick={() => onRetry(failedTargets(state))}>
                失敗した項目を再試行
              </Button>
            ) : null}
            <Button type="button" onClick={onClose}>
              閉じる
            </Button>
          </>
        )
      }
    >
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          <span className="truncate text-sm font-medium">
            {running && current ? actionDisplayLabel(current.action, current.entry) : `${completed} / ${summary.total} 件完了`}
          </span>
          <span className="shrink-0 tabular-nums text-muted-foreground">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="実行の進捗"
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
        {!running ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="success">成功 {summary.success}</Badge>
            {summary.failure > 0 ? <Badge tone="danger">失敗 {summary.failure}</Badge> : null}
            {summary.skipped > 0 ? <Badge tone="muted">未実行 {summary.skipped}</Badge> : null}
          </div>
        ) : null}
      </div>

      <ol className="space-y-2">
        {state?.items.map((item: RunItem, index) => (
          <li
            key={item.entry.id}
            className={
              item.status === "running"
                ? "rounded-lg border border-primary/40 bg-accent/35 p-3"
                : "rounded-lg border bg-card p-3"
            }
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0">{statusIcon(item.status)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {index + 1}/{state.items.length}
                  </span>
                  <span className="text-sm font-medium">
                    {actionDisplayLabel(item.action, item.entry)}
                  </span>
                  <Badge tone={item.status === "failure" ? "danger" : item.status === "success" ? "success" : "muted"}>
                    {statusLabel(item.status)}
                  </Badge>
                </div>
                {item.error ? (
                  <p className="mt-1.5 whitespace-pre-wrap break-words rounded-md bg-red-500/10 px-2.5 py-2 text-xs leading-relaxed text-red-800 dark:text-red-200">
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
