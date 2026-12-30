import { useMemo } from "react";
import Check from "lucide-react/dist/esm/icons/check";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw";
import Shield from "lucide-react/dist/esm/icons/shield";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionDefinition, NetworkAdapter } from "@/types/actions";

interface DhcpAdapterPanelProps {
  adapters: NetworkAdapter[];
  loading: boolean;
  error: string | null;
  bulkAction: ActionDefinition;
  adapterActionsById: Record<string, ActionDefinition>;
  selectedIds: ReadonlySet<string>;
  onToggleAction: (action: ActionDefinition, checked: boolean) => void;
  onRefresh: () => void;
}

export function DhcpAdapterPanel({
  adapters,
  loading,
  error,
  bulkAction,
  adapterActionsById,
  selectedIds,
  onToggleAction,
  onRefresh,
}: DhcpAdapterPanelProps) {
  const bulkSelected = selectedIds.has(bulkAction.id);
  const connectedCount = adapters.filter((adapter) => adapter.connected).length;

  const sortedAdapters = useMemo(
    () =>
      [...adapters].sort(
        (left, right) =>
          Number(right.connected) - Number(left.connected) ||
          Number(left.dhcp_enabled) - Number(right.dhcp_enabled) ||
          left.name.localeCompare(right.name, "ja"),
      ),
    [adapters],
  );

  return (
    <section aria-labelledby="dhcp-panel-heading" className="mt-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="dhcp-panel-heading" className="text-xs font-semibold text-muted-foreground">
            DHCP（自動取得）への切替
          </h2>
          <span
            role="img"
            aria-label="管理者権限が必要"
            title="管理者権限が必要"
            className="inline-flex text-muted-foreground"
          >
            <Shield className="size-3.5" aria-hidden="true" />
          </span>
          {!loading && !error ? (
            <span className="text-[11px] tabular-nums text-muted-foreground">
              接続中 {connectedCount} / {adapters.length}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={bulkSelected ? "default" : "outline"}
            className="h-7 gap-1.5 px-2.5 text-xs"
            onClick={() => onToggleAction(bulkAction, !bulkSelected)}
          >
            {bulkSelected ? <Check className="size-3.5" /> : null}
            {bulkSelected ? "接続中を一括予定済み" : "接続中を一括追加"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            disabled={loading}
            onClick={onRefresh}
            title="ネットワークアダプター一覧を再読み込み"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            再読み込み
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        {error ? (
          <div className="flex items-center justify-between gap-2 px-3.5 py-3 text-xs text-amber-800 dark:text-amber-300">
            <span className="min-w-0 flex-1 select-text">
              アダプター一覧を取得できませんでした: {error}
            </span>
            <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={onRefresh}>
              再読み込み
            </Button>
          </div>
        ) : loading && adapters.length === 0 ? (
          <div className="px-3.5 py-6 text-center text-xs text-muted-foreground">
            ネットワークアダプターを取得しています...
          </div>
        ) : sortedAdapters.length === 0 ? (
          <div className="px-3.5 py-6 text-center text-xs text-muted-foreground">
            検出されたネットワークアダプターはありません。
          </div>
        ) : (
          <ul className="divide-y">
            {sortedAdapters.map((adapter) => {
              const action = adapterActionsById[`network.dhcp.adapter:${adapter.id}`];
              const isSelected = Boolean(action && selectedIds.has(action.id));
              const coveredByBulk = bulkSelected && adapter.connected && !adapter.dhcp_enabled;

              return (
                <li
                  key={adapter.id}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 transition-colors first:rounded-t-lg last:rounded-b-lg",
                    isSelected || coveredByBulk
                      ? "bg-primary/[0.045] dark:bg-primary/[0.09]"
                      : "hover:bg-accent/35",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      adapter.connected
                        ? "bg-emerald-500"
                        : "bg-muted-foreground/35",
                    )}
                    title={adapter.connected ? "接続中" : "未接続"}
                    aria-label={adapter.connected ? "接続中" : "未接続"}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-foreground">
                        {adapter.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {adapter.connected ? "接続中" : "未接続"}
                      </span>
                    </div>
                    {adapter.description ? (
                      <div
                        className="mt-0.5 truncate text-[11px] text-muted-foreground"
                        title={adapter.description}
                      >
                        {adapter.description}
                      </div>
                    ) : null}
                  </div>

                  <Badge tone={adapter.dhcp_enabled ? "success" : "warning"}>
                    {adapter.dhcp_enabled ? "DHCP" : "固定IP"}
                  </Badge>

                  <div className="w-24 shrink-0 text-right">
                    {adapter.dhcp_enabled ? (
                      <span className="text-[11px] text-muted-foreground">設定済み</span>
                    ) : coveredByBulk ? (
                      <span className="text-[11px] font-medium text-primary">一括予定済み</span>
                    ) : action ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? "default" : "outline"}
                        className="h-7 w-full gap-1 px-2 text-xs"
                        title={
                          isSelected
                            ? `${adapter.name}のDHCP切替を実行予定から外す`
                            : `${adapter.name}のDHCP切替を実行予定に追加`
                        }
                        onClick={() => onToggleAction(action, !isSelected)}
                      >
                        {isSelected ? (
                          <>
                            <Check className="size-3" />
                            予定済み
                          </>
                        ) : (
                          "予定に追加"
                        )}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
