import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import OctagonAlert from "lucide-react/dist/esm/icons/octagon-alert";
import RotateCw from "lucide-react/dist/esm/icons/rotate-cw";
import Shield from "lucide-react/dist/esm/icons/shield";
import TriangleAlert from "lucide-react/dist/esm/icons/triangle-alert";
import Wifi from "lucide-react/dist/esm/icons/wifi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionDefinition } from "@/types/actions";

function FlagIcon({
  icon: Icon,
  label,
  className,
}: {
  icon: LucideIcon;
  label: string;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      tabIndex={0}
      className={cn(
        "group/tip relative inline-flex size-5 items-center justify-center rounded text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute bottom-full right-0 z-30 mb-1.5 whitespace-nowrap rounded bg-popover px-2 py-1 text-[11px] font-normal text-popover-foreground opacity-0 shadow-md ring-1 ring-border transition-opacity group-hover/tip:visible group-hover/tip:opacity-100 group-focus-visible/tip:visible group-focus-visible/tip:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export function ActionFlagIcons({ action }: { action: ActionDefinition }) {
  const hasAny =
    action.impact !== "standard" ||
    action.requiresAdmin ||
    Boolean(action.restartHint) ||
    Boolean(action.networkRequired);

  if (!hasAny) return null;

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {action.impact === "destructive" ? (
        <FlagIcon
          icon={OctagonAlert}
          label="取り消し不可"
          className="text-red-600 dark:text-red-400"
        />
      ) : action.impact === "disruptive" ? (
        <FlagIcon
          icon={TriangleAlert}
          label="中断を伴う"
          className="text-amber-600 dark:text-amber-400"
        />
      ) : null}
      {action.requiresAdmin ? <FlagIcon icon={Shield} label="管理者権限が必要" /> : null}
      {action.restartHint ? <FlagIcon icon={RotateCw} label={action.restartHint} /> : null}
      {action.networkRequired ? <FlagIcon icon={Wifi} label="ネットワーク接続が必要" /> : null}
    </div>
  );
}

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
        "px-3.5 py-2.5 transition-colors first:rounded-t-lg last:rounded-b-lg",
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
          <div className="flex items-center justify-between gap-2">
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
              {action.unavailableReason ? (
                <Badge tone="muted">{action.unavailableReason}</Badge>
              ) : null}
            </div>
            <ActionFlagIcons action={action} />
          </div>

          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {action.description}
          </p>

          {action.warning && action.impact !== "standard" ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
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
