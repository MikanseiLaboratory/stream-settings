import type { ActionDefinition, NetworkAdapter } from "@/types/actions";

export function buildAdapterActions(adapters: NetworkAdapter[]): ActionDefinition[] {
  return adapters.map((adapter, index) => ({
    id: `network.dhcp.adapter:${adapter.id}`,
    category: "network",
    label: `${adapter.name} をDHCPにする`,
    description: adapter.dhcp_enabled
      ? `「${adapter.name}」は、すでに会場のネットワークから自動で設定を受け取る状態です。`
      : `「${adapter.name}」を、会場のネットワークから自動で設定を受け取るようにします。${adapter.connected ? "現在接続中です。" : "現在は未接続です。"}`,
    keywords: ["DHCP", "ネットワーク", "アダプター", adapter.name, adapter.description],
    impact: "standard",
    requiresAdmin: true,
    recommended: false,
    defaultSelected: false,
    conflictsWith: ["network.dhcp.connected"],
    order: 840 + index,
    unavailableReason: adapter.dhcp_enabled ? "設定済み" : undefined,
    invocation: {
      kind: "command",
      command: "enable_dhcp",
      args: { adapterId: adapter.id },
      failureMessage: "DHCP設定の変更に失敗しました",
    },
  }));
}
