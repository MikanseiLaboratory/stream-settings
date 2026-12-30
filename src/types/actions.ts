export type CategoryId =
  | "recommended"
  | "updates"
  | "system"
  | "background"
  | "privacy"
  | "input"
  | "browsers"
  | "apps"
  | "network"
  | "install"
  | "cleanup"
  | "restore";

export type ActionCategoryId = Exclude<CategoryId, "recommended">;

export type ActionImpact = "standard" | "disruptive" | "destructive";

export type ActionInvocation =
  | {
      kind: "command";
      command: string;
      args?: Record<string, unknown>;
      failureMessage: string;
    }
  | {
      kind: "registry_tweak";
      mode: "apply" | "reset";
      tweakId: string;
      failureMessage: string;
    }
  | {
      kind: "app_picker";
      failureMessage: string;
    };

export interface ActionDefinition {
  id: string;
  category: ActionCategoryId;
  label: string;
  description: string;
  keywords?: string[];
  impact: ActionImpact;
  requiresAdmin: boolean;
  restartHint?: string;
  recommended: boolean;
  defaultSelected: boolean;
  exclusiveGroup?: string;
  conflictsWith?: string[];
  order: number;
  warning?: string;
  networkRequired?: boolean;
  invocation: ActionInvocation;
  unavailableReason?: string;
}

export interface SelectionEntry {
  id: string;
  appIds?: string[];
}

export interface DebloatAppInfo {
  id: string;
  method: string;
  displayName: string;
  description: string;
  group: "default" | "gaming" | "hp" | "widgets" | string;
}

export interface NetworkAdapter {
  id: string;
  name: string;
  description: string;
  dhcp_enabled: boolean;
  connected: boolean;
}

export type RunStatus = "pending" | "running" | "success" | "failure" | "skipped";

export interface RunItem {
  entry: SelectionEntry;
  action: ActionDefinition;
  status: RunStatus;
  error?: string;
}

export interface RunState {
  status: "running" | "done" | "cancelled";
  items: RunItem[];
  currentIndex: number;
}
