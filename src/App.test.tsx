import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "@/App";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({ invoke: mockInvoke }));
vi.mock("@tauri-apps/api/app", () => ({ getVersion: vi.fn(async () => "0.2.0") }));
vi.mock("@/lib/updater", () => ({
  checkAndApplyUpdate: vi.fn(async () => undefined),
}));

const mockApps = [
  {
    id: "Example.One",
    method: "Appx",
    displayName: "One App",
    description: "テスト用のアプリ1です。",
    group: "default",
  },
  {
    id: "Example.Two",
    method: "Appx",
    displayName: "Two App",
    description: "テスト用のアプリ2です。",
    group: "default",
  },
];

let failFastStartup = false;
let failStickyKeys = false;
let failAdaptersOnce = false;
let adapterCalls = 0;

const mockAdapters = [
  {
    id: "adapter-1",
    name: "Ethernet 1",
    description: "USB LAN",
    dhcp_enabled: false,
    connected: true,
  },
];

beforeEach(() => {
  failFastStartup = false;
  failStickyKeys = false;
  failAdaptersOnce = false;
  adapterCalls = 0;
  mockInvoke.mockReset();
  mockInvoke.mockImplementation(async (command: string) => {
    switch (command) {
      case "is_elevated":
        return true;
      case "get_debloat_apps":
        return mockApps;
      case "list_network_adapters": {
        adapterCalls += 1;
        if (failAdaptersOnce && adapterCalls === 1) {
          throw new Error("接続失敗");
        }
        return mockAdapters;
      }
      case "disable_fast_startup":
        if (failFastStartup) {
          throw new Error("模擬失敗");
        }
        return undefined;
      case "disable_sticky_keys":
        if (failStickyKeys) {
          throw new Error("模擬失敗");
        }
        return undefined;
      default:
        return undefined;
    }
  });
});

async function renderLoadedApp() {
  const user = userEvent.setup();
  render(<App />);
  await screen.findAllByText("標準の不要アプリを選んで削除（2件）", { exact: false });
  return user;
}

async function clearStandardSelection(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "すべて外す" }));
  for (const button of screen.getAllByRole("button", { name: "確認して実行" })) {
    expect(button).toBeDisabled();
  }
}

