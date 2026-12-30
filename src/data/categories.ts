import {
  Bell,
  Download,
  Globe,
  LogOut,
  Monitor,
  MousePointer2,
  Network,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  type LucideIcon,
} from "lucide-react";
import type { ActionCategoryId, CategoryId } from "@/types/actions";

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
  section?: "setup" | "maintenance";
}

export const CATEGORIES: CategoryDefinition[] = [
  { id: "recommended", label: "おすすめ", description: "配信PC向けの追加推奨設定です。標準構成の項目は右側の実行予定から確認できます。", icon: Star },
  { id: "updates", label: "更新と再起動", description: "配信中の自動再起動や、意図しないアプリの自動導入を防ぎます。", icon: RefreshCw, section: "setup" },
  { id: "system", label: "電源とシステム", description: "電源プラン、ストレージ、デスクトップ表示を設定します。", icon: Monitor, section: "setup" },
  { id: "background", label: "通知とバックグラウンド", description: "通知・効果音やバックグラウンド動作を抑えます。", icon: Bell, section: "setup" },
  { id: "privacy", label: "プライバシーとAI", description: "診断データの送信、広告・提案表示、AI機能を無効にします。", icon: ShieldCheck, section: "setup" },
  { id: "input", label: "入力と操作", description: "キーボード・マウスの誤操作防止と、応答しないアプリの終了操作を設定します。", icon: MousePointer2, section: "setup" },
  { id: "browsers", label: "ブラウザ", description: "Edge・Chromeの常駐動作やAI機能を無効にします。", icon: Globe, section: "setup" },
  { id: "apps", label: "アプリ", description: "不要アプリの削除と、vMix・NVIDIA向けの最適化を行います。", icon: Package, section: "setup" },
  { id: "network", label: "ネットワーク", description: "ネットワークプロファイル、DHCP、NDI/OMT向け通信設定を行います。", icon: Network, section: "setup" },
  { id: "install", label: "インストール", description: "配信業務で使用するツールをインストールします。", icon: Download, section: "setup" },
  { id: "cleanup", label: "端末返却", description: "貸与PCの返却前に、アカウント情報や配信ソフトの設定を初期化します。", icon: LogOut, section: "maintenance" },
  { id: "restore", label: "復元", description: "変更した設定を既定に戻します。", icon: RotateCcw, section: "maintenance" },
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, CategoryDefinition>;

export const ACTION_CATEGORY_ORDER: ActionCategoryId[] = CATEGORIES.filter(
  (category): category is CategoryDefinition & { id: ActionCategoryId } =>
    category.id !== "recommended",
).map((category) => category.id);

export const NAV_SECTIONS: { heading?: string; categories: CategoryDefinition[] }[] = [
  { categories: CATEGORIES.filter((category) => !category.section) },
  { heading: "初期設定", categories: CATEGORIES.filter((category) => category.section === "setup") },
  { heading: "保守・返却", categories: CATEGORIES.filter((category) => category.section === "maintenance") },
];
