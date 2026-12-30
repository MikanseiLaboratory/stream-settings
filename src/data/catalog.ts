import registryTweakData from "../../shared/registry-tweaks.json";
import type {
  ActionCategoryId,
  ActionDefinition,
  ActionImpact,
  ActionInvocation,
  NetworkAdapter,
  SelectionEntry,
} from "@/types/actions";

interface RegistryChange {
  hive: "hkcu" | "hklm";
  key: string;
  name: string;
  value?: { dword: number } | { sz: string };
  delete?: boolean;
  existing?: boolean;
}

interface RegistryTweak {
  id: string;
  category: ActionCategoryId;
  label: string;
  description: string;
  warning?: string;
  restartHint?: string;
  recommended?: boolean;
  keywords?: string[];
  apply: RegistryChange[];
  reset?: RegistryChange[];
}

interface ActionInput {
  id: string;
  category: ActionCategoryId;
  label: string;
  description: string;
  keywords?: string[];
  impact?: ActionImpact;
  requiresAdmin?: boolean;
  restartHint?: string;
  recommended?: boolean;
  defaultSelected?: boolean;
  exclusiveGroup?: string;
  conflictsWith?: string[];
  warning?: string;
  networkRequired?: boolean;
  failureMessage?: string;
  invocation: ActionInvocation;
}

const EXECUTION_CATEGORY_ORDER: ActionCategoryId[] = [
  "restore",
  "updates",
  "system",
  "background",
  "privacy",
  "input",
  "browsers",
  "apps",
  "network",
  "install",
  "cleanup",
];

function categoryBaseOrder(category: ActionCategoryId): number {
  return (EXECUTION_CATEGORY_ORDER.indexOf(category) + 1) * 100;
}

function cmd(
  input: Omit<ActionInput, "invocation"> & { command: string; args?: Record<string, unknown> },
): ActionInput {
  const { command, args, ...rest } = input;
  return { ...rest, invocation: { kind: "command", command, args } };
}

function winget(
  id: string,
  label: string,
  description: string,
  packageId: string,
  opts?: { defaultSelected?: boolean; keywords?: string[] },
): ActionInput {
  return cmd({
    id,
    category: "install",
    label,
    description,
    requiresAdmin: true,
    networkRequired: true,
    defaultSelected: opts?.defaultSelected,
    keywords: opts?.keywords,
    command: "install_winget_package",
    args: { packageId },
    failureMessage: "パッケージのインストールに失敗しました",
  });
}

function githubApp(
  id: string,
  label: string,
  description: string,
  appId: string,
): ActionInput {
  return cmd({
    id,
    category: "install",
    label,
    description,
    requiresAdmin: true,
    recommended: true,
    networkRequired: true,
    warning: "GitHubの最新リリースをダウンロードして導入します。ネットワーク接続と管理者権限が必要です。",
    command: "install_github_app",
    args: { appId },
    failureMessage: "アプリのインストールに失敗しました",
  });
}

export const APP_PICKER_ACTION_ID = "apps.default.picker";

