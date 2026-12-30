import { useId } from "react";
import AlertTriangle from "lucide-react/dist/esm/icons/triangle-alert";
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

  const metaParts: string[] = [];
  if (action.requiresAdmin) {
    metaParts.push("管理者権限");
  }
  if (action.restartHint) {
    metaParts.push(action.restartHint);
  }
  if (action.networkRequired) {
    metaParts.push("要ネットワーク");
  }

  return (
    <li
      className={cn(
        "px-3.5 py-2.5 transition-colors",
        selected ? "bg-primary/[0.045] dark:bg-primary/[0.09]" : "hover:bg-accent/45",
        unavailable && "opacity-60",
      )}
    >
      <div className="flex items-start gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
          checked={selected}
          disabled={unavailable}
          onChange={(event) => onToggle(event.target.checked)}
          aria-label={action.label}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <label
                htmlFor={checkboxId}
                className={cn(
                  "text-[13px] font-medium leading-snug text-foreground",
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
                <Badge tone="muted">{action.unavailableReason}</Badge>
              ) : null}
            </div>
            {metaParts.length > 0 ? (
              <span className="shrink-0 text-[11px] leading-4 text-muted-foreground">
                {metaParts.join(" · ")}
              </span>
            ) : null}
          </div>

          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {action.description}
          </p>

          {action.warning && action.impact !== "standard" ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>{action.warning}</span>
            </p>
          ) : null}

          {onEditApps && selected ? (
            <div className="mt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs"
                onClick={onEditApps}
              >
                対象アプリを変更
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
