import { describe, expect, it, vi } from "vitest";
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

function target(
  id: string,
  appIds?: string[],
): RunTarget {
  return {
    action: ACTION_BY_ID[id],
    entry: appIds ? { id, appIds } : { id },
  };
}

describe("run executor", () => {
  it("maps registry tweaks and app removal to their Tauri commands", async () => {
    const invoke = vi.fn<InvokeAction>(async () => ok);
    const targets = [
      target("tweak.disable_mouse_acceleration"),
      target("tweak.disable_mouse_acceleration.reset"),
      target(APP_PICKER_ACTION_ID, ["a", "b"]),
      target("input.sticky_keys"),
    ];
    const final = await executeRun(targets, { invoke });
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

  it("continues after a failure and keeps the error on that item", async () => {
    const states: string[][] = [];
    const invoke = vi.fn<InvokeAction>(async (command) =>
      command === "disable_sticky_keys" ? failure("固定キー設定の無効化に失敗しました: 権限不足") : ok,
    );
    const final = await executeRun(
      [target("input.sticky_keys"), target("system.fast_startup")],
      {
        invoke,
        onUpdate: (state) => states.push(state.items.map((item) => item.status)),
      },
    );
    expect(final.status).toBe("done");
    expect(final.items.map((item) => item.status)).toEqual(["failure", "success"]);
    expect(final.items[0].error).toContain("権限不足");
    expect(summarizeRun(final)).toEqual({ success: 1, failure: 1, skipped: 0, total: 2 });
    expect(states[0]).toEqual(["pending", "pending"]);
    expect(states).toContainEqual(["running", "pending"]);
    expect(states).toContainEqual(["failure", "pending"]);
    expect(states).toContainEqual(["failure", "running"]);
  });

  it("stops after the in-flight action and marks the rest as skipped", async () => {
    let stop = false;
    const invoke = vi.fn<InvokeAction>(async () => {
      stop = true;
      return ok;
    });
    const final = await executeRun(
      [target("input.sticky_keys"), target("system.fast_startup")],
      { invoke, shouldStop: () => stop },
    );
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(final.status).toBe("cancelled");
    expect(final.items.map((item) => item.status)).toEqual(["success", "skipped"]);
    expect(summarizeRun(final)).toEqual({ success: 1, failure: 0, skipped: 1, total: 2 });
  });

  it("can retry only failed targets", async () => {
    const invoke = vi.fn<InvokeAction>(async (command) =>
      command === "disable_sticky_keys" ? failure("失敗") : ok,
    );
    const final = await executeRun(
      [target("input.sticky_keys"), target("system.fast_startup")],
      { invoke },
    );
    const retry = failedTargets(final);
    expect(retry.map((item) => item.action.id)).toEqual(["input.sticky_keys"]);
    const retried = await executeRun(retry, { invoke: vi.fn<InvokeAction>(async () => ok) });
    expect(retried.items).toHaveLength(1);
    expect(retried.items[0].status).toBe("success");
  });

  it("rejects an unresolved app picker before invoking the backend", async () => {
    expect(targetUnavailableReason(target(APP_PICKER_ACTION_ID))).toContain("アプリ一覧");
    expect(targetUnavailableReason(target(APP_PICKER_ACTION_ID, ["a"]))).toBeUndefined();
    const invoke = vi.fn<InvokeAction>(async () => ok);
    const final = await executeRun([target(APP_PICKER_ACTION_ID)], { invoke });
    expect(final.items[0].status).toBe("failure");
    expect(invoke).not.toHaveBeenCalled();
  });
});