const builtInInputs: ActionInput[] = [
  cmd({
    id: "restore.aero",
    category: "restore",
    label: "Windows Aeroを元に戻す",
    description: "ウィンドウのアニメーションや影などの視覚効果を既定に戻します。",
    exclusiveGroup: "aero",
    command: "restore_aero",
  }),
  cmd({
    id: "restore.desktop",
    category: "restore",
    label: "デスクトップアイコンとタスクバーを再表示",
    description: "非表示にしたデスクトップアイコンとタスクバーを再表示します。",
    exclusiveGroup: "desktop-visibility",
    command: "restore_desktop_icons_and_taskbar",
  }),
  cmd({
    id: "windows_update.delivery_optimization",
    category: "updates",
    label: "Windows Updateの配信の最適化を無効化",
    description: "他のPCへの更新ファイル配信を止め、回線帯域の占有を防ぎます。",
    keywords: ["Delivery Optimization"],
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_delivery_optimization",
  }),
  cmd({
    id: "windows_update.defer",
    category: "updates",
    label: "Windows Updateを延期",
    description: "機能更新を365日、品質更新を30日延期し、配信中の意図しない再起動を防ぎます。",
    requiresAdmin: true,
    defaultSelected: true,
    restartHint: "再起動後に反映",
    command: "defer_windows_update",
  }),
  cmd({
    id: "system.power",
    category: "system",
    label: "電源設定を変更（高パフォーマンス・スリープ/電源ボタン無効）",
    description: "電源プランを高パフォーマンスにし、画面オフ・スリープ・休止状態・電源ボタンによるシャットダウンを無効にします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "change_power_settings",
  }),
  cmd({
    id: "system.fast_startup",
    category: "system",
    label: "高速スタートアップを無効化",
    description: "シャットダウン時に完全終了するようにし、次回起動時の不安定動作を防ぎます。",
    requiresAdmin: true,
    defaultSelected: true,
    restartHint: "再起動後に反映",
    command: "disable_fast_startup",
  }),
  cmd({
    id: "system.storage_sense",
    category: "system",
    label: "ストレージセンサーを無効化",
    description: "ダウンロードフォルダや一時ファイルの自動削除を無効にします。",
    keywords: ["Storage Sense"],
    defaultSelected: true,
    command: "disable_storage_sense",
  }),
  cmd({
    id: "system.widgets",
    category: "system",
    label: "ウィジェットを無効化",
    description: "関連アプリを削除し、タスクバーとロック画面のウィジェットを無効にします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_widgets",
  }),
  cmd({
    id: "system.aero_disable",
    category: "system",
    label: "Windows Aeroを無効化",
    description: "ウィンドウのアニメーションや影を無効にし、描画負荷を下げます。",
    keywords: ["視覚効果", "軽量化"],
    exclusiveGroup: "aero",
    warning: "元に戻すには「復元」カテゴリの「Windows Aeroを元に戻す」を実行してください。",
    command: "disable_aero",
  }),
  cmd({
    id: "system.wallpaper_solid",
    category: "system",
    label: "壁紙を黒単色に変更",
    description: "デスクトップ背景を黒単色にし、意図しない画像の映り込みを防ぎます。",
    command: "set_solid_wallpaper",
  }),
  cmd({
    id: "system.desktop_hide",
    category: "system",
    label: "デスクトップアイコンとタスクバーを非表示",
    description: "デスクトップアイコンとタスクバーを非表示にし、画面への映り込みを防ぎます。",
    exclusiveGroup: "desktop-visibility",
    warning: "タスクバー操作ができなくなります。元に戻すには「復元」カテゴリの「デスクトップアイコンとタスクバーを再表示」を実行してください。",
    command: "hide_desktop_icons_and_taskbar",
  }),
  cmd({
    id: "background.notifications",
    category: "background",
    label: "通知を無効化",
    description: "Windowsの通知表示を無効にし、配信中の割り込みを防ぎます。",
    keywords: ["通知センター"],
    defaultSelected: true,
    command: "disable_windows_notifications",
  }),
  cmd({
    id: "background.call_ducking",
    category: "background",
    label: "通話時の自動音量低下を無効化",
    description: "通話開始時に他アプリの音が自動で下がる機能（ダッキング）を無効にします。",
    defaultSelected: true,
    command: "disable_call_ducking",
  }),
  cmd({
    id: "background.no_sounds",
    category: "background",
    label: "Windows効果音を「サウンドなし」に変更",
    description: "Windowsのシステム効果音を無効にし、配信への通知音混入を防ぎます。",
    defaultSelected: true,
    command: "set_no_sounds_scheme",
  }),
  cmd({
    id: "background.onedrive_sync",
    category: "background",
    label: "OneDrive同期を無効化",
    description: "実行中のOneDriveを終了し、自動同期を無効にして配信中の不要な通信を防ぎます。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_onedrive_sync",
  }),
  cmd({
    id: "privacy.telemetry",
    category: "privacy",
    label: "テレメトリと診断データを無効化",
    description: "利用状況や広告向け診断データの送信を無効にします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_telemetry",
  }),
  cmd({
    id: "privacy.suggestions",
    category: "privacy",
    label: "ヒント・提案・広告を無効化",
    description: "スタートメニューや設定画面に表示されるヒント・提案・広告を無効にします。",
    defaultSelected: true,
    command: "disable_suggestions",
  }),
  cmd({
    id: "privacy.copilot",
    category: "privacy",
    label: "Copilotを無効化",
    description: "WindowsのCopilotボタンおよび関連機能を無効にします。",
    keywords: ["AI"],
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_copilot",
  }),
  cmd({
    id: "privacy.recall",
    category: "privacy",
    label: "RecallとClick to Doを無効化",
    description: "画面スナップショットの記録（Recall）とAI操作支援（Click to Do）を無効にします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_recall_and_click_to_do",
  }),
  cmd({
    id: "privacy.bing_search",
    category: "privacy",
    label: "Bing検索を無効化",
    description: "スタートメニューのWeb検索とCortanaを無効にします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "disable_bing_search",
  }),
  cmd({
    id: "input.sticky_keys",
    category: "input",
    label: "固定キー機能を無効化",
    description: "Shiftキー連打時に表示される固定キーの確認画面を無効にします。",
    defaultSelected: true,
    command: "disable_sticky_keys",
    failureMessage: "固定キー設定の無効化に失敗しました",
  }),
  {
    id: APP_PICKER_ACTION_ID,
    category: "apps",
    label: "標準の不要アプリを選んで削除",
    description: "標準の削除候補から対象を個別に選びます。残したいアプリはチェックを外してください。",
    keywords: ["プリインストール"],
    impact: "destructive",
    requiresAdmin: true,
    recommended: false,
    defaultSelected: false,
    warning: "全ユーザーから削除され、このアプリからは元に戻せません（Microsoft Storeから再インストールできるアプリもあります）。",
    failureMessage: "不要アプリの削除に失敗しました",
    invocation: { kind: "app_picker" },
  },
  cmd({
    id: "apps.gaming",
    category: "apps",
    label: "XboxとGame Barを削除",
    description: "Xbox関連アプリとGame Barを削除し、不要なオーバーレイ表示を防ぎます。",
    impact: "destructive",
    requiresAdmin: true,
    defaultSelected: true,
    warning: "全ユーザーから削除され、元に戻せません。ゲーム録画や実績機能は使えなくなります。",
    command: "remove_debloat_group",
    args: { group: "gaming" },
    failureMessage: "不要アプリの削除に失敗しました",
  }),
  cmd({
    id: "apps.hp",
    category: "apps",
    label: "HPプリインストールアプリを削除",
    description: "HP製PCのプリインストールアプリを削除します。他社製PCでは変更されません。",
    keywords: ["OEM"],
    impact: "destructive",
    requiresAdmin: true,
    warning: "HP製PCではサポートツールや診断ツールも全ユーザーから削除され、元に戻せません。",
    command: "remove_debloat_group",
    args: { group: "hp" },
    failureMessage: "不要アプリの削除に失敗しました",
  }),
  cmd({
    id: "apps.optimize_vmix",
    category: "apps",
    label: "vMix向けに最適化",
    description: "ネットワーク遅延とWindowsのゲーム関連機能を調整し、vMixの動作を安定させます。",
    requiresAdmin: true,
    recommended: true,
    restartHint: "vMix再起動後に反映",
    command: "optimize_vmix_settings",
  }),
  cmd({
    id: "apps.optimize_nvidia",
    category: "apps",
    label: "NVIDIA向けに最適化",
    description: "NVIDIA GPUの電源管理を最大パフォーマンス、画質設定をアプリ制御にし、接続モニターの出力形式をYCbCr 4:2:2へ切り替えます（NVIDIA製GPU搭載PC向け）。",
    keywords: ["垂直同期"],
    requiresAdmin: true,
    recommended: true,
    restartHint: "再起動が必要な場合あり",
    command: "optimize_nvidia_settings",
  }),
  cmd({
    id: "network.private",
    category: "network",
    label: "接続中のネットワークをプライベートに変更",
    description: "接続中のパブリックネットワークをプライベートに変更し、ローカル機器と通信しやすくします。",
    requiresAdmin: true,
    defaultSelected: true,
    command: "make_network_private",
  }),
  cmd({
    id: "network.optimize_ndi",
    category: "network",
    label: "NDI/OMT向けに最適化",
    description: "NICの省電力機能と帯域制御を無効にし、NDI/OMT映像伝送を安定させます。",
    requiresAdmin: true,
    recommended: true,
    command: "optimize_ndi_settings",
  }),
  cmd({
    id: "network.dhcp.connected",
    category: "network",
    label: "接続中アダプターをDHCPにする",
    description: "接続中の固定IPアダプターをすべてDHCP（自動取得）に切り替えます（既存の固定IP設定は消去されます）。",
    requiresAdmin: true,
    command: "enable_dhcp_for_connected_adapters",
    failureMessage: "DHCP設定の変更に失敗しました",
  }),
  winget("install.localsend", "LocalSendをインストール", "LAN内ファイル転送ツール LocalSend をインストールします。", "LocalSend.LocalSend", { defaultSelected: true }),
  winget("install.chrome", "Google Chromeをインストール", "Google Chrome をインストールします。", "Google.Chrome", { defaultSelected: true, keywords: ["ブラウザ"] }),
  winget("install.coreutils", "Microsoft Coreutilsをインストール", "Microsoft Coreutils（基本コマンドラインツール群）をインストールします。", "Microsoft.Coreutils", { defaultSelected: true }),
  winget("install.ffmpeg", "FFmpegをインストール", "映像・音声処理ツール FFmpeg をインストールします。", "Gyan.FFmpeg", { defaultSelected: true }),
  winget("install.tailscale", "Tailscaleをインストール", "メッシュVPNツール Tailscale をインストールします。", "Tailscale.Tailscale"),
  githubApp("install.omt_community_tools", "OMT Community Toolsをインストール", "OMT（Open Media Transport）コミュニティ製ツールをGitHubの最新リリースからインストールします。", "omt-community-tools"),
  githubApp("install.vmix_utility", "vMix Utilityをインストール", "vMix管理用ユーティリティをGitHubの最新リリースからインストールします。", "vmix-utility"),
  cmd({
    id: "cleanup.logout_discord",
    category: "cleanup",
    label: "Discordからログアウト",
    description: "Discordアプリを強制終了し、このPCに保存されたログイン情報を削除します（ブラウザ版は対象外）。",
    impact: "disruptive",
    warning: "通話や配信中でもDiscordが強制終了され、次回起動時に再ログインが必要です。",
    command: "logout_discord",
  }),
  cmd({
    id: "cleanup.logout_chrome",
    category: "cleanup",
    label: "既定のブラウザでGoogleアカウントからログアウト",
    description: "既定のブラウザでGoogleのログアウトページを開きます（Chrome以外が既定の場合はそのブラウザで開きます）。",
    keywords: ["Chrome"],
    impact: "disruptive",
    warning: "既定のブラウザでログイン中のGoogleアカウントからログアウトされ、同期が停止する場合があります。",
    command: "logout_chrome",
  }),
  cmd({
    id: "cleanup.delete_downloads",
    category: "cleanup",
    label: "ダウンロードフォルダ内を削除",
    description: "ダウンロードフォルダ内のファイルとサブフォルダをすべて完全削除します（ダウンロードフォルダ自体は再作成されます）。",
    impact: "destructive",
    warning: "ごみ箱には入らず、削除した内容は元に戻せません。",
    command: "delete_download_directory",
  }),
  cmd({
    id: "cleanup.purge_obs",
    category: "cleanup",
    label: "OBS設定を削除",
    description: "起動中のOBSを強制終了し、シーン・ソース・プロファイルなどの設定フォルダを削除して初期化します。",
    impact: "destructive",
    warning: "配信・録画中でもOBSを強制終了します。削除した設定はごみ箱に入らず元に戻せません。",
    command: "purge_obs_settings",
  }),
  cmd({
    id: "cleanup.purge_vmix",
    category: "cleanup",
    label: "vMix設定を削除",
    description: "起動中のvMixを強制終了し、設定フォルダを削除して初期化します（登録キーは保持されます）。",
    impact: "destructive",
    requiresAdmin: true,
    warning: "配信・録画中でもvMixを強制終了します。削除した設定はごみ箱に入らず元に戻せません。",
    command: "purge_vmix_settings",
  }),
  cmd({
    id: "cleanup.reset_vmix_key",
    category: "cleanup",
    label: "vMix登録キーを削除",
    description: "起動中のvMixを強制終了し、このPCに保存された登録キーとバックアップを削除します。",
    keywords: ["ライセンス"],
    impact: "destructive",
    requiresAdmin: true,
    warning: "配信中でもvMixを強制終了します。削除後は元に戻せず、次回起動時にライセンスキーの再入力が必要です。",
    command: "reset_vmix_registration",
  }),
];

