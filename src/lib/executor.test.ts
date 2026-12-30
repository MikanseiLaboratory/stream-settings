import { describe, expect, it, mock } from "bun:test";
import { ACTION_BY_ID, APP_PICKER_ACTION_ID } from "@/data/catalog";
import {
  executeRun,
  failedTargets,
  summarizeRun,
  targetUnavailableReason,
  type InvokeAction,
  type RunTarget,
} from "@/lib/executor";

const ok = { ok: true as const };
const failure = (message: string) => ({ ok: false as const, message });

function target(id: string, appIds?: string[]): RunTarget {
  return { action: ACTION_BY_ID[id], entry: appIds ? { id, appIds } : { id } };
}

describe("run executor", () => {
  it("dispatches commands, registry tweaks, and app removals", async () => {
    const invoke = mock<InvokeAction>(async () => ok);
    const final = await executeRun(
      [
        target("tweak.disable_mouse_acceleration"),
        target("tweak.disable_mouse_acceleration.reset"),
        target(APP_PICKER_ACTION_ID, ["a", "b"]),
        target("input.sticky_keys"),
      ],
      { invoke },
    );
    expect(final.status).toBe("done");
    expect(invoke.mock.calls).toEqual([
      [
        "apply_registry_tweak",
        "「マウスのポインター加速を無効化」の適用に失敗しました",
        { tweakId: "disable_mouse_acceleration" },
      ],
      [
        "reset_registry_tweak",
        "「マウスのポインター加速を無効化」を既定に戻す操作に失敗しました",
        { tweakId: "disable_mouse_acceleration" },
      ],
      ["remove_debloat_apps", "不要アプリの削除に失敗しました", { appIds: ["a", "b"] }],
      ["disable_sticky_keys", "固定キー設定の無効化に失敗しました", undefined],
    ]);
  });

  it("continues after failure and retries only failed items", async () => {
    const invoke = mock<InvokeAction>(async (command) =>
      command === "disable_sticky_keys" ? failure("権限不足") : ok,
    );
    const final = await executeRun(
      [target("input.sticky_keys"), target("system.fast_startup")],
      { invoke },
    );
    expect(final.status).toBe("done");
    expect(summarizeRun(final)).toEqual({ success: 1, failure: 1, skipped: 0, total: 2 });
    expect(failedTargets(final).map((item) => item.action.id)).toEqual(["input.sticky_keys"]);
  });

  it("stops after the current item and skips remaining items", async () => {
    let stop = false;
    const invoke = mock<InvokeAction>(async () => {
      stop = true;
      return ok;
    });
    const final = await executeRun(
      [target("input.sticky_keys"), target("system.fast_startup")],
      { invoke, shouldStop: () => stop },
    );
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(final.status).toBe("cancelled");
    expect(summarizeRun(final)).toEqual({ success: 1, failure: 0, skipped: 1, total: 2 });
  });

  it("blocks unresolved app picker targets before invoking backend", async () => {
    expect(targetUnavailableReason(target(APP_PICKER_ACTION_ID))).toContain("アプリ一覧");
    expect(targetUnavailableReason(target(APP_PICKER_ACTION_ID, ["a"]))).toBeUndefined();
    const invoke = mock<InvokeAction>(async () => ok);
    const final = await executeRun([target(APP_PICKER_ACTION_ID)], { invoke });
    expect(final.items[0].status).toBe("failure");
    expect(invoke).not.toHaveBeenCalled();
  });
});