describe("one-page console", () => {
  it("does not invoke an action before review confirmation and shows completion", async () => {
    const user = await renderLoadedApp();
    await clearStandardSelection(user);

    await user.click(screen.getByRole("button", { name: "入力と操作" }));
    await user.click(
      screen.getByRole("checkbox", { name: "固定キー機能を無効化" }),
    );
    expect(mockInvoke).not.toHaveBeenCalledWith("disable_sticky_keys", undefined);

    const reviewButtons = screen.getAllByRole("button", { name: "確認して実行" });
    await user.click(reviewButtons[0]);
    const review = await screen.findByRole("dialog");
    expect(within(review).getByText("実行内容の確認")).toBeInTheDocument();
    expect(within(review).getByText("固定キー機能を無効化")).toBeInTheDocument();
    expect(mockInvoke).not.toHaveBeenCalledWith("disable_sticky_keys", undefined);

    await user.click(within(review).getByRole("button", { name: "実行する" }));
    expect(await screen.findByText("実行が完了しました")).toBeInTheDocument();
    expect(mockInvoke).toHaveBeenCalledWith("disable_sticky_keys", undefined);
    expect(screen.getByRole("progressbar", { name: "実行の進捗" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("continues after a partial failure and retries only the failed action", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failFastStartup = true;
    const user = await renderLoadedApp();
    await clearStandardSelection(user);
    await user.click(screen.getByRole("button", { name: "電源とシステム" }));

    await user.click(
      screen.getByRole("checkbox", { name: "高速スタートアップを無効化" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "ストレージセンサーを無効化" }),
    );
    await user.click(screen.getAllByRole("button", { name: "確認して実行" })[0]);
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "実行する" }),
    );

    expect(await screen.findByText("一部の項目が失敗しました")).toBeInTheDocument();
    expect(mockInvoke).toHaveBeenCalledWith("disable_fast_startup", undefined);
    expect(mockInvoke).toHaveBeenCalledWith("disable_storage_sense", undefined);
    expect(screen.getByText("成功 1")).toBeInTheDocument();
    expect(screen.getByText("失敗 1")).toBeInTheDocument();
    expect(screen.getByText(/模擬失敗/)).toBeInTheDocument();

    failFastStartup = false;
    await user.click(screen.getByRole("button", { name: "失敗した項目を再試行" }));
    await waitFor(() => {
      expect(screen.getByText("実行が完了しました")).toBeInTheDocument();
    });
    const startupCalls = mockInvoke.mock.calls.filter(
      ([command]) => command === "disable_fast_startup",
    );
    const storageCalls = mockInvoke.mock.calls.filter(
      ([command]) => command === "disable_storage_sense",
    );
    expect(startupCalls).toHaveLength(2);
    expect(storageCalls).toHaveLength(1);
  });

  it("requires an explicit acknowledgement for destructive actions", async () => {
    const user = await renderLoadedApp();
    await clearStandardSelection(user);
    await user.click(screen.getByRole("button", { name: "端末返却" }));
    await user.click(
      screen.getByRole("checkbox", {
        name: "ダウンロードフォルダ内を削除",
      }),
    );
    await user.click(screen.getAllByRole("button", { name: "確認して実行" })[0]);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("取り消しできない操作が含まれています"),
    ).toBeInTheDocument();
    const execute = within(dialog).getByRole("button", { name: "実行する" });
    expect(execute).toBeDisabled();
    expect(mockInvoke).not.toHaveBeenCalledWith("delete_download_directory", undefined);

    await user.click(
      within(dialog).getByRole("checkbox", {
        name: /取り消しできない操作が含まれることを確認しました/,
      }),
    );
    expect(execute).toBeEnabled();
    await user.click(execute);
    expect(await screen.findByText("実行が完了しました")).toBeInTheDocument();
    expect(mockInvoke).toHaveBeenCalledWith("delete_download_directory", undefined);
  });

  it("lets the operator keep selected standard apps out of the removal plan", async () => {
    const user = await renderLoadedApp();
    await user.click(screen.getByRole("button", { name: "アプリ" }));
    await user.click(screen.getByRole("button", { name: "対象アプリを変更" }));

    const picker = await screen.findByRole("dialog");
    expect(within(picker).getByText("削除対象 2件 / 全2件")).toBeInTheDocument();
    await user.click(within(picker).getByRole("checkbox", { name: "One Appを削除対象にする" }));
    expect(within(picker).getByText("削除対象 1件 / 全2件")).toBeInTheDocument();
    await user.click(within(picker).getByRole("button", { name: "決定" }));

    expect(
      (await screen.findAllByText("標準の不要アプリを選んで削除（1件）")).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("checkbox", { name: "One Appを削除対象にする" })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "確認して実行" })[0]);
    const review = await screen.findByRole("dialog");
    await user.click(
      within(review).getByRole("checkbox", {
        name: /取り消しできない操作が含まれることを確認しました/,
      }),
    );
    await user.click(within(review).getByRole("button", { name: "実行する" }));

    await waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith("remove_debloat_apps", {
        appIds: ["Example.Two"],
      });
    });
  });

  it("keeps settings and about in dialogs on the same page", async () => {
    const user = await renderLoadedApp();
    await user.click(screen.getByRole("button", { name: "設定" }));
    const settings = await screen.findByRole("dialog");
    expect(within(settings).getByRole("heading", { name: "設定" })).toBeInTheDocument();
    expect(within(settings).getByRole("button", { name: /システム/ })).toBeInTheDocument();
    expect(within(settings).getByRole("button", { name: /ライト/ })).toBeInTheDocument();
    expect(within(settings).getByRole("button", { name: /ダーク/ })).toBeInTheDocument();
    expect(within(settings).getByRole("button", { name: "更新を確認" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "情報" }));
    const about = await screen.findByRole("dialog");
    expect(within(about).getByText("バージョン 0.2.0")).toBeInTheDocument();
    expect(within(about).getByRole("link", { name: "Raphire/Win11Debloat" })).toBeInTheDocument();
  });

  it("shows a network adapter error inline and recovers on retry", async () => {
    failAdaptersOnce = true;
    const user = await renderLoadedApp();
    expect(
      await screen.findByText(/ネットワークアダプターの取得に失敗しました: 接続失敗/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "再読み込み" }));
    await user.click(screen.getByRole("button", { name: /^ネットワーク/ }));
    expect(await screen.findByText("Ethernet 1 をDHCPにする")).toBeInTheDocument();
    expect(adapterCalls).toBe(2);
  });
});