const registryTweaks = registryTweakData.tweaks as RegistryTweak[];

const tweakInputs: ActionInput[] = [
  ...registryTweaks.map((tweak): ActionInput => ({
    id: `tweak.${tweak.id}`,
    category: tweak.category,
    label: tweak.label,
    description: tweak.description,
    keywords: tweak.keywords,
    requiresAdmin: tweak.apply.some((change) => change.hive === "hklm"),
    restartHint: tweak.restartHint,
    recommended: tweak.recommended,
    exclusiveGroup: `tweak:${tweak.id}`,
    warning: tweak.warning,
    failureMessage: `「${tweak.label}」の適用に失敗しました`,
    invocation: { kind: "registry_tweak", mode: "apply", tweakId: tweak.id },
  })),
  ...registryTweaks.map((tweak): ActionInput => ({
    id: `tweak.${tweak.id}.reset`,
    category: "restore",
    label: `「${tweak.label}」を既定に戻す`,
    description: `「${tweak.label}」で変更したレジストリ設定を既定値に戻します。`,
    keywords: [...(tweak.keywords ?? []), "元に戻す", "復元"],
    requiresAdmin: (tweak.reset ?? tweak.apply).some((change) => change.hive === "hklm"),
    restartHint: tweak.restartHint,
    exclusiveGroup: `tweak:${tweak.id}`,
    warning: "変更前のバックアップ復元ではなく、既定値の書き込み・削除を行います。手動で変更した値も上書きされる場合があります。",
    failureMessage: `「${tweak.label}」を既定に戻す操作に失敗しました`,
    invocation: { kind: "registry_tweak", mode: "reset", tweakId: tweak.id },
  })),
];

