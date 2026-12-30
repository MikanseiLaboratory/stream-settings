import { invokeAction } from "@/lib/invoke";
import type {
  ActionDefinition,
  RunItem,
  RunState,
  SelectionEntry,
} from "@/types/actions";

export type InvokeAction = typeof invokeAction;

export interface RunTarget {
  entry: SelectionEntry;
  action: ActionDefinition;
}

export interface ResolveTargetsResult {
  targets: RunTarget[];
  missingIds: string[];
}

export function resolveTargets(
  entries: SelectionEntry[],
  actionsById: Record<string, ActionDefinition>,
): ResolveTargetsResult {
  const targets: RunTarget[] = [];
  const missingIds: string[] = [];
  for (const entry of entries) {
    const action = actionsById[entry.id];
    if (action) {
      targets.push({ entry, action });
    } else {
      missingIds.push(entry.id);
    }
  }
  return { targets, missingIds };
}

export function targetUnavailableReason(target: RunTarget): string | undefined {
  if (target.action.unavailableReason) {
    return target.action.unavailableReason;
  }
  if (
    target.action.invocation.kind === "app_picker" &&
    (!target.entry.appIds || target.entry.appIds.length === 0)
  ) {
    return "アプリ一覧を取得できていません。アプリカテゴリで再読み込みしてから選び直してください。";
  }
  return undefined;
}

export function createRunState(targets: RunTarget[]): RunState {
  return {
    status: "running",
    currentIndex: -1,
    items: targets.map(({ entry, action }) => ({
      entry,
      action,
      status: "pending",
    })),
  };
}

async function invokeTarget(
  target: RunTarget,
  invoke: InvokeAction,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const invocation = target.action.invocation;
  if (invocation.kind === "command") {
    return invoke(invocation.command, invocation.failureMessage, invocation.args);
  }
  if (invocation.kind === "registry_tweak") {
    return invoke(
      invocation.mode === "apply" ? "apply_registry_tweak" : "reset_registry_tweak",
      invocation.failureMessage,
      { tweakId: invocation.tweakId },
    );
  }
  if (!target.entry.appIds || target.entry.appIds.length === 0) {
    return {
      ok: false,
      message: `${invocation.failureMessage}: 削除するアプリが選択されていません。`,
    };
  }
  return invoke("remove_debloat_apps", invocation.failureMessage, {
    appIds: target.entry.appIds,
  });
}

export interface ExecuteRunOptions {
  invoke?: InvokeAction;
  onUpdate?: (state: RunState) => void;
  shouldStop?: () => boolean;
}

export async function executeRun(
  targets: RunTarget[],
  options: ExecuteRunOptions = {},
): Promise<RunState> {
  const invoke = options.invoke ?? invokeAction;
  const shouldStop = options.shouldStop ?? (() => false);
  let state = createRunState(targets);
  options.onUpdate?.(state);

  for (let index = 0; index < state.items.length; index += 1) {
    if (shouldStop()) {
      state = {
        ...state,
        status: "cancelled",
        currentIndex: index,
        items: state.items.map((item, itemIndex) =>
          itemIndex >= index && item.status === "pending"
            ? { ...item, status: "skipped" as const }
            : item,
        ),
      };
      options.onUpdate?.(state);
      return state;
    }

    state = {
      ...state,
      currentIndex: index,
      items: state.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, status: "running" as const } : item,
      ),
    };
    options.onUpdate?.(state);

    let result: { ok: true } | { ok: false; message: string };
    try {
      result = await invokeTarget(targets[index], invoke);
    } catch (error) {
      result = {
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      };
    }

    state = {
      ...state,
      items: state.items.map((item, itemIndex) => {
        if (itemIndex !== index) {
          return item;
        }
        return result.ok
          ? { ...item, status: "success" as const }
          : { ...item, status: "failure" as const, error: result.message };
      }),
    };
    options.onUpdate?.(state);
  }

  const finalState: RunState = { ...state, status: "done", currentIndex: -1 };
  options.onUpdate?.(finalState);
  return finalState;
}

export function failedTargets(state: RunState): RunTarget[] {
  return state.items
    .filter((item: RunItem) => item.status === "failure")
    .map(({ entry, action }) => ({ entry, action }));
}

export function summarizeRun(state: RunState): {
  success: number;
  failure: number;
  skipped: number;
  total: number;
} {
  return {
    success: state.items.filter((item) => item.status === "success").length,
    failure: state.items.filter((item) => item.status === "failure").length,
    skipped: state.items.filter((item) => item.status === "skipped").length,
    total: state.items.length,
  };
}
