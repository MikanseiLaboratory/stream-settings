import { invokeAction } from "@/lib/invoke";
import type { ActionDefinition, RunState, SelectionEntry } from "@/types/actions";

export type InvokeAction = typeof invokeAction;

export interface RunTarget {
  entry: SelectionEntry;
  action: ActionDefinition;
}

export function resolveTargets(
  entries: SelectionEntry[],
  actionsById: Record<string, ActionDefinition>,
): RunTarget[] {
  return entries.flatMap((entry) => {
    const action = actionsById[entry.id];
    return action ? [{ entry, action }] : [];
  });
}

export function targetUnavailableReason({ entry, action }: RunTarget): string | undefined {
  if (action.unavailableReason) return action.unavailableReason;
  if (action.invocation.kind === "app_picker" && !entry.appIds?.length) {
    return "アプリ一覧を取得できていません。「アプリ」カテゴリで再読み込みしてください。";
  }
  return undefined;
}

export function createRunState(targets: RunTarget[]): RunState {
  return {
    status: "running",
    currentIndex: -1,
    items: targets.map(({ entry, action }) => ({ entry, action, status: "pending" })),
  };
}

function invokeTarget(target: RunTarget, invoke: InvokeAction) {
  const { invocation, failureMessage } = target.action;
  if (invocation.kind === "command") {
    return invoke(invocation.command, failureMessage, invocation.args);
  }
  if (invocation.kind === "registry_tweak") {
    const command = invocation.mode === "apply" ? "apply_registry_tweak" : "reset_registry_tweak";
    return invoke(command, failureMessage, { tweakId: invocation.tweakId });
  }
  if (!target.entry.appIds?.length) {
    return Promise.resolve({
      ok: false as const,
      message: `${failureMessage}: 削除するアプリが選択されていません。`,
    });
  }
  return invoke("remove_debloat_apps", failureMessage, { appIds: target.entry.appIds });
}

export async function executeRun(
  targets: RunTarget[],
  options: {
    invoke?: InvokeAction;
    onUpdate?: (state: RunState) => void;
    shouldStop?: () => boolean;
  } = {},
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
        items: state.items.map((item, i) =>
          i >= index && item.status === "pending" ? { ...item, status: "skipped" } : item,
        ),
      };
      options.onUpdate?.(state);
      return state;
    }

    state = {
      ...state,
      currentIndex: index,
      items: state.items.map((item, i) => (i === index ? { ...item, status: "running" } : item)),
    };
    options.onUpdate?.(state);

    let result: { ok: true } | { ok: false; message: string };
    try {
      result = await invokeTarget(targets[index], invoke);
    } catch (error) {
      result = { ok: false, message: error instanceof Error ? error.message : String(error) };
    }

    state = {
      ...state,
      items: state.items.map((item, i) =>
        i !== index
          ? item
          : result.ok
            ? { ...item, status: "success" }
            : { ...item, status: "failure", error: result.message },
      ),
    };
    options.onUpdate?.(state);
  }

  const finalState: RunState = { ...state, status: "done", currentIndex: -1 };
  options.onUpdate?.(finalState);
  return finalState;
}

export function failedTargets(state: RunState): RunTarget[] {
  return state.items
    .filter((item) => item.status === "failure")
    .map(({ entry, action }) => ({ entry, action }));
}

export function summarizeRun(state: RunState) {
  let success = 0;
  let failure = 0;
  let skipped = 0;
  for (const item of state.items) {
    if (item.status === "success") success += 1;
    else if (item.status === "failure") failure += 1;
    else if (item.status === "skipped") skipped += 1;
  }
  return { success, failure, skipped, total: state.items.length };
}