function materializeActions(inputs: ActionInput[]): ActionDefinition[] {
  const categoryOffsets = new Map<ActionCategoryId, number>();
  return inputs
    .map((input): ActionDefinition => {
      const offset = categoryOffsets.get(input.category) ?? 0;
      categoryOffsets.set(input.category, offset + 1);
      return {
        impact: "standard",
        requiresAdmin: false,
        defaultSelected: false,
        failureMessage: `${input.label}に失敗しました`,
        ...input,
        recommended: input.recommended ?? Boolean(input.defaultSelected),
        order: categoryBaseOrder(input.category) + offset,
      };
    })
    .sort((left, right) => left.order - right.order);
}

export const WIN11DEBLOAT_SOURCE = {
  repository: registryTweakData.source.repository,
  commit: registryTweakData.source.commit,
  license: registryTweakData.source.license,
};

export const ACTION_CATALOG: ActionDefinition[] = materializeActions([
  ...builtInInputs,
  ...tweakInputs,
]);

export const ACTION_BY_ID: Record<string, ActionDefinition> = Object.fromEntries(
  ACTION_CATALOG.map((action) => [action.id, action]),
);

export function buildAdapterActions(adapters: NetworkAdapter[]): ActionDefinition[] {
  const baseOrder = categoryBaseOrder("network") + 50;
  return adapters.map((adapter, index) => ({
    id: `network.dhcp.adapter:${adapter.id}`,
    category: "network",
    label: `${adapter.name} をDHCPにする`,
    description: adapter.dhcp_enabled
      ? `${adapter.name} はすでにDHCPが有効です。`
      : `${adapter.name} のIP設定をDHCP（自動取得）に切り替えます（${adapter.connected ? "接続中" : "未接続"}・既存の固定IP設定は消去されます）。`,
    keywords: [adapter.description],
    impact: "standard",
    requiresAdmin: true,
    recommended: false,
    defaultSelected: false,
    conflictsWith: ["network.dhcp.connected"],
    order: baseOrder + index,
    unavailableReason: adapter.dhcp_enabled ? "設定済み" : undefined,
    failureMessage: "DHCP設定の変更に失敗しました",
    invocation: { kind: "command", command: "enable_dhcp", args: { adapterId: adapter.id } },
  }));
}

export function actionDisplayLabel(action: ActionDefinition, entry?: SelectionEntry): string {
  return action.id === APP_PICKER_ACTION_ID && entry?.appIds?.length
    ? `${action.label}（${entry.appIds.length}件）`
    : action.label;
}
