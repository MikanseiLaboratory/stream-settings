import { useId } from "react";
import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
import RotateCw from "lucide-react/dist/esm/icons/rotate-cw";
import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import Sparkles from "lucide-react/dist/esm/icons/sparkles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionDefinition } from "@/types/actions";

interface ActionCardProps {
  action: ActionDefinition;
  selected: boolean;
  appCount?: number;
  onToggle: (checked: boolean) => void;
  onEditApps?: () => void;
}

export function ActionCard({
  action,
  selected,
  appCount,
  onToggle,
  onEditApps,
}: ActionCardProps) {
  const checkboxId = useId();
  const unavailable = Boolean(action.unavailableReason);
  const displayLabel =
    appCount !== undefined && appCount > 0 ? `${action.label}（${appCount}件）` : action.label;

  return (
    <li
      className={cn(
        "rounded-xl border bg-card p-4 text-card-foreground shadow-xs transition-colors",
        selected ? "border-primary/60 bg-accent/35 ring-1 ring-primary/15" : "hover:bg-accent/20",
        unavailable && "opacity-70",
      )}
    >
      <div className="flex items-start gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-primary"
          checked={selected}
          disabled={unavailable}
          onChange={(event) => onToggle(event.target.checked)}
          aria-label={`${action.label}を実行候補に追加`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 gap-y-1">
            <label
              htmlFor={checkboxId}
              className={cn(
                "text-sm font-semibold leading-5",
                unavailable ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              {displayLabel}
            </label>
            {action.impact === "destructive" ? (
              <Badge tone="danger">取り消し不可</Badge>
            ) : action.impact === "disruptive" ? (
              <Badge tone="warning">中断を伴う</Badge>
            ) : null}
            {action.unavailableReason ? (
              <Badge tone="warning">{action.unavailableReason}</Badge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {action.description}
          </p>
          {action.recommended ||
          action.requiresAdmin ||
          action.restartHint ||
          action.networkRequired ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-4 text-muted-foreground">
              {action.recommended ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="size-3" />
                  おすすめ
                </span>
              ) : null}
              {action.requiresAdmin ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="size-3" />
                  管理者
                </span>
              ) : null}
              {action.restartHint ? (
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="size-3" />
                  {action.restartHint}
                </span>
              ) : null}
              {action.networkRequired ? <span>ネットワーク必要</span> : null}
            </div>
          ) : null}
          {action.warning && action.impact !== "standard" ? (
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>{action.warning}</span>
            </p>
          ) : null}
          {onEditApps && selected ? (
            <div className="mt-3">
              <Button type="button" size="sm" variant="outline" onClick={onEditApps}>
                削除するアプリを選び直す
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
