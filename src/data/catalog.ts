import registryTweakData from "../../shared/registry-tweaks.json";
import type {
  ActionCategoryId,
  ActionDefinition,
  ActionImpact,
  ActionInvocation,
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
  reset: RegistryChange[];
}

interface BaseInput {
  id: string;
  category: ActionCategoryId;
  label: string;
  description: string;
  keywords?: string[];
  impact?: ActionImpact;
  requiresAdmin: boolean;
  restartHint?: string;
  recommended?: boolean;
  defaultSelected?: boolean;
  exclusiveGroup?: string;
  conflictsWith?: string[];
  order: number;
  warning?: string;
  networkRequired?: boolean;
  unavailableReason?: string;
  invocation: ActionInvocation;
}

type CommandInput = Omit<BaseInput, "invocation"> & {
  command: string;
  args?: Record<string, unknown>;
  failureMessage: string;
};

function makeAction(input: BaseInput): ActionDefinition {
  return {
    impact: "standard",
    recommended: false,
    defaultSelected: false,
    ...input,
  };
}

function commandAction(input: CommandInput): ActionDefinition {
  const { command, args, failureMessage, ...base } = input;
  return makeAction({
    ...base,
    invocation: { kind: "command", command, args, failureMessage },
  });
}

const legacyActions: ActionDefinition[] = [
  commandAction({
    id: "restore.aero",
    category: "restore",
    label: "Windows Aeroを元に戻す",
    description: "ウィンドウの動きや影を、いつもの見た目に戻します。",
    keywords: ["Aero", "視覚効果", "アニメーション", "元に戻す"],
    requiresAdmin: false,
    exclusiveGroup: "aero",
    order: 10,
    command: "restore_aero",
    failureMessage: "Windows Aeroの復元に失敗しました",
  }),
  commandAction({
    id: "restore.desktop",
    category: "restore",
    label: "デスクトップアイコン/タスクバーを再表示",
    description: "隠していたデスクトップのアイコンと、画面下のバーをまた表示します。",
    keywords: ["デスクトップ", "アイコン", "タスクバー", "再表示"],
    requiresAdmin: false,
    exclusiveGroup: "desktop-visibility",
    order: 20,
    command: "restore_desktop_icons_and_taskbar",
    failureMessage: "デスクトップアイコン/タスクバーの再表示に失敗しました",
  }),
  commandAction({
    id: "windows_update.delivery_optimization",
    category: "updates",
    label: "Windows Updateのファイル配信を無効化",
    description: "このPCがほかのPCへ更新ファイルを配らないようにします。回線を専有されにくくなります。",
    keywords: ["Windows Update", "Delivery Optimization", "配信", "帯域"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 110,
    command: "disable_delivery_optimization",
    failureMessage: "Windows Updateのファイル配信無効化に失敗しました",
  }),
  commandAction({
    id: "windows_update.defer",
    category: "updates",
    label: "Windows Updateを延期",
    description: "Windowsの更新を後回しにします。配信中に突然の再起動が入りにくくなります。",
    keywords: ["Windows Update", "延期", "再起動"],
    requiresAdmin: true,
    defaultSelected: true,
    restartHint: "再起動で反映",
    order: 120,
    command: "defer_windows_update",
    failureMessage: "Windows Updateの延期に失敗しました",
  }),
  commandAction({
    id: "system.power",
    category: "system",
    label: "電源設定を変更(高パフォーマンス・スリープ/自動電源オフ無効)",
    description: "配信中に画面が消えたり、スリープしたりしないようにします。電源ボタンを押しても、すぐには切れません。",
    keywords: ["電源", "スリープ", "高パフォーマンス", "電源ボタン"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 210,
    command: "change_power_settings",
    failureMessage: "電源設定の変更に失敗しました",
  }),
  commandAction({
    id: "system.fast_startup",
    category: "system",
    label: "高速スタートアップを無効化",
    description: "シャットダウンを完全な終了にします。次回起動が安定しやすくなります。",
    keywords: ["高速スタートアップ", "シャットダウン", "起動"],
    requiresAdmin: true,
    defaultSelected: true,
    restartHint: "再起動で反映",
    order: 220,
    command: "disable_fast_startup",
    failureMessage: "高速スタートアップの無効化に失敗しました",
  }),
  commandAction({
    id: "system.storage_sense",
    category: "system",
    label: "Storage Senseを無効化",
    description: "ダウンロードフォルダなどを自動で消さないようにします。",
    keywords: ["Storage Sense", "ストレージ", "自動削除"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 230,
    command: "disable_storage_sense",
    failureMessage: "Storage Senseの無効化に失敗しました",
  }),
  commandAction({
    id: "system.widgets",
    category: "system",
    label: "ウィジェットを無効化",
    description: "タスクバーとロック画面のウィジェットを、関連アプリを削除して止めます。",
    keywords: ["ウィジェット", "タスクバー", "ロック画面"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 240,
    command: "disable_widgets",
    failureMessage: "ウィジェットの無効化に失敗しました",
  }),
  commandAction({
    id: "system.aero_disable",
    category: "system",
    label: "Windows Aeroを無効化",
    description: "ウィンドウの動きや影を止めます。画面が軽くなり、配信が安定しやすくなります。",
    keywords: ["Aero", "視覚効果", "アニメーション", "軽量化"],
    requiresAdmin: false,
    exclusiveGroup: "aero",
    order: 250,
    warning: "ウィンドウの動きや影がなくなります。元に戻す場合は「復元」から選びます。",
    command: "disable_aero",
    failureMessage: "Windows Aeroの無効化に失敗しました",
  }),
  commandAction({
    id: "system.wallpaper_solid",
    category: "system",
    label: "壁紙を単色(黒)に変更",
    description: "壁紙を真っ黒にします。配信に余計な画像が映り込みにくくなります。",
    keywords: ["壁紙", "背景", "黒", "デスクトップ"],
    requiresAdmin: false,
    order: 260,
    command: "set_solid_wallpaper",
    failureMessage: "壁紙の変更に失敗しました",
  }),
  commandAction({
    id: "system.desktop_hide",
    category: "system",
    label: "デスクトップアイコン/タスクバーを非表示",
    description: "デスクトップのアイコンと、画面下のバーを隠します。配信に映り込みにくくなります。",
    keywords: ["デスクトップ", "アイコン", "タスクバー", "非表示"],
    requiresAdmin: false,
    exclusiveGroup: "desktop-visibility",
    order: 270,
    warning: "デスクトップのアイコンとタスクバーが見えなくなります。元に戻す場合は「復元」から選びます。",
    command: "hide_desktop_icons_and_taskbar",
    failureMessage: "デスクトップアイコン/タスクバーの非表示に失敗しました",
  }),
  commandAction({
    id: "background.notifications",
    category: "background",
    label: "通知を無効化",
    description: "画面の端に出る通知を止めます。配信中の割り込みを減らせます。",
    keywords: ["通知", "通知センター", "割り込み"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 310,
    command: "disable_windows_notifications",
    failureMessage: "通知センターの無効化に失敗しました",
  }),
  commandAction({
    id: "background.call_ducking",
    category: "background",
    label: "通話時の音量下げを無効化",
    description: "通話を始めたときに、ほかの音が小さくなるのを止めます。配信の音量を保ちます。",
    keywords: ["通話", "音量", "ダッキング", "音声"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 320,
    command: "disable_call_ducking",
    failureMessage: "通話時の音量下げ無効化に失敗しました",
  }),
  commandAction({
    id: "background.no_sounds",
    category: "background",
    label: "Windowsサウンドをサウンドなしにする",
    description: "Windowsの効果音を止めます。配信に通知音が入りにくくなります。",
    keywords: ["サウンド", "効果音", "通知音", "音"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 330,
    command: "set_no_sounds_scheme",
    failureMessage: "Windowsサウンドの変更に失敗しました",
  }),
  commandAction({
    id: "background.onedrive_sync",
    category: "background",
    label: "OneDrive同期を無効化",
    description: "ファイルの自動保存を止めます。配信中の余計な通信を減らします。",
    keywords: ["OneDrive", "同期", "自動保存"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 340,
    command: "disable_onedrive_sync",
    failureMessage: "OneDrive同期の無効化に失敗しました",
  }),
  commandAction({
    id: "privacy.telemetry",
    category: "privacy",
    label: "テレメトリと診断データを無効化",
    description: "利用状況の送信と、広告向けの診断データを止めます。",
    keywords: ["テレメトリ", "診断データ", "追跡", "広告"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 410,
    command: "disable_telemetry",
    failureMessage: "テレメトリの無効化に失敗しました",
  }),
  commandAction({
    id: "privacy.suggestions",
    category: "privacy",
    label: "ヒント・提案・広告を無効化",
    description: "スタートや設定に出る提案と広告を止めます。",
    keywords: ["ヒント", "提案", "広告", "おすすめ"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 420,
    command: "disable_suggestions",
    failureMessage: "ヒントと提案の無効化に失敗しました",
  }),
  commandAction({
    id: "privacy.copilot",
    category: "privacy",
    label: "Copilotを無効化",
    description: "Copilotのボタンと機能を止めます。",
    keywords: ["Copilot", "AI", "アシスタント"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 430,
    command: "disable_copilot",
    failureMessage: "Copilotの無効化に失敗しました",
  }),
  commandAction({
    id: "privacy.recall",
    category: "privacy",
    label: "RecallとClick to Doを無効化",
    description: "画面の記録と、選択内容のAI分析を止めます。",
    keywords: ["Recall", "Click to Do", "AI", "画面記録"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 440,
    command: "disable_recall_and_click_to_do",
    failureMessage: "RecallとClick to Doの無効化に失敗しました",
  }),
  commandAction({
    id: "privacy.bing_search",
    category: "privacy",
    label: "Bing検索を無効化",
    description: "スタートメニューのウェブ検索とCortanaを外します。",
    keywords: ["Bing", "検索", "Cortana", "ウェブ検索"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 450,
    command: "disable_bing_search",
    failureMessage: "Bing検索の無効化に失敗しました",
  }),
  commandAction({
    id: "input.sticky_keys",
    category: "input",
    label: "固定キーを無効化",
    description: "Shiftキーを連続で押したときに出る確認画面を出さないようにします。",
    keywords: ["固定キー", "Shift", "キーボード"],
    requiresAdmin: false,
    defaultSelected: true,
    order: 510,
    command: "disable_sticky_keys",
    failureMessage: "固定キー設定の無効化に失敗しました",
  }),
  makeAction({
    id: "apps.default.picker",
    category: "apps",
    label: "標準の不要アプリを選んで削除",
    description: "同梱の標準セットから、削除するアプリを個別に選びます。必要のないアプリはチェックを外して残せます。",
    keywords: ["アプリ", "削除", "不要", "標準", "プリインストール"],
    impact: "destructive",
    requiresAdmin: true,
    recommended: true,
    defaultSelected: true,
    order: 710,
    warning: "削除したアプリは元に戻せない場合があります。Microsoft Storeから再導入できるものもあります。",
    invocation: {
      kind: "app_picker",
      failureMessage: "不要アプリの削除に失敗しました",
    },
  }),
  commandAction({
    id: "apps.gaming",
    category: "apps",
    label: "XboxとGame Barを削除",
    description: "XboxとGame Barを削除します。配信中のオーバーレイが出にくくなります。",
    keywords: ["Xbox", "Game Bar", "ゲーム", "オーバーレイ"],
    impact: "destructive",
    requiresAdmin: true,
    defaultSelected: true,
    order: 720,
    warning: "Xbox関連のアプリが削除されます。ゲームの録画や実績機能は使えなくなります。",
    command: "remove_debloat_group",
    args: { group: "gaming" },
    failureMessage: "不要アプリの削除に失敗しました",
  }),
  commandAction({
    id: "apps.hp",
    category: "apps",
    label: "HPのプリインストールアプリを削除",
    description: "HP製PCに入っている追加アプリを削除します。HP以外では何も消えません。",
    keywords: ["HP", "プリインストール", "OEM"],
    impact: "destructive",
    requiresAdmin: true,
    order: 730,
    warning: "HPのサポートツールや診断ツールも削除されます。必要なら事前に控えてください。",
    command: "remove_debloat_group",
    args: { group: "hp" },
    failureMessage: "不要アプリの削除に失敗しました",
  }),
  commandAction({
    id: "apps.optimize_vmix",
    category: "apps",
    label: "vMix向けに最適化",
    description: "vMix向けに、回線の待ち時間とゲーム機能の邪魔を減らします。",
    keywords: ["vMix", "最適化", "回線", "ゲームモード"],
    requiresAdmin: true,
    recommended: true,
    restartHint: "vMixを再起動で反映",
    order: 740,
    command: "optimize_vmix_settings",
    failureMessage: "vMix向け最適化に失敗しました",
  }),
  commandAction({
    id: "apps.optimize_nvidia",
    category: "apps",
    label: "NVIDIA向けに最適化",
    description: "NVIDIAの電源を最大性能にし、画質設定をアプリ任せにします。モニターの色形式も配信向けに整えます。NVIDIA搭載PCのみ使えます。",
    keywords: ["NVIDIA", "GPU", "電源", "画質", "垂直同期"],
    requiresAdmin: true,
    recommended: true,
    restartHint: "設定によっては再起動で反映",
    order: 750,
    command: "optimize_nvidia_settings",
    failureMessage: "NVIDIA向け最適化に失敗しました",
  }),
  commandAction({
    id: "network.private",
    category: "network",
    label: "全ネットワークをプライベート化",
    description: "このPCのネットワークを、会場で機材とつなぎやすい設定にします。",
    keywords: ["ネットワーク", "プライベート", "会場"],
    requiresAdmin: true,
    defaultSelected: true,
    order: 810,
    command: "make_network_private",
    failureMessage: "ネットワークのプライベート化に失敗しました",
  }),
  commandAction({
    id: "network.optimize_ndi",
    category: "network",
    label: "NDI/OMT向けに最適化",
    description: "映像を送る回線の省電力と優先制御を止めます。途切れにくくします。",
    keywords: ["NDI", "OMT", "映像", "ネットワーク", "省電力"],
    requiresAdmin: true,
    recommended: true,
    order: 820,
    command: "optimize_ndi_settings",
    failureMessage: "NDI/OMT向け最適化に失敗しました",
  }),
  commandAction({
    id: "network.dhcp.connected",
    category: "network",
    label: "接続中アダプターをDHCPにする",
    description: "いまつながっている回線を、会場のネットワークから自動で設定を受け取るようにします。",
    keywords: ["DHCP", "ネットワーク", "接続中", "アダプター"],
    requiresAdmin: true,
    order: 830,
    command: "enable_dhcp_for_connected_adapters",
    failureMessage: "DHCP設定の変更に失敗しました",
  }),
  commandAction({
    id: "install.localsend",
    category: "install",
    label: "LocalSendをインストール",
    description: "近くのPCへファイルを送るLocalSendを入れます。",
    keywords: ["LocalSend", "ファイル転送", "インストール"],
    requiresAdmin: true,
    defaultSelected: true,
    networkRequired: true,
    order: 910,
    command: "install_winget_package",
    args: { packageId: "LocalSend.LocalSend" },
    failureMessage: "パッケージのインストールに失敗しました",
  }),
  commandAction({
    id: "install.chrome",
    category: "install",
    label: "Google Chromeをインストール",
    description: "配信用のブラウザとしてGoogle Chromeを入れます。",
    keywords: ["Google Chrome", "Chrome", "ブラウザ", "インストール"],
    requiresAdmin: true,
    defaultSelected: true,
    networkRequired: true,
    order: 920,
    command: "install_winget_package",
    args: { packageId: "Google.Chrome" },
    failureMessage: "パッケージのインストールに失敗しました",
  }),
  commandAction({
    id: "install.coreutils",
    category: "install",
    label: "Microsoft Coreutilsをインストール",
    description: "よく使うコマンドラインの道具を入れます。",
    keywords: ["Coreutils", "コマンドライン", "インストール"],
    requiresAdmin: true,
    defaultSelected: true,
    networkRequired: true,
    order: 930,
    command: "install_winget_package",
    args: { packageId: "Microsoft.Coreutils" },
    failureMessage: "パッケージのインストールに失敗しました",
  }),
  commandAction({
    id: "install.ffmpeg",
    category: "install",
    label: "FFmpegをインストール",
    description: "映像と音声を変換するFFmpegを入れます。",
    keywords: ["FFmpeg", "映像", "音声", "変換", "インストール"],
    requiresAdmin: true,
    defaultSelected: true,
    networkRequired: true,
    order: 940,
    command: "install_winget_package",
    args: { packageId: "Gyan.FFmpeg" },
    failureMessage: "パッケージのインストールに失敗しました",
  }),
  commandAction({
    id: "install.tailscale",
    category: "install",
    label: "Tailscaleをインストール",
    description: "離れた場所のPCとVPNでつなぐTailscaleを入れます。",
    keywords: ["Tailscale", "VPN", "リモート", "インストール"],
    requiresAdmin: true,
    networkRequired: true,
    order: 950,
    command: "install_winget_package",
    args: { packageId: "Tailscale.Tailscale" },
    failureMessage: "パッケージのインストールに失敗しました",
  }),
  commandAction({
    id: "install.omt_community_tools",
    category: "install",
    label: "OMT Community Toolsをインストール",
    description: "OMT（Open Media Transport）のコミュニティ製ツールを、GitHubの最新リリースから入れます。",
    keywords: ["OMT", "Open Media Transport", "GitHub", "インストール"],
    requiresAdmin: true,
    recommended: true,
    networkRequired: true,
    order: 960,
    warning: "GitHubの最新リリースを取得します。ネットワーク接続と管理者権限が必要です。",
    command: "install_github_app",
    args: { appId: "omt-community-tools" },
    failureMessage: "アプリのインストールに失敗しました",
  }),
  commandAction({
    id: "install.vmix_utility",
    category: "install",
    label: "vMix Utilityをインストール",
    description: "vMixを管理するユーティリティを、GitHubの最新リリースから入れます。",
    keywords: ["vMix Utility", "vMix", "GitHub", "インストール"],
    requiresAdmin: true,
    recommended: true,
    networkRequired: true,
    order: 970,
    warning: "GitHubの最新リリースを取得します。ネットワーク接続と管理者権限が必要です。",
    command: "install_github_app",
    args: { appId: "vmix-utility" },
    failureMessage: "アプリのインストールに失敗しました",
  }),
  commandAction({
    id: "cleanup.logout_discord",
    category: "cleanup",
    label: "Discordログアウト",
    description: "Discordを終了し、このPCからログアウトします。次の人が入れなくなります。",
    keywords: ["Discord", "ログアウト", "返却", "アカウント"],
    impact: "disruptive",
    requiresAdmin: false,
    order: 1010,
    warning: "Discordを終了してログアウトします。配信中に実行しないでください。",
    command: "logout_discord",
    failureMessage: "Discordのログアウトに失敗しました",
  }),
  commandAction({
    id: "cleanup.logout_chrome",
    category: "cleanup",
    label: "Chromeログアウト",
    description: "ブラウザでGoogleアカウントからログアウトします。",
    keywords: ["Chrome", "Google", "ログアウト", "返却", "アカウント"],
    impact: "disruptive",
    requiresAdmin: false,
    order: 1020,
    warning: "Googleアカウントからログアウトします。同期が終了します。",
    command: "logout_chrome",
    failureMessage: "Chromeのログアウトに失敗しました",
  }),
  commandAction({
    id: "cleanup.delete_downloads",
    category: "cleanup",
    label: "ダウンロードディレクトリを削除",
    description: "ダウンロードフォルダの中身をすべて消します。フォルダ自体は残ります。",
    keywords: ["ダウンロード", "削除", "返却", "クリーンアップ"],
    impact: "destructive",
    requiresAdmin: false,
    order: 1030,
    warning: "ダウンロードフォルダの中身は復元できません。必要なファイルがないか確認してください。",
    command: "delete_download_directory",
    failureMessage: "ダウンロードディレクトリの削除に失敗しました",
  }),
  commandAction({
    id: "cleanup.purge_obs",
    category: "cleanup",
    label: "OBS設定を削除",
    description: "OBSを終了し、配信ソフトの設定を初期状態に戻します。シーンなども消えます。",
    keywords: ["OBS", "設定", "削除", "初期化", "返却"],
    impact: "destructive",
    requiresAdmin: false,
    order: 1040,
    warning: "OBSのシーン、ソース、プロファイルなどの設定が消えます。元に戻せません。",
    command: "purge_obs_settings",
    failureMessage: "OBS設定の削除に失敗しました",
  }),
  commandAction({
    id: "cleanup.purge_vmix",
    category: "cleanup",
    label: "vMix設定を削除",
    description: "vMixを終了し、設定を初期状態に戻します。登録キーは残ります。",
    keywords: ["vMix", "設定", "削除", "初期化", "返却"],
    impact: "destructive",
    requiresAdmin: true,
    order: 1050,
    warning: "vMixの設定が初期化されます。元に戻せません。登録キーは残ります。",
    command: "purge_vmix_settings",
    failureMessage: "vMix設定の削除に失敗しました",
  }),
  commandAction({
    id: "cleanup.reset_vmix_key",
    category: "cleanup",
    label: "vMix登録キーを削除",
    description: "vMixを終了し、このPCに保存された登録キーを消します。次回起動時に再入力が必要です。",
    keywords: ["vMix", "登録キー", "ライセンス", "返却"],
    impact: "destructive",
    requiresAdmin: true,
    order: 1060,
    warning: "登録キーを削除すると、次回起動時に再入力が必要です。",
    command: "reset_vmix_registration",
    failureMessage: "vMix登録キーの削除に失敗しました",
  }),
];

const tweakOrder: Record<string, number> = {
  prevent_update_auto_reboot: 130,
  disable_device_auto_app_download: 140,
  disable_background_apps: 350,
  disable_ai_service_autostart: 460,
  disable_edge_startup: 610,
  disable_edge_ai: 620,
  disable_chrome_ai: 630,
  disable_mouse_acceleration: 520,
  enable_end_task: 530,
};

const registryTweaks = registryTweakData.tweaks as RegistryTweak[];

const registryApplyActions: ActionDefinition[] = registryTweaks.map((tweak, index) =>
  makeAction({
    id: `tweak.${tweak.id}`,
    category: tweak.category,
    label: tweak.label,
    description: tweak.description,
    keywords: tweak.keywords,
    requiresAdmin: tweak.apply.some((change) => change.hive === "hklm"),
    restartHint: tweak.restartHint,
    recommended: tweak.recommended ?? false,
    defaultSelected: false,
    exclusiveGroup: `tweak:${tweak.id}`,
    order: tweakOrder[tweak.id] ?? 700 + index,
    warning: tweak.warning,
    invocation: {
      kind: "registry_tweak",
      mode: "apply",
      tweakId: tweak.id,
      failureMessage: `「${tweak.label}」の適用に失敗しました`,
    },
  }),
);

const registryResetActions: ActionDefinition[] = registryTweaks.map((tweak, index) =>
  makeAction({
    id: `tweak.${tweak.id}.reset`,
    category: "restore",
    label: `「${tweak.label}」を既定に戻す`,
    description: `「${tweak.label}」で変更した設定を、Win11DebloatのUndo定義に従って既定に戻します。`,
    keywords: [...(tweak.keywords ?? []), "元に戻す", "既定", "復元"],
    requiresAdmin: tweak.reset.some((change) => change.hive === "hklm"),
    restartHint: tweak.restartHint,
    recommended: false,
    defaultSelected: false,
    exclusiveGroup: `tweak:${tweak.id}`,
    order: 30 + index,
    warning: "変更前の値をそのまま保存して戻すものではありません。ほかの方法で変更した値も上書きまたは削除される場合があります。",
    invocation: {
      kind: "registry_tweak",
      mode: "reset",
      tweakId: tweak.id,
      failureMessage: `「${tweak.label}」を既定に戻す操作に失敗しました`,
    },
  }),
);

export const WIN11DEBLOAT_SOURCE = {
  repository: registryTweakData.source.repository,
  commit: registryTweakData.source.commit,
  license: registryTweakData.source.license,
};

export const ACTION_CATALOG: ActionDefinition[] = [
  ...legacyActions,
  ...registryApplyActions,
  ...registryResetActions,
].sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));

export const ACTION_BY_ID: Record<string, ActionDefinition> = Object.fromEntries(
  ACTION_CATALOG.map((action) => [action.id, action]),
);

export const APP_PICKER_ACTION_ID = "apps.default.picker";

export function isRecommended(action: ActionDefinition): boolean {
  return action.recommended || action.defaultSelected;
}

export function getRegistryTweakCount(): number {
  return registryTweaks.length;
}

export function actionDisplayLabel(action: ActionDefinition, entry?: SelectionEntry): string {
  if (
    action.id === APP_PICKER_ACTION_ID &&
    entry?.appIds &&
    entry.appIds.length > 0
  ) {
    return `${action.label}（${entry.appIds.length}件）`;
  }
  return action.label;
}
